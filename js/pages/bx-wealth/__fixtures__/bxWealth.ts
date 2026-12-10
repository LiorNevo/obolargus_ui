import type {
  BxWealthDataset,
  BxWealthDatasetDetail,
  BxWealthDocument,
  BxWealthMigrationSet,
  BxWealthPortfolioDetail,
  BxWealthPortfolioHierarchy,
  BxWealthPortfolioNode,
  BxWealthRun,
  BxWealthStatus,
  BxWealthTaxRecord,
} from "../../../types/bxWealth";

const asOf = "2026-09-30";

/** Complete BX Wealth status fixture. */
export const statusFixture: BxWealthStatus = {
  corpus_root: "/home/nevo/BX Wealth",
  corpus_present: true,
  schema_version: "0021",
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
    portfolios: 22,
    contributions: 137,
    distributions: 61,
    valuations: 210,
    tax_records: 111,
  },
};

const fund = (
  portfolio_id: string,
  name: string,
  node_kind: "root" | "strategy" | "fund" | "corporate_equity",
  strategy: string | null,
  fund_code: string | null,
  value: string | null,
  remaining_invested_capital: string | null,
  children: BxWealthPortfolioNode[] = [],
): BxWealthPortfolioNode => ({
  portfolio_id,
  name,
  node_kind,
  strategy,
  fund_code,
  status: "active",
  value,
  value_source: children.length ? "aggregate" : "valuation",
  value_as_of: asOf,
  known_at: "2026-11-18T14:31:44Z",
  remaining_invested_capital,
  coverage: "complete",
  unpriced_children: [],
  unpriced_names: [],
  children,
});

/** Reference portfolio hierarchy. */
export const hierarchyFixture: BxWealthPortfolioHierarchy = {
  root: fund("root", "BX Wealth", "root", null, null, "48765432.10", "16320114.55", [
    fund("re", "Real Estate", "strategy", "real_estate", null, "31250000.00", "11200000.00", [
      fund("brepx", "BREP X", "fund", "real_estate", "BREP X", "18400000.00", "6200000.00"),
      fund("brepix", "BREP IX", "fund", "real_estate", "BREP IX", "7850000.00", "3100000.00"),
      fund("bcpix", "BCP IX", "fund", "real_estate", "BCP IX", "5000000.00", "1900000.00"),
    ]),
    fund("ce", "Corporate Equity", "strategy", "corporate_equity", null, "12540000.00", "3420114.55", [
      fund("bxunits", "BX Units", "corporate_equity", "corporate_equity", "BX", "8200000.00", "2200000.00"),
      fund("bxg", "BXG", "fund", "corporate_equity", "BXG", "4340000.00", "1220114.55"),
    ]),
    fund("pc", "Private Credit", "strategy", "private_credit", null, "4975432.10", "1700000.00", [
      fund("btop", "BTOP", "fund", "private_credit", "BTOP", "2600000.00", "900000.00"),
      fund("betp", "BETP", "fund", "private_credit", "BETP", "2375432.10", "800000.00"),
    ]),
  ]),
  as_of: asOf,
  known_as_of: null,
  currency: "USD",
  coverage: "complete",
  value: "48765432.10",
};

/** BREP X detail fixture with one missing period. */
export const brepXDetailFixture: BxWealthPortfolioDetail = {
  as_of: asOf,
  known_as_of: null,
  portfolio: {
    portfolio_id: "brepx",
    name: "BREP X",
    node_kind: "fund",
    fund_code: "BREP X",
    status: "active",
  },
  summary: {
    value: "18400000.00",
    value_source: "valuation",
    value_as_of: asOf,
    known_at: "2026-11-18T14:31:44Z",
    remaining_invested_capital: "6200000.00",
    coverage: "complete",
    currency: "USD",
    components: [],
    unpriced: [],
    unpriced_names: [],
  },
  contributions: [
    {
      id: "contrib-1",
      effective_date: "2023-03-15",
      amount: "2500000.00",
      amount_type: "initial",
      investment_date: "2023-03-15",
      election_period: null,
      investment_name: "BREP X Partners L.P.",
      source_document_id: "doc-1",
      source_page: 2,
    },
    {
      id: "contrib-2",
      effective_date: "2026-02-19",
      amount: "400000.00",
      amount_type: "capital_call",
      investment_date: "2026-02-19",
      election_period: "2025 Annual Period",
      investment_name: "BREP X Co-Invest L.P.",
      source_document_id: "doc-2",
      source_page: 3,
    },
  ],
  distributions: [
    {
      id: "dist-1",
      effective_date: "2026-08-27",
      total_net_distribution: "640000.00",
      return_of_capital: "400000.00",
      gain_on_investment: "180000.00",
      current_income: "60000.00",
      investment_name: "BREP X Partners L.P.",
      source_document_id: "doc-3",
      source_page: 4,
    },
  ],
  valuations: [
    {
      as_of_date: "2026-06-30",
      total_unrealized_value: "18200000.00",
      total_remaining_invested_capital: "6200000.00",
      source_document_id: "doc-4",
      source_page: 2,
    },
    {
      as_of_date: asOf,
      total_unrealized_value: "18400000.00",
      total_remaining_invested_capital: "6200000.00",
      source_document_id: "doc-5",
      source_page: 2,
    },
  ],
  missing_periods: ["2026-Q1"],
  investment_details: [],
  children: [],
};


