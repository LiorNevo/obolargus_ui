import { render, screen } from "@testing-library/react";
import type { LoadReport as LoadReportData, RangeReport as RangeReportData } from "../../../types/dataLoad";
import { DataLoadReportView } from "../DataLoadReportView";

function loadReport(): LoadReportData {
  return {
    report_version: 1,
    run_id: "run-1",
    data_domain: "market_data",
    as_of_date: "2026-10-01",
    requested_source: null,
    status: "complete",
    identifiers_requested_raw: 0,
    identifiers_duplicated: 0,
    identifiers_attempted: 0,
    loaded: 0,
    no_op: 0,
    not_resolved: 0,
    no_data_for_date: 0,
    unsupported_scheme: 0,
    rejected: 0,
    source_unavailable: 0,
    rate_limited: 0,
    storage_failure: 0,
    assets_created: 0,
    assets_adopted: 0,
    per_source_attempted: {},
    per_source_failed: {},
    identifiers: [],
    started_at: "2026-10-02T00:00:00Z",
    ended_at: "2026-10-02T00:00:01Z",
    duration_ms: 1000,
  };
}

const rangeReport: RangeReportData = {
  report_version: 1,
  data_domain: "market_data",
  range_group_id: "group-1",
  from: "2026-09-01",
  to: "2026-09-30",
  concurrency: 1,
  status: "complete",
  dates_requested: 0,
  dates_completed: 0,
  dates_failed: 0,
  dates_with_loads: 0,
  dates_with_nothing_stored: 0,
  totals: {
    identifiers_attempted: 0,
    loaded: 0,
    no_op: 0,
    not_resolved: 0,
    no_data_for_date: 0,
    unsupported_scheme: 0,
    rejected: 0,
    source_unavailable: 0,
    rate_limited: 0,
    storage_failure: 0,
    assets_created: 0,
    assets_adopted: 0,
  },
  run_ids: [],
  dates: [],
  started_at: "2026-10-02T00:00:00Z",
  ended_at: "2026-10-02T00:00:01Z",
  duration_ms: 1000,
};

describe("DataLoadReportView", () => {
  it("renders a range report payload", () => {
    render(<DataLoadReportView payload={rangeReport} />);
    expect(screen.getByRole("heading", { name: "Range report" })).toBeInTheDocument();
    expect(screen.getByText(/2026-09-01 to 2026-09-30/)).toBeInTheDocument();
  });

  it("renders a load report directly and when wrapped in an envelope", () => {
    const { rerender } = render(<DataLoadReportView payload={loadReport()} />);
    expect(screen.getByRole("heading", { name: "Report" })).toBeInTheDocument();
    rerender(<DataLoadReportView payload={{ report: loadReport() }} />);
    expect(screen.getByRole("heading", { name: "Report" })).toBeInTheDocument();
  });

  it("explains an unrecognized payload", () => {
    render(<DataLoadReportView payload={{ unexpected: true }} />);
    expect(
      screen.getByText("This payload does not contain a recognizable load report."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Unrecognized data-load payload")).toHaveTextContent(
      "unexpected",
    );
  });
});
