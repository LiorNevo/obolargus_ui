import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * App stylesheets must keep using the themed cursor and corner-radius tokens
 * that `lx_client` defines; literal values bypass the theme.
 *
 * Circles (50%) stay circular by design.
 */
const ROOT = resolve(__dirname, "../..");
const LIB_ROOT = resolve(ROOT, "../../lx_client/js");
const STYLESHEET = /\.(css|scss|sass|less)$/;
const CSS_CURSOR = /cursor:\s*([^;\n]+);/g;
const INLINE_CURSOR = /cursor:\s*["']([^"']+)["']/g;
const CSS_RADIUS = /border-radius:\s*([^;\n]+);/g;
const INLINE_RADIUS = /borderRadius:\s*["']([^"']+)["']/g;
const THEMED_RADIUS =
  /^(0|50%|var\(--border-radius(?:, 0)?\))$/;

interface Token {
  name: string;
}

const TOKENS = JSON.parse(
  readFileSync(resolve(ROOT, "../../lx_client/js/styles/tokens.json"), "utf8"),
) as { tokens: Token[] };

function styledSources(): string[] {
  return readdirSync(ROOT, { recursive: true })
    .filter((file): file is string => typeof file === "string")
    .filter((file) => !file.split("/").includes("generated"))
    .filter((file) => !file.split("/").includes("__tests__"))
    .filter((file) => STYLESHEET.test(file) || /\.tsx?$/.test(file))
    .map((file) => join(ROOT, file));
}

function values(source: string, file: string, css: RegExp, inline: RegExp): string[] {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const pattern = STYLESHEET.test(file) ? css : inline;
  return Array.from(text.matchAll(pattern)).map((match) => match[1].trim());
}

function declarations(css: RegExp, inline: RegExp, property: string): string[] {
  return styledSources().flatMap((file) =>
    values(readFileSync(file, "utf8"), file, css, inline).map(
      (value) => `${file}: ${property}: ${value}`,
    ),
  );
}

function librarySources(): string[] {
  return readdirSync(LIB_ROOT, { recursive: true })
    .filter((file): file is string => typeof file === "string")
    .filter((file) => !file.split("/").includes("generated"))
    .filter((file) => !file.split("/").includes("__tests__"))
    .filter((file) => STYLESHEET.test(file) || /\.tsx?$/.test(file))
    .map((file) => join(LIB_ROOT, file));
}

function declaredTokens(): Set<string> {
  const declared = new Set(TOKENS.tokens.map((token) => token.name));
  for (const file of [...styledSources(), ...librarySources()]) {
    const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of text.matchAll(/^\s*(--[a-zA-Z0-9_-]+)\s*:/gm)) {
      declared.add(match[1]);
    }
    for (const match of text.matchAll(/["'](--[a-zA-Z0-9_-]+)["']\s*:/g)) {
      declared.add(match[1]);
    }
  }
  return declared;
}

describe("theme tokens", () => {
  it("uses themed cursor tokens in every stylesheet and inline style", () => {
    const found = declarations(CSS_CURSOR, INLINE_CURSOR, "cursor");
    const offenders = found.filter(
      (declaration) =>
        !declaration.includes("cursor: var(--cursor-") &&
        !declaration.endsWith("cursor: inherit"),
    );
    expect(found.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it("uses the themed border radius everywhere", () => {
    const found = declarations(CSS_RADIUS, INLINE_RADIUS, "border-radius");
    const offenders = found.filter(
      (declaration) =>
        !THEMED_RADIUS.test(
          declaration.slice(declaration.indexOf("border-radius: ") + 15),
        ),
    );
    expect(found.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it("does not use retired token namespaces", () => {
    const retired =
      /^--(danger|surface|primary|muted-foreground|lx-color-|lx-text-|lx-surface-|lx-accent$|lx-danger$|obolargus-)/;
    const offenders = styledSources().flatMap((file) => {
      const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      const names = new Set<string>();
      for (const match of text.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
        names.add(match[1]);
      }
      for (const match of text.matchAll(/^\s*(--[a-zA-Z0-9_-]+)\s*:/gm)) {
        names.add(match[1]);
      }
      for (const match of text.matchAll(/["'](--[a-zA-Z0-9_-]+)["']\s*:/g)) {
        names.add(match[1]);
      }
      return Array.from(names)
        .filter((name) => retired.test(name))
        .map((name) => `${file.slice(ROOT.length + 1)}: ${name}`);
    });
    expect(offenders).toEqual([]);
  });

  it("only consumes design tokens that are declared", () => {
    const declared = declaredTokens();
    const offenders = styledSources().flatMap((file) => {
      const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      return Array.from(text.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g))
        .map((match) => match[1])
        .filter((name) => !declared.has(name))
        .filter((name) => !name.startsWith("--xy-"))
        .map((name) => `${file.slice(ROOT.length + 1)}: ${name}`);
    });
    expect(offenders).toEqual([]);
  });
});