/** Consolidated root detail fixture. */
export const rootDetailFixture: BxWealthPortfolioDetail = {
  ...brepXDetailFixture,
  portfolio: {
    portfolio_id: "root",
    name: "BX Wealth",
    node_kind: "root",
    fund_code: null,
    status: "active",
  },
  summary: {
    value: "48765432.10",
    value_source: "aggregate",
    value_as_of: asOf,
    known_at: "2026-11-18T14:31:44Z",
    remaining_invested_capital: "16320114.55",
    coverage: "complete",
    currency: "USD",
    components: [],
    unpriced: [],
    unpriced_names: [],
  },
  contributions: [],
  distributions: [],
  valuations: [],
  missing_periods: [],
};

/** BX Units detail fixture with missing monetary values. */
export const bxUnitsDetailFixture: BxWealthPortfolioDetail = {
  as_of: "2026-12-10",
  known_as_of: null,
  portfolio: {
    portfolio_id: "bxunits",
    name: "BX Units",
    node_kind: "corporate_equity",
    fund_code: "BX",
    status: "active",
  },
  summary: {
    value: "331370.00",
    value_source: "market_price",
    value_as_of: "2026-12-09T00:00:00Z",
    known_at: "2026-12-09T21:05:09Z",
    remaining_invested_capital: null,
    coverage: "complete",
    currency: "USD",
    components: [
      {
        asset_id: "bx-units-asset",
        quantity: "2549",
        quantity_as_of: "2026-10-01",
        price: "130.00",
        price_source: "market_price",
        price_as_of: "2026-12-09",
        value: "331370.00",
      },
    ],
    unpriced: [],
    unpriced_names: [],
  },
  contributions: [],
  distributions: [],
  valuations: [],
  missing_periods: [],
  investment_details: [],
  children: [],
};

const document = (
  index: number,
  family: string,
  fundCode: string | null,
  date: string,
  taxYear: number | null,
): BxWealthDocument => ({
  id: `doc-${index}`,
  canonical_filename: `${date} - ${fundCode ?? "BX Wealth"} - ${family}.pdf`,
  display_filename: `${date} - ${fundCode ?? "BX Wealth"} - ${family.replaceAll("_", " ")}.pdf`,
  document_family: family,
  fund_code: fundCode,
  document_date: date,
  tax_year: taxYear,
  jurisdiction:
    family === "schedule_k1" ? "federal" : family === "ptet" ? "state" : null,
  size_bytes: 180_000 + index * 37_991,
  mime_type: "application/pdf",
  page_count: 2 + index,
  content_url: `/bx-wealth/documents/doc-${index}/content`,
});

/** Document index fixture. */
export const documentFixtures: BxWealthDocument[] = [
  document(1, "capital_call", "BREP X", "2026-02-19", null),
  document(2, "distribution", "BREP X", "2026-08-27", null),
  document(3, "investor_statement", "BREP IX", "2026-06-30", null),
  document(4, "schedule_k1", "BCP IX", "2025-03-15", 2025),
  document(5, "ptet", "BTOP", "2025-03-15", 2025),
  document(6, "ytd_summary", "BXG", "2026-07-15", null),
];

