#!/usr/bin/env node
/**
 * Captures feature 045 evidence from a running UI dev server.
 *
 * Start the UI with authentication disabled:
 *   AUTH_ENABLED=false pnpm start --port 8181
 *
 * Then, from the repository root:
 *   node obolargus_ui/scripts/portfolio-allocation-screenshots.mjs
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
  : resolve(repoDir, "specs/045-nadav-portfolio-allocation/screenshots");

const asOf = "2026-09-30";

const node = (overrides) => ({
  portfolio_id: "root",
  name: "BX Wealth",
  node_kind: "root",
  strategy: null,
  fund_code: null,
  status: "active",
  value: "48765432.10",
  value_source: "aggregate",
  value_as_of: asOf,
  known_at: "2026-11-18T14:31:44Z",
  remaining_invested_capital: "16320114.55",
  coverage: "complete",
  unpriced_children: [],
  unpriced_names: [],
  children: [],
  ...overrides,
});

const privateEquity = node({
  portfolio_id: "pe-1",
  name: "Private Equity",
  node_kind: "sub_portfolio",
  strategy: null,
  value: "1050.00",
  value_source: "allocation",
  remaining_invested_capital: "700.00",
});
const nadav = node({
  portfolio_id: "nadav",
  name: "Nadav",
  node_kind: "person",
  strategy: null,
  value: "1050.00",
  value_source: "aggregate",
  remaining_invested_capital: "700.00",
  children: [privateEquity],
});
const root = node({
  children: [
    node({
      portfolio_id: "re",
      name: "Real Estate",
      node_kind: "strategy",
      strategy: "real_estate",
      value: "31250000.00",
      remaining_invested_capital: "11200000.00",
      children: [
        node({
          portfolio_id: "brepx",
          name: "BREP X",
          node_kind: "fund",
          strategy: "real_estate",
          fund_code: "BREP X",
          value: "18400000.00",
          value_source: "valuation",
          remaining_invested_capital: "6200000.00",
        }),
      ],
    }),
  ],
});

const hierarchy = {
  as_of: asOf,
  known_as_of: null,
  currency: "USD",
  coverage: "complete",
  value: "48765432.10",
  root,
  allocation_roots: [nadav],
};

const detail = (portfolio, summaryOverrides = {}) => ({
  as_of: asOf,
  known_as_of: null,
  portfolio,
  summary: {
    value: "1050.00",
    value_source: "allocation",
    value_as_of: asOf,
    known_at: "2026-11-18T14:31:44Z",
    remaining_invested_capital: "700.00",
    coverage: "complete",
    currency: "USD",
    components: [],
    unpriced: [],
    unpriced_names: [],
    ...summaryOverrides,
  },
  contributions: [],
  distributions: [],
  valuations: [],
  missing_periods: [],
  investment_details: [],
  children: [],
});

const details = {
  root: detail(
    { portfolio_id: "root", name: "BX Wealth", node_kind: "root", fund_code: null, status: "active" },
    {
      value: "48765432.10",
      value_source: "aggregate",
      remaining_invested_capital: "16320114.55",
    },
  ),
  nadav: detail({
    portfolio_id: "nadav",
    name: "Nadav",
    node_kind: "person",
    fund_code: null,
    status: "active",
  }, { value_source: "aggregate" }),
  "pe-1": detail({
    portfolio_id: "pe-1",
    name: "Private Equity",
    node_kind: "sub_portfolio",
    fund_code: null,
    status: "active",
  }),
};

const status = {
  corpus_root: "/home/nevo/BX Wealth",
  corpus_present: true,
  schema_version: "0029",
  owner_scope: "primary",
  last_import_run: {
    id: "run-2",
    kind: "import",
    status: "complete",
    ended_at: "2026-11-18T14:22:09Z",
  },
  last_approved_dataset: {
    id: "dataset-2",
    version: 2,
    approved_at: "2026-11-18T14:31:44Z",
  },
  counts: {
    documents: 319,
    funds: 15,
    portfolios: 24,
    contributions: 137,
    distributions: 61,
    valuations: 210,
    tax_records: 111,
  },
};

const session = {
  id: "session-1",
  owner_id: "owner-1",
  adapter_id: "investment_breakdown",
  adapter_version: "1.0.0",
  kind: "upload",
  status: "review",
  phase: "review",
  inputs: {},
  counts: { records: { position: 1 } },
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
      original_filename: "Nadav PE Investment Breakdown 2025-03-31.xlsx",
      display_filename: "Nadav PE Investment Breakdown 2025-03-31.xlsx",
      sha256: "abc",
      size_bytes: 8421,
      validated_mime_type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      status: "parsed",
      reason: null,
      duplicate_of: null,
      blocked_by_display_filename: null,
      blocked_by_session_id: null,
      blocked_by_session_status: null,
      blocked_by_created_at: null,
      deleted_at: null,
    },
  ],
  documents: [],
  records: [
    {
      id: "record-1",
      document_id: "doc-1",
      record_type: "position",
      natural_key: "investment_breakdown:2025-03-31:bxg:7 brew",
      payload: {
        investment_name: "7 Brew BXG Common Equity",
        capital_invested: "1000.00",
      },
      status: "staged",
      reason: null,
    },
  ],
  exceptions: [],
  record_counts: { position: 1 },
  can_commit: true,
  portfolios: [
    {
      portfolio_id: "pe-1",
      name: "Private Equity",
      kind: "sub_portfolio",
      parent_portfolio_id: "nadav",
    },
    {
      portfolio_id: "nadav",
      name: "Nadav",
      kind: "person",
      parent_portfolio_id: null,
    },
  ],
};

function json(route, body, statusCode = 200) {
  return route.fulfill({
    status: statusCode,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function newPage(browser, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent =
        '[data-testid="dev-mode-banner"]{display:none!important}';
      document.head.appendChild(style);
    });
  });
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();

    if (method === "GET" && path.endsWith("/bx-wealth/status")) {
      return json(route, status);
    }
    if (method === "GET" && path.endsWith("/bx-wealth/portfolios")) {
      return json(route, hierarchy);
    }
    if (method === "GET" && path.includes("/bx-wealth/portfolios/")) {
      const id = decodeURIComponent(path.split("/").pop());
      return details[id]
        ? json(route, details[id])
        : json(route, { error: { code: "not_found", message: "Portfolio not found" } }, 404);
    }
    if (method === "GET" && path.endsWith("/imports/adapters")) {
      return json(route, {
        items: [
          {
            id: "investment_breakdown",
            display_name: "Investment Breakdown",
            version: "1.0.0",
            supported_formats: ["xlsx"],
            capabilities: { bootstrap: false, runtime: true },
          },
        ],
        total: 1,
        limit: 50,
        offset: 0,
      });
    }
    if (method === "GET" && path.endsWith("/imports")) {
      return json(route, { items: [session], total: 1, limit: 50, offset: 0 });
    }
    if (method === "GET" && path.endsWith("/imports/session-1/preview")) {
      return json(route, preview);
    }
    if (method === "POST" && path.endsWith("/imports/session-1/mappings")) {
      const body = request.postDataJSON();
      if (Number(body.share) > 1) {
        return json(
          route,
          {
            error: {
              code: "validation_error",
              message: "share must be between 0 and 1",
              details: null,
            },
          },
          422,
        );
      }
      return json(route, { status: "recorded" });
    }
    if (method === "POST" && path.includes("/portfolios/") && path.endsWith("/transfers")) {
      const body = request.postDataJSON();
      if (Number(body.quantity) > 900) {
        return json(
          route,
          {
            error: {
              code: "validation_error",
              message: "quantity exceeds the position",
              details: null,
            },
          },
          422,
        );
      }
      return json(route, { event_id: "event-1" });
    }
    if (method === "GET" && path.endsWith("/data-load/domains")) {
      return json(route, { domains: [] });
    }
    if (method === "GET" && path.endsWith("/data-load/sources")) {
      return json(route, { domain: "market_data", sources: [] });
    }
    if (method === "GET" && path.endsWith("/data-load/history")) {
      return json(route, { entries: [], total: 0, limit: 50, offset: 0 });
    }
    return json(route, {});
  });
  return { context, page };
}

async function shoot(page, name) {
  await page.screenshot({ path: resolve(outDir, name), fullPage: false });
  console.log(`captured ${name}`);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // Allocation control during staged review.
  const documents = await newPage(browser);
  await documents.page.goto(`${uiUrl}/data-load`, { waitUntil: "domcontentloaded" });
  await documents.page.getByRole("button", { name: "Review" }).click();
  await documents.page.getByLabel("Allocate to").waitFor();
  await shoot(documents.page, "allocation-default.png");

  await documents.page.getByLabel("Share").fill("1.5");
  await documents.page.getByRole("button", { name: "Allocate" }).click();
  await documents.page.getByText("share must be between 0 and 1").waitFor();
  await shoot(documents.page, "allocation-error.png");

  await documents.page.getByLabel("Share").fill("0.5");
  await documents.page.getByRole("button", { name: "Allocate" }).click();
  await documents.page
    .getByText("Allocation recorded for this position.")
    .waitFor();
  await shoot(documents.page, "allocation-selected.png");
  await documents.context.close();

  // Person tree and movement form in BX Wealth.
  const portfolio = await newPage(browser);
  await portfolio.page.goto(`${uiUrl}/portfolios`, { waitUntil: "domcontentloaded" });
  await portfolio.page.getByRole("link", { name: /Nadav/ }).waitFor();
  await shoot(portfolio.page, "person-tree-default.png");

  await portfolio.page.getByRole("link", { name: /Private Equity/ }).click();
  await portfolio.page
    .getByRole("heading", { name: "Private Equity", level: 2 })
    .waitFor();
  await portfolio.page.getByLabel("Asset id").waitFor();
  await shoot(portfolio.page, "person-tree-selected.png");
  await shoot(portfolio.page, "movement-default.png");

  await portfolio.page.getByLabel("Asset id").fill("00000000-0000-4000-8000-000000000001");
  await portfolio.page.getByLabel("Effective date").fill("2026-03-01");
  await portfolio.page.getByLabel("Quantity (may be a portion)").fill("999");
  await portfolio.page.getByRole("button", { name: "Move" }).click();
  await portfolio.page
    .getByText("The position movement was rejected.")
    .waitFor();
  await shoot(portfolio.page, "movement-error.png");

  await portfolio.page.getByLabel("Quantity (may be a portion)").fill("10");
  await portfolio.page.getByRole("button", { name: "Move" }).click();
  await portfolio.page.getByText("Position moved.").waitFor();
  await shoot(portfolio.page, "movement-selected.png");

  await portfolio.page.goto(`${uiUrl}/portfolios?portfolio=missing`, {
    waitUntil: "domcontentloaded",
  });
  await portfolio.page.getByText("Portfolio not found").waitFor();
  await shoot(portfolio.page, "person-tree-error.png");
  await portfolio.context.close();

  await browser.close();
  console.log(`screenshots written to ${outDir}`);
}

await main();
