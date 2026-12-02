import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * Product pages compose `lx_client` primitives. A raw control or table in the
 * app bypasses the shared theme, focus, cursor, mobile, and a11y rules.
 *
 * `form`, `label`, `fieldset`, and `legend` are semantic containers with no
 * lx_client equivalent and stay native.
 */
const ROOT = resolve(__dirname, "..");
const NATIVE_CONTROL =
  /<(button|input|select|textarea|table|thead|tbody|tr|td|th|dialog|details|summary|option|optgroup|progress|meter)\b/g;
const IMPERATIVE_NATIVE = /\bwindow\.(confirm|alert|prompt)\s*\(/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        entry.name === "__tests__" ||
        entry.name === "__stories__" ||
        entry.name === "node_modules"
      ) {
        return [];
      }
      return sourceFiles(path);
    }
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("native component policy", () => {
  it("only uses lx_client components in product code", () => {
    const files = sourceFiles(ROOT);
    expect(files.length).toBeGreaterThan(0);
    expect("<button />".match(NATIVE_CONTROL)).not.toBeNull();
    expect('window.confirm("x")'.match(IMPERATIVE_NATIVE)).not.toBeNull();

    const offenders = files.flatMap((file) => {
      const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      const jsx = Array.from(text.matchAll(NATIVE_CONTROL)).map((match) => {
        const line = text.slice(0, match.index).split("\n").length;
        return `${file.slice(ROOT.length + 1)}:${line} <${match[1]}>`;
      });
      const imperative = Array.from(
        text.matchAll(IMPERATIVE_NATIVE),
      ).map((match) => {
        const line = text.slice(0, match.index).split("\n").length;
        return `${file.slice(ROOT.length + 1)}:${line} window.${match[1]}`;
      });
      return [...jsx, ...imperative];
    });

    expect(offenders).toEqual([]);
  });
});