const tax = (
  index: number,
  year: number,
  fundCode: string,
  jurisdiction: "federal" | "state",
): BxWealthTaxRecord => ({
  id: `tax-${index}`,
  tax_year: year,
  fund_code: fundCode,
  document_type: jurisdiction === "state" ? "ptet" : "schedule_k1",
  jurisdiction,
  form_type: jurisdiction === "state" ? "PTET-1" : "K-1",
  key_totals:
    jurisdiction === "state"
      ? { state_taxable_income: "182400.00", state_tax_paid: "9120.00" }
      : {
          ordinary_business_income: "182400.00",
          net_capital_gain: "64120.00",
          section_199a_deduction: "36480.00",
          distributions: "250000.00",
        },
  source_document_id: `doc-${index}`,
  source_page: 6,
});

/** Tax index fixture. */
export const taxFixtures: BxWealthTaxRecord[] = [
  tax(4, 2025, "BCP IX", "federal"),
  tax(5, 2025, "BTOP", "state"),
  tax(7, 2024, "BREP X", "federal"),
  tax(8, 2024, "BREP IX", "state"),
];

const dataset = (
  version: number,
  status: BxWealthDataset["status"],
  approvedAt: string | null,
): BxWealthDataset => ({
  id: `dataset-${version}`,
  owner_id: "owner-1",
  import_run_id: `run-${version}`,
  version,
  status,
  corpus_fingerprint: `fingerprint-${version}`,
  manifest_key: `manifest-${version}`,
  record_counts: {
    contributions: 141,
    distributions: 63,
    valuations: 212,
    tax_records: 112,
    documents: 321,
  },
  totals: {
    committed_capital: "12500000.00",
    total_contributions: "9875000.00",
    total_distributions: "3421000.00",
    current_value: "48765432.10",
  },
  approved_at: approvedAt,
  approved_by: approvedAt ? "owner@example.com" : null,
  created_at: `2026-12-0${Math.min(version, 9)}T09:14:22Z`,
});

/** Staged dataset list fixture. */
export const datasetFixtures: BxWealthDataset[] = [
  dataset(3, "draft", null),
  dataset(2, "approved", "2026-11-18T14:31:44Z"),
  dataset(1, "approved", "2026-10-02T10:02:11Z"),
];

/** Dataset review fixture with one blocking exception. */
export const datasetDetailFixture: BxWealthDatasetDetail = {
  dataset: datasetFixtures[0],
  documents: [],
  records: [],
  record_counts: datasetFixtures[0].record_counts,
  exceptions: [
    {
      id: "exception-1",
      document_key: "09-01-26 - Unknown Fund - Distribution.pdf",
      kind: "unknown_fund",
      severity: "blocking",
      message:
        "Distribution references fund code 'BXZ', which is not in the portfolio registry.",
      status: "open",
    },
    {
      id: "exception-2",
      document_key: "2024-06-30 - BREP X - Investor Statement.pdf",
      kind: "missing_period",
      severity: "warning",
      message: "No valuation statement found for 2026-Q1.",
      status: "open",
    },
  ],
  can_approve: true,
};

/** Import run fixture. */
export const runFixture: BxWealthRun = {
  id: "run-3",
  owner_id: "owner-1",
  kind: "organize",
  status: "complete",
  phase: "report",
  corpus_root: "/home/nevo/BX Wealth",
  corpus_fingerprint: "fingerprint-3",
  started_at: "2026-12-08T09:14:22Z",
  ended_at: "2026-12-08T09:15:02Z",
  counts: { discovered: 321, extracted: 318, review: 2 },
  error: null,
};

/** Migration package fixture. */
export const migrationFixtures: BxWealthMigrationSet[] = [
  {
    id: "migration-2",
    package_version: "2026.11.2",
    dataset_id: "dataset-2",
    schema_version: "0021",
    corpus_fingerprint: "fingerprint-2",
    status: "verified",
    generated_at: "2026-11-18T15:10:02Z",
    applied_at: "2026-11-18T15:22:41Z",
    verified_at: "2026-11-18T15:23:18Z",
  },
  {
    id: "migration-1",
    package_version: "2026.10.1",
    dataset_id: "dataset-1",
    schema_version: "0021",
    corpus_fingerprint: "fingerprint-1",
    status: "applied",
    generated_at: "2026-10-02T09:40:19Z",
    applied_at: "2026-10-02T09:58:03Z",
    verified_at: null,
  },
];
