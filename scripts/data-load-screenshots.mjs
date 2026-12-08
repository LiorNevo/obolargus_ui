#!/usr/bin/env node
/**
 * Captures feature 041 evidence from a running UI dev server.
 *
 * Start the UI with authentication disabled and root asset paths:
 *   AUTH_ENABLED=false OBOLARGUS_BASE_PATH=/ pnpm start --port 8181
 *
 * Then, from the repository root:
 *   node obolargus_ui/scripts/data-load-screenshots.mjs
 *
 * Override the target with UI_URL and the output with SCREENSHOT_OUT_DIR.
 * The API and auth state are mocked; no credentials or production data are used.
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoDir = resolve(scriptDir, "..", "..");
const uiUrl = (process.env.UI_URL ?? "http://127.0.0.1:8181/obolargus").replace(/\/$/, "");
const outDir = process.env.SCREENSHOT_OUT_DIR
  ? resolve(process.env.SCREENSHOT_OUT_DIR)
  : resolve(repoDir, "specs/041-data-intake-workspace/screenshots");

const session = {
  id: "session-1",
  owner_id: "owner-1",
  adapter_id: "schwab",
  adapter_version: "1.0.0",
  kind: "upload",
  status: "review",
  phase: "review",
  inputs: {},
  counts: { transaction: 1 },
  totals: {},
  error: null,
  started_at: "2026-12-06T00:00:00Z",
  ended_at: null,
  created_at: "2026-12-06T00:00:00Z",
};

const preview = {
  session,
  files: [
    {
      id: "file-1",
      session_id: "session-1",
      original_filename: "schwab.csv",
      display_filename: "schwab.csv",
      sha256: "abc",
      size_bytes: 100,
      validated_mime_type: "text/csv",
      status: "parsed",
      reason: null,
      deleted_at: null,
    },
  ],
  documents: [],
  records: [
    {
      id: "record-1",
      document_id: "doc-1",
      record_type: "transaction",
      natural_key: "schwab:2026-01-02:Buy:ABC:-125.00:1",
      payload: { symbol: "ABC", amount: "-125.00" },
      status: "staged",
      reason: null,
    },
  ],
  exceptions: [
    {
      id: "exception-1",
      file_id: "file-1",
      document_id: null,
      record_id: null,
      kind: "parse_error",
      severity: "blocking",
      message: "A required account column is missing.",
      status: "open",
    },
  ],
  record_counts: { transaction: 1 },
  can_commit: false,
};

const historyEntry = {
  entry_id: "8f1c2d3e-0000-4000-8000-000000000001",
  entry_type: "range_run",
  started_at: "2026-12-08T09:12:04Z",
  ended_at: "2026-12-08T09:14:37Z",
  data_domain: "market_data",
  requested_source: null,
  answering_sources: ["stooq", "nasdaq"],
  identifiers_requested_raw: 120,
  identifiers_duplicated: 6,
  identifiers_attempted: 114,
  loaded: 101,
  no_op: 4,
  not_resolved: 2,
  no_data_for_date: 3,
  calendar_closed: 0,
  unsupported_scheme: 0,
  rejected: 2,
  source_unavailable: 1,
  rate_limited: 0,
  storage_failure: 0,
  assets_created: 0,
  assets_adopted: 0,
  status: "partial",
  stale: false,
  duration_ms: 153000,
  date_from: "2026-11-01",
  date_to: "2026-11-30",
  dates_requested: 22,
  dates_completed: 22,
  dates_with_loads: 19,
  range_concurrency: 6,
  source_id: null,
  before_enabled: null,
  after_enabled: null,
  actor: "owner@example.com",
};

function json(route, body, status = 200) {
  return route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

const routes = {
  "GET /api/imports/adapters": (route) =>
    json(route, {
      items: [
        {
          id: "schwab",
          display_name: "Charles Schwab",
          version: "1.0.0",
          supported_formats: ["text/csv"],
          capabilities: { bootstrap: false, runtime: true },
        },
      ],
      total: 1,
      limit: 50,
      offset: 0,
    }),
  "GET /api/imports": (route) =>
    json(route, { items: [session], total: 1, limit: 50, offset: 0 }),
  "GET /api/imports/session-1/preview": (route) => json(route, preview),
  "GET /api/data-load/domains": (route) =>
    json(route, {
      domains: [
        {
          id: "market_data",
          label: "Market & reference data",
          loadable: true,
          unavailable_reason: null,
        },
      ],
    }),
  "GET /api/data-load/sources": (route) =>
    json(route, {
      domain: "market_data",
      sources: [
        {
          source_id: "stooq",
          display_name: "Stooq",
          enabled: true,
          priority: 1,
          supported_schemes: ["TICKER"],
          supported_data_domains: ["market_data"],
          selectable_for_domain: true,
          unavailable_reason: null,
        },
        {
          source_id: "sec_edgar",
          display_name: "SEC EDGAR",
          enabled: false,
          priority: 2,
          supported_schemes: ["CIK"],
          supported_data_domains: ["market_data"],
          selectable_for_domain: false,
          unavailable_reason: "Disabled after a rate-limit incident.",
        },
      ],
    }),
  "GET /api/data-load/history": (route) =>
    json(route, { entries: [historyEntry], total: 137, limit: 50, offset: 0 }),
};

async function newPage(browser, viewport) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    for (const [pattern, handler] of Object.entries(routes)) {
      const [method, path] = pattern.split(" ");
      if (request.method() === method && url.pathname.endsWith(path)) {
        return handler(route);
      }
    }
    return json(route, {});
  });
  await page.goto(`${uiUrl}/data-load`, { waitUntil: "domcontentloaded" });
  await page.getByRole("tab", { name: "Documents" }).waitFor();
  await page.waitForTimeout(800);
  return { context, page };
}

async function shoot(page, name) {
  await page.screenshot({ path: resolve(outDir, name), fullPage: false });
  console.log(`captured ${name}`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  const desktop = await newPage(browser, { width: 1440, height: 900 });
  await shoot(desktop.page, "documents-desktop.png");
  await desktop.page.getByRole("button", { name: "Review" }).click();
  await desktop.page.waitForTimeout(400);
  await shoot(desktop.page, "documents-review-desktop.png");
  await desktop.page.getByRole("tab", { name: "Market data" }).click();
  await desktop.page.waitForTimeout(500);
  await shoot(desktop.page, "market-desktop.png");
  await desktop.page.getByRole("button", { name: "Run manual load" }).click();
  await desktop.page.waitForTimeout(300);
  await shoot(desktop.page, "manual-load-desktop.png");
  await desktop.context.close();

  const mobile = await newPage(browser, { width: 390, height: 844 });
  await shoot(mobile.page, "documents-mobile.png");
  await mobile.page.getByRole("button", { name: "Open navigation menu" }).click();
  await mobile.page.waitForTimeout(250);
  await shoot(mobile.page, "mobile-nav.png");
  await mobile.page.keyboard.press("Escape");
  await mobile.page.waitForTimeout(250);
  await mobile.page.getByRole("tab", { name: "Market data" }).click();
  await mobile.page.waitForTimeout(500);
  await shoot(mobile.page, "market-mobile.png");
  await mobile.context.close();

  await browser.close();
  console.log(`screenshots written to ${outDir}`);
}

await main();
