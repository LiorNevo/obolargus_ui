import type { HistoryEntry } from "../../../types/dataLoad";
import {
  adapterFixture,
  previewFixture,
  sessionFixture,
} from "../imports/__fixtures__/imports";

export { adapterFixture, previewFixture, sessionFixture };

/** One representative run used by page and history stories/tests. */
export const historyEntryFixture: HistoryEntry = {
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
