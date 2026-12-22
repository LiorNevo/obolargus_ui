import type {
  BxWealthDataset,
  BxWealthDatasetDetail,
  BxWealthDocument,
  BxWealthMigrationSet,
  BxWealthRun,
  BxWealthStatus,
  BxWealthTaxRecord,
} from "../../../types/bxWealth";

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
