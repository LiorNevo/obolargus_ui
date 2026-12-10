import { useMemo, useState } from "react";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { MetricGrid } from "lx_client/js/components/MetricGrid";
import { Select } from "lx_client/js/components/Select";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import type {
  BxWealthContribution,
  BxWealthDistribution,
  BxWealthPortfolioDetail,
  BxWealthValuation,
} from "../../types/bxWealth";
import {
  formatCount,
  formatDate,
  formatMoney,
  formatMoneyOrNotReported,
  humanizeLabel,
} from "./format";
import { SourceLink } from "./SourceLink";

type ActivityKey = "valuations" | "contributions" | "distributions";

const ACTIVITIES: Array<{ key: ActivityKey; label: string }> = [
  { key: "valuations", label: "Valuations" },
  { key: "contributions", label: "Contributions" },
  { key: "distributions", label: "Distributions" },
];

function ValuationsTable({
  portfolioId,
  rows,
}: {
  portfolioId: string;
  rows: BxWealthValuation[];
}) {
  const columns = useMemo<TableColumnDef<BxWealthValuation>[]>(
    () => [
      {
        id: "as-of",
        accessorKey: "as_of_date",
        header: "As of",
        cell: ({ row }) => formatDate(row.original.as_of_date),
      },
      {
        id: "unrealized",
        accessorKey: "total_unrealized_value",
        header: "Unrealized value",
        cell: ({ row }) => formatMoney(row.original.total_unrealized_value),
      },
      {
        id: "remaining",
        accessorKey: "total_remaining_invested_capital",
        header: "Remaining capital",
        cell: ({ row }) =>
          formatMoney(row.original.total_remaining_invested_capital),
      },
      {
        id: "source",
        header: "Source",
        cell: ({ row }) => (
          <SourceLink
            documentId={row.original.source_document_id}
            page={row.original.source_page}
            label={`valuation ${row.original.as_of_date}`}
          />
        ),
      },
    ],
    [],
  );
  if (rows.length === 0) {
    return <p className="bxw_muted">No valuations recorded for this portfolio.</p>;
  }
  return (
    <Table
      tableKey={`bxw-valuations-${portfolioId}`}
      columns={columns}
      data={rows}
      enableSorting
      enablePagination
      pageSize={10}
      enableFiltering={false}
      enableColumnCustomization={false}
    />
  );
}

function ContributionsTable({
  portfolioId,
  rows,
}: {
  portfolioId: string;
  rows: BxWealthContribution[];
}) {
  const columns = useMemo<TableColumnDef<BxWealthContribution>[]>(
    () => [
      {
        id: "effective",
        accessorKey: "effective_date",
        header: "Effective",
        cell: ({ row }) => formatDate(row.original.effective_date),
      },
      {
        id: "amount",
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => formatMoney(row.original.amount),
      },
      {
        id: "type",
        accessorKey: "amount_type",
        header: "Type",
        cell: ({ row }) => humanizeLabel(row.original.amount_type),
      },
      {
        id: "investment",
        accessorKey: "investment_name",
        header: "Investment",
      },
      {
        id: "source",
        header: "Source",
        cell: ({ row }) => (
          <SourceLink
            documentId={row.original.source_document_id}
            page={row.original.source_page}
            label={`contribution ${row.original.effective_date}`}
          />
        ),
      },
    ],
    [],
  );
  if (rows.length === 0) {
    return <p className="bxw_muted">No contributions recorded for this portfolio.</p>;
  }
  return (
    <Table
      tableKey={`bxw-contributions-${portfolioId}`}
      columns={columns}
      data={rows}
      enableSorting
      enablePagination
      pageSize={10}
      enableFiltering={false}
      enableColumnCustomization={false}
    />
  );
}

function DistributionsTable({
  portfolioId,
  rows,
}: {
  portfolioId: string;
  rows: BxWealthDistribution[];
}) {
  const columns = useMemo<TableColumnDef<BxWealthDistribution>[]>(
    () => [
      {
        id: "effective",
        accessorKey: "effective_date",
        header: "Effective",
        cell: ({ row }) => formatDate(row.original.effective_date),
      },
      {
        id: "net",
        accessorKey: "total_net_distribution",
        header: "Net distribution",
        cell: ({ row }) => formatMoney(row.original.total_net_distribution),
      },
      {
        id: "roc",
        accessorKey: "return_of_capital",
        header: "Return of capital",
        cell: ({ row }) => formatMoney(row.original.return_of_capital),
      },
      {
        id: "gain",
        accessorKey: "gain_on_investment",
        header: "Gain",
        cell: ({ row }) => formatMoney(row.original.gain_on_investment),
      },
      {
        id: "investment",
        accessorKey: "investment_name",
        header: "Investment",
      },
      {
        id: "source",
        header: "Source",
        cell: ({ row }) => (
          <SourceLink
            documentId={row.original.source_document_id}
            page={row.original.source_page}
            label={`distribution ${row.original.effective_date}`}
          />
        ),
      },
    ],
    [],
  );
  if (rows.length === 0) {
    return <p className="bxw_muted">No distributions recorded for this portfolio.</p>;
  }
  return (
    <Table
      tableKey={`bxw-distributions-${portfolioId}`}
      columns={columns}
      data={rows}
      enableSorting
      enablePagination
      pageSize={10}
      enableFiltering={false}
      enableColumnCustomization={false}
    />
  );
}

