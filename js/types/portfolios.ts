/** Unified portfolio tree wire types. */

export interface PortfolioPathSegment {
  portfolio_id: string;
  name: string;
}

export interface PortfolioHolding {
  asset_id: string;
  asset_name: string;
  quantity: string;
  quantity_as_of: string;
  price: string;
  price_source: string;
  price_source_id: string;
  price_adjustment: string;
  price_as_of: string;
  price_known_at: string;
  value: string;
}

export interface PortfolioAllocationEntry {
  holding_id: string;
  source_portfolio_id: string | null;
  source_portfolio_name: string | null;
  business_unit: string;
  fund_code: string;
  investment_name: string;
  investment_date: string | null;
  call_date: string;
  share: string;
  value: string | null;
  realized_value: string | null;
  remaining_invested_capital: string | null;
  source: string;
  known_at: string;
}

export type PortfolioCoverage = "complete" | "partial" | "none";

export interface PortfolioNode {
  portfolio_id: string;
  name: string;
  node_kind: string;
  root_key: string | null;
  starter_key: string | null;
  parent_id: string | null;
  path: PortfolioPathSegment[];
  strategy: string | null;
  fund_code: string | null;
  status: string;
  value: string | null;
  value_source: string | null;
  value_as_of: string | null;
  known_at: string | null;
  remaining_invested_capital: string | null;
  coverage: PortfolioCoverage;
  unpriced_children: string[];
  unpriced_names: string[];
  holdings: PortfolioHolding[];
  allocations: PortfolioAllocationEntry[];
  children: PortfolioNode[];
}

export interface PortfolioActivity {
  missing_periods: string[];
  contributions: Array<Record<string, unknown>>;
  distributions: Array<Record<string, unknown>>;
  valuations: Array<Record<string, unknown>>;
}

export interface PortfolioDetail {
  as_of: string;
  known_as_of: string | null;
  currency: string;
  portfolio: PortfolioNode;
  activity?: PortfolioActivity;
}

export interface PortfolioTreeResponse {
  as_of: string;
  known_as_of: string | null;
  currency: string;
  coverage: PortfolioCoverage;
  value: string | null;
  roots: PortfolioNode[];
}

export interface PortfolioWriteResult {
  portfolio_id: string;
  name: string;
  purpose: string;
  parent_id: string | null;
  path: PortfolioPathSegment[];
}

export interface PortfolioTarget {
  portfolio_id: string;
  name: string;
  node_kind?: string;
  kind?: string;
  parent_portfolio_id: string | null;
  path?: PortfolioPathSegment[];
}

export interface RecordAssignment {
  record_id: string;
  record_type: string;
  scope: "portfolio_required" | "asset_level" | "document_or_tax";
  effective_destination_portfolio_id: string | null;
  effective_path: PortfolioPathSegment[];
  assignment_source: "mapping" | "load" | "none";
  share: string | null;
  blocker: string | null;
}
