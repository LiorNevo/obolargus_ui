/** Types for the generic document-import platform. */

export interface ImportAdapter {
  id: string;
  display_name: string;
  version: string;
  supported_formats: string[];
  capabilities: { bootstrap: boolean; runtime: boolean };
}

export interface ImportSession {
  id: string;
  owner_id: string;
  adapter_id: string | null;
  adapter_version: string | null;
  kind: "upload" | "watched_folder";
  status: string;
  phase: string;
  inputs: Record<string, unknown>;
  counts: Record<string, number>;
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
}

export interface ImportCommitReport {
  session_id: string;
  commit_id: string;
  status: string;
  counts: { records: Record<string, number>; created: number; updated: number; skipped: number };
  totals: Record<string, unknown>;
  committed_at: string;
}

export interface ImportList<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