/** Selected portfolio summary and economic activity. */
export function PortfolioDetail({ detail }: { detail: BxWealthPortfolioDetail }) {
  const [activity, setActivity] = useState<ActivityKey>("valuations");
  const portfolio = detail.portfolio;
  const summary = detail.summary;
  const hasActivity =
    detail.valuations.length > 0 ||
    detail.contributions.length > 0 ||
    detail.distributions.length > 0;
  return (
    <section className="bxw_panel bxw_detail" aria-label={`${portfolio.name} detail`}>
      <div className="bxw_detail_header">
        <div>
          <h2>{portfolio.name}</h2>
          <p className="bxw_muted">
            {humanizeLabel(portfolio.node_kind)}
            {portfolio.fund_code ? ` · ${portfolio.fund_code}` : ""} ·{" "}
            <Badge tone="neutral">{humanizeLabel(portfolio.status)}</Badge>
          </p>
        </div>
      </div>

      <MetricGrid
        ariaLabel={`${portfolio.name} summary`}
        items={[
          {
            label: "Value",
            value: formatMoneyOrNotReported(summary.value),
            hint: summary.value_as_of
              ? `as of ${formatDate(summary.value_as_of)}${
                  summary.value_source ? ` · ${humanizeLabel(summary.value_source)}` : ""
                }`
              : undefined,
          },
          {
            label: "Remaining capital",
            value: formatMoneyOrNotReported(
              summary.remaining_invested_capital,
            ),
          },
          { label: "Currency", value: summary.currency },
        ]}
      />

      {summary.coverage !== "complete" ? (
        <Alert
          tone="warning"
          title={
            summary.coverage === "none" ? "Not valued" : "Partial valuation"
          }
        >
          {summary.value === null
            ? `This portfolio has no value at the selected date${
                summary.unpriced_names.length > 0
                  ? `: ${summary.unpriced_names.join(", ")}`
                  : ""
              }.`
            : `${summary.unpriced.length} component(s) could not be valued at the selected date${
                summary.unpriced_names.length > 0
                  ? `: ${summary.unpriced_names.join(", ")}`
                  : ""
              }.`}
        </Alert>
      ) : null}

      {summary.components.length > 0 ? (
        <div className="bxw_components">
          <h3>Valuation components</h3>
          <ul>
            {summary.components.map((component) => (
              <li key={component.asset_id}>
                {formatCount(Number(component.quantity))} units (
                {formatDate(component.quantity_as_of)}) ×{" "}
                {formatMoney(component.price)} (
                {formatDate(component.price_as_of)}) ={" "}
                {formatMoney(component.value)}
                <span className="bxw_muted">
                  {" "}
                  · {humanizeLabel(component.price_source)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {detail.missing_periods.length > 0 ? (
        <Alert tone="warning" title="Missing valuation periods">
          {detail.missing_periods.join(", ")}
        </Alert>
      ) : null}

      {portfolio.node_kind === "root" && !hasActivity ? (
        <p className="bxw_muted">
          This consolidated view aggregates the strategy and fund portfolios.
          Select a strategy or fund for direct activity and source documents.
        </p>
      ) : (
        <>
          <div className="bxw_detail_toolbar">
            <Select
              id="bxw-portfolio-activity"
              label="Activity"
              value={activity}
              onChange={(value) => setActivity(value as ActivityKey)}
              options={ACTIVITIES.map((item) => ({
                value: item.key,
                label: item.label,
              }))}
            />
          </div>

          {activity === "contributions" ? (
            <ContributionsTable
              portfolioId={portfolio.portfolio_id}
              rows={[...detail.contributions].sort((a, b) =>
                b.effective_date.localeCompare(a.effective_date),
              )}
            />
          ) : activity === "distributions" ? (
            <DistributionsTable
              portfolioId={portfolio.portfolio_id}
              rows={[...detail.distributions].sort((a, b) =>
                b.effective_date.localeCompare(a.effective_date),
              )}
            />
          ) : (
            <ValuationsTable
              portfolioId={portfolio.portfolio_id}
              rows={[...detail.valuations].sort((a, b) =>
                b.as_of_date.localeCompare(a.as_of_date),
              )}
            />
          )}
        </>
      )}
    </section>
  );
}
