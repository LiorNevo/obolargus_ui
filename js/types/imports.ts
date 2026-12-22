/** Types for the generic document-import platform. */

export interface ImportAdapter {
  id: string;
  display_name: string;
  version: string;
  supported_formats: string[];
  capabilities: { bootstrap: boolean; runtime: boolean };
}

/** Session counters: staging uses record-type keys, commit adds nested counts. */
export interface ImportSessionCounts {
  [key: string]: number | Record<string, number> | undefined;
  records?: number | Record<string, number>;
  created?: number;
  updated?: number;
  skipped?: number;
}

import type { RecordAssignment, PortfolioTarget as TreePortfolioTarget } from "./portfolios";

export interface ImportSession {
  id: string;
  owner_id: string;
  destination_portfolio_id?: string | null;
  adapter_id: string | null;
  adapter_version: string | null;
  kind: "upload" | "watched_folder";
  status: string;
  phase: string;
  inputs: Record<string, unknown>;
  counts: ImportSessionCounts;
  totals: Record<string, string>;
  error: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export interface ImportFile {
  id: string;
  session_id: string;
  original_filename: string;
  display_filename: string;
  sha256: string;
  size_bytes: number;
  validated_mime_type: string;
  status: string;
  reason: string | null;
  duplicate_of: string | null;
  blocked_by_display_filename: string | null;
  blocked_by_session_id: string | null;
  blocked_by_session_status: string | null;
  blocked_by_created_at: string | null;
  deleted_at: string | null;
}

export interface ImportDocument {
  id: string;
  file_id: string;
  document_family: string;
  document_date: string | null;
  tax_year: number | null;
  fund_code: string | null;
  extraction_status: string;
  status: string;
}

export interface ImportRecord {
  id: string;
  document_id: string | null;
  record_type: string;
  natural_key: string;
  payload: Record<string, unknown>;
  status: string;
  reason: string | null;
}

export interface ImportException {
  id: string;
  file_id: string | null;
  document_id: string | null;
  record_id: string | null;
  kind: string;
  severity: "blocking" | "warning" | "info";
  message: string;
  status: string;
}

export interface ImportPreview {
  session: ImportSession;
  files: ImportFile[];
  documents: ImportDocument[];
  records: ImportRecord[];
  exceptions: ImportException[];
  record_counts: Record<string, number>;
  can_commit: boolean;
  destination_portfolio_id?: string | null;
  portfolios?: TreePortfolioTarget[];
  record_assignments?: RecordAssignment[];
  commit_blockers?: string[];
}

export interface ImportCommitReport {
  session_id: string;
  commit_id: string;
  status: string;
  counts: { records: Record<string, number>; created: number; updated: number; skipped: number };
  totals: Record<string, unknown>;
  committed_at: string;
}

/** A portfolio available as an allocation target during review (legacy shape). */
export interface AllocationTarget {
  portfolio_id: string;
  name: string;
  kind: string;
  parent_portfolio_id: string | null;
  node_kind?: string;
  path?: { portfolio_id: string; name: string }[];
}

export interface ImportList<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
