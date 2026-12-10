import type {
  ImportAdapter,
  ImportPreview,
  ImportSession,
} from "../../../../types/imports";

export const adapterFixture: ImportAdapter = {
  id: "schwab",
  display_name: "Charles Schwab",
  version: "1.0.0",
  supported_formats: ["text/csv"],
  capabilities: { bootstrap: false, runtime: true },
};

export const sessionFixture: ImportSession = {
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

export const previewFixture: ImportPreview = {
  session: sessionFixture,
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
      record_type: "transaction",
      natural_key: "schwab:2026-01-02:Buy:ABC:-125.00:1",
      payload: { symbol: "ABC", amount: "-125.00" },
      status: "staged",
      reason: null,
    },
  ],
  exceptions: [],
  record_counts: { transaction: 1 },
  can_commit: true,
};
