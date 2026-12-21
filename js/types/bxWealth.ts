/** BX Wealth API types. */

/** Overall corpus/import status. */
export interface BxWealthStatus {
  corpus_root: string;
  corpus_present: boolean;
  schema_version: string | null;
  owner_scope: "primary" | "staging";
  last_import_run: {
    id: string;
    kind: string;
    status: string;
    ended_at: string | null;
  } | null;
  last_approved_dataset: {
    id: string;
    version: number;
    approved_at: string;
  } | null;
  counts: {
    documents: number;
    funds: number;
    portfolios: number;
    contributions: number;
    distributions: number;
    valuations: number;
    tax_records: number;
  };
}

/** Completeness of a portfolio total. */
export type BxWealthCoverage = "complete" | "partial" | "none";

/** One node in the BX Wealth portfolio hierarchy. */
export interface BxWealthPortfolioNode {
  portfolio_id: string;
  name: string;
  node_kind:
    | "root"
    | "holding"
    | "strategy"
    | "fund"
    | "corporate_equity"
    | "person"
    | "sub_portfolio";
  strategy: string | null;
  fund_code: string | null;
  status: string;
  value: string | null;
  value_source: string | null;
  value_as_of: string | null;
  known_at: string | null;
  remaining_invested_capital: string | null;
  coverage: BxWealthCoverage;
  unpriced_children: string[];
  unpriced_names: string[];
  children: BxWealthPortfolioNode[];
}

/** Hierarchy response. */
export interface BxWealthPortfolioHierarchy {
  as_of: string;
  known_as_of: string | null;
  currency: string;
  coverage: BxWealthCoverage;
  value: string | null;
  root: BxWealthPortfolioNode | null;
  /** Person-portfolio trees, separate from the household BX Wealth root. */
  allocation_roots?: BxWealthPortfolioNode[];
}

/** One contribution row. */
export interface BxWealthContribution {
  id: string;
  effective_date: string;
  amount: string;
  amount_type: string;
  investment_date: string | null;
  election_period: string | null;
  investment_name: string;
  source_document_id: string;
  source_page: number;
}

/** One distribution row. */
export interface BxWealthDistribution {
  id: string;
  effective_date: string;
  total_net_distribution: string;
  return_of_capital: string;
  gain_on_investment: string;
  current_income: string;
  investment_name: string;
  source_document_id: string;
  source_page: number;
}

/** One valuation row. */
export interface BxWealthValuation {
  as_of_date: string;
  total_unrealized_value: string;
  total_remaining_invested_capital: string;
  source_document_id: string;
  source_page: number;
}

/** One priced component of a portfolio value. */
export interface BxWealthValuationComponent {
  asset_id: string;
  quantity: string;
  quantity_as_of: string;
  price: string;
  price_source: string;
  /** Reporting source id, when the server supplies it. */
  price_source_id?: string;
  /** Adjustment basis of the price, when the server supplies it. */
  price_adjustment?: string;
  price_as_of: string;
  value: string;
}

/** Portfolio detail response. */
export interface BxWealthPortfolioDetail {
  as_of: string;
  known_as_of: string | null;
  portfolio: {
    portfolio_id: string;
    name: string;
    node_kind: string;
    fund_code: string | null;
    status: string;
  };
  summary: {
    value: string | null;
    value_source: string | null;
    value_as_of: string | null;
    known_at: string | null;
    remaining_invested_capital: string | null;
    coverage: BxWealthCoverage;
    currency: string;
    components: BxWealthValuationComponent[];
    unpriced: string[];
    unpriced_names: string[];
  };
  contributions: BxWealthContribution[];
  distributions: BxWealthDistribution[];
  valuations: BxWealthValuation[];
  missing_periods: string[];
  derivation?: Record<string, string>;
  investment_details: unknown[];
  children: BxWealthPortfolioNode[];
}

/** Document list row. */
export interface BxWealthDocument {
  id: string;
  canonical_filename: string;
  display_filename: string;
  document_family: string;
  fund_code: string | null;
  document_date: string | null;
  tax_year: number | null;
  jurisdiction: string | null;
  size_bytes: number;
  mime_type: string;
  page_count: number | null;
  content_url: string;
}

/** One spreadsheet sheet's row window for in-app preview. */
export interface BxWealthSheetPreview {
  /** Sheet names in workbook order. */
  sheets: string[];
  /** Zero-based index of the returned sheet. */
  sheet_index: number;
  /** Name of the returned sheet. */
  name: string;
  /** Rows in the requested window. */
  rows: string[][];
  /** Rows in the sheet. */
  total_rows: number;
  /** Columns in the sheet. */
  total_columns: number;
  /** Columns included in a window. */
  column_limit: number;
  /** Rows omitted before the window. */
  offset: number;
  /** Maximum rows in a window. */
  limit: number;
}

/** Tax record list row. */
export interface BxWealthTaxRecord {
  id: string;
  tax_year: number;
  fund_code: string | null;
  document_type: string;
  jurisdiction: string | null;
  form_type: string;
  key_totals: Record<string, string>;
  source_document_id: string;
  source_page: number;
}

/** Staged dataset summary. */
export interface BxWealthDataset {
  id: string;
  owner_id: string;
  import_run_id: string;
  version: number;
  status: string;
  corpus_fingerprint: string;
  manifest_key: string;
  record_counts: Record<string, number>;
  totals: Record<string, unknown>;
  approved_at: string | null;
  approved_by: string | null;
  created_at: string;
}

/** One staging exception. */
export interface BxWealthException {
  id: string;
  document_key: string | null;
  kind: string;
  severity: "blocking" | "warning" | "info";
  message: string;
  status: string;
}

/** Staged dataset detail. */
export interface BxWealthDatasetDetail {
  dataset: BxWealthDataset;
  documents: unknown[];
  records: unknown[];
  record_counts: Record<string, number>;
  exceptions: BxWealthException[];
  can_approve: boolean;
}

/** Import run. */
export interface BxWealthRun {
  id: string;
  owner_id: string;
  kind: string;
  status: string;
  phase: string;
  corpus_root: string;
  corpus_fingerprint: string | null;
  started_at: string | null;
  ended_at: string | null;
  counts: Record<string, unknown>;
  error: string | null;
}

/** Migration set summary. */
export interface BxWealthMigrationSet {
  id: string;
  package_version: string;
  dataset_id: string;
  schema_version: string;
  corpus_fingerprint: string;
  status: string;
  generated_at: string;
  applied_at: string | null;
  verified_at: string | null;
}

/** Paginated list wrapper. */
export interface BxWealthList<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
