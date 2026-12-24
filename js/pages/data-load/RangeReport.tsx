import React, { memo, useMemo } from "react";
import type { RangeReport as RangeReportType } from "../../types/dataLoad";
import { RunOutcomeTable } from "./RunOutcomeTable";
import { groupRangeReport } from "./runGroups";
import { SourceNotices } from "./SourceNotices";

/** Range summary plus the shared grouped/filterable results table. */
export const RangeReport = memo(function RangeReport({
  report,
}: {
  report: RangeReportType;
}) {
  const groups = useMemo(() => groupRangeReport(report), [report]);

  return (
    <section className="obolargus_range_report" aria-label="Range report">
      <h2>Range report</h2>
      <dl>
        <dt>Range group ID</dt>
        <dd>{report.range_group_id}</dd>
        <dt>Range</dt>
        <dd>
          {report.from} to {report.to}
        </dd>
        <dt>Window</dt>
        <dd>{report.concurrency}</dd>
        <dt>Status</dt>
        <dd>{report.status}</dd>
        <dt>Dates requested / with loads / nothing stored</dt>
        <dd>
          {report.dates_requested} / {report.dates_with_loads} /{" "}
          {report.dates_with_nothing_stored}
        </dd>
        <dt>Fully closed dates / calendar-closed lines</dt>
        <dd>
          {report.dates_fully_closed ?? 0} /{" "}
          {report.totals.calendar_closed ?? 0}
        </dd>
        <dt>Loaded / failed</dt>
        <dd>
          {report.totals.loaded} /{" "}
          {report.totals.rejected +
            report.totals.source_unavailable +
            report.totals.rate_limited +
            report.totals.storage_failure}
        </dd>
      </dl>
      <SourceNotices notices={report.notices ?? report.dates.flatMap((date) => date.notices ?? [])} />
      <RunOutcomeTable
        groups={groups}
        tableKey={`data-load-range-report-${report.range_group_id}`}
      />
    </section>
  );
});

export default RangeReport;
