import { useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import {
  useBxWealthHierarchyQuery,
  useBxWealthPortfolioQuery,
} from "../../query/bxWealthQueries";
import type { BxWealthPortfolioNode } from "../../types/bxWealth";
import { formatDate, formatMoney } from "./format";

function TreeNode({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: BxWealthPortfolioNode;
  depth: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  const hasChildren = node.children.length > 0;
  return (
    <li className="bxw_tree_node">
      <div
        className="bxw_tree_row"
        style={{ paddingLeft: `${depth * 1.1}rem` }}
        data-selected={selected === node.portfolio_id || undefined}
      >
        {hasChildren ? (
          <Button
            variant="ghost"
            aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "▾" : "▸"}
          </Button>
        ) : (
          <span className="bxw_tree_toggle" aria-hidden="true" />
        )}
        <Button
          variant="ghost"
          className="bxw_tree_label"
          onClick={() => onSelect(node.portfolio_id)}
        >
          <span>{node.name}</span>
          <small>{node.node_kind.replace("_", " ")}</small>
        </Button>
        <span className="bxw_tree_value">{formatMoney(node.reported_value)}</span>
      </div>
      {hasChildren && open ? (
        <ul className="bxw_tree">
          {node.children.map((child) => (
            <TreeNode
              key={child.portfolio_id}
              node={child}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

type Row = Record<string, unknown> & { id: string };

function DetailTable({
  title,
  tableKey,
  rows,
  columns,
}: {
  title: string;
  tableKey: string;
  rows: Row[];
  columns: Array<[string, string]>;
}) {
  const tableColumns = useMemo<TableColumnDef<Row>[]>(
    () =>
      columns.map(([key, label]) => ({
        id: key,
        accessorKey: key,
        header: label,
        cell: ({ row }) => String(row.original[key] ?? "—"),
      })),
    [columns],
  );
  return (
    <section className="bxw_detail_section">
      <h3>{title}</h3>
      {rows.length === 0 ? (
        <p className="bxw_muted">No rows.</p>
      ) : (
        <Table
          tableKey={tableKey}
          columns={tableColumns}
          data={rows}
          enableSorting={false}
          enableFiltering={false}
          enablePagination={false}
          enableColumnCustomization={false}
        />
      )}
    </section>
  );
}

/** Portfolio hierarchy and detail. */
export function PortfolioTab() {
  const hierarchy = useBxWealthHierarchyQuery();
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useBxWealthPortfolioQuery(selected);

  if (hierarchy.isLoading) return <Skeleton height="12rem" />;
  if (hierarchy.isError) {
    return (
      <p role="alert" className="bxw_error">
        The portfolio hierarchy could not be loaded. Apply the schema and seed
        migration package first.
      </p>
    );
  }
  if (!hierarchy.data?.root) {
    return <p className="bxw_muted">No BX Wealth portfolios have been seeded.</p>;
  }

  return (
    <div className="bxw_split">
      <aside className="bxw_panel">
        <div className="bxw_panel_header">
          <div>
            <h2>Portfolios</h2>
            <p className="bxw_muted">
              {formatMoney(hierarchy.data.reported_value)} reported
              {hierarchy.data.as_of_date
                ? ` as of ${formatDate(hierarchy.data.as_of_date)}`
                : ""}
            </p>
          </div>
        </div>
        <ul className="bxw_tree">
          <TreeNode
            node={hierarchy.data.root}
            depth={0}
            selected={selected}
            onSelect={setSelected}
          />
        </ul>
      </aside>
      <section className="bxw_panel">
        {!selected ? (
          <p className="bxw_muted">
            Select a portfolio to inspect contributions, distributions, and
            valuations.
          </p>
        ) : detail.isLoading ? (
          <Skeleton height="10rem" />
        ) : detail.isError ? (
          <p role="alert" className="bxw_error">
            The portfolio detail could not be loaded.
          </p>
        ) : detail.data ? (
          <>
            <div className="bxw_panel_header">
              <div>
                <h2>{detail.data.portfolio.name}</h2>
                <p className="bxw_muted">
                  {detail.data.portfolio.node_kind.replace("_", " ")}
                  {detail.data.summary.as_of_date
                    ? ` · ${formatDate(detail.data.summary.as_of_date)}`
                    : ""}
                </p>
              </div>
              <Badge tone="info">
                {formatMoney(detail.data.summary.reported_value)}
              </Badge>
            </div>
            <DetailTable
              title="Contributions"
              tableKey={`bxw-contributions-${detail.data.portfolio.portfolio_id}`}
              rows={detail.data.contributions.map((row, index) => ({
                ...row,
                id: `${row.id}-${index}`,
              }))}
              columns={[
                ["effective_date", "Effective"],
                ["fund_code", "Fund"],
                ["amount", "Amount"],
                ["amount_type", "Type"],
                ["investment_name", "Investment"],
              ]}
            />
            <DetailTable
              title="Distributions"
              tableKey={`bxw-distributions-${detail.data.portfolio.portfolio_id}`}
              rows={detail.data.distributions.map((row, index) => ({
                ...row,
                id: `${row.id}-${index}`,
              }))}
              columns={[
                ["effective_date", "Effective"],
                ["total_net_distribution", "Net"],
                ["return_of_capital", "Return of capital"],
                ["gain_on_investment", "Gain"],
                ["investment_name", "Investment"],
              ]}
            />
            <DetailTable
              title="Valuations"
              tableKey={`bxw-valuations-${detail.data.portfolio.portfolio_id}`}
              rows={detail.data.valuations.map((row, index) => ({
                ...row,
                id: `${row.as_of_date}-${index}`,
              }))}
              columns={[
                ["as_of_date", "As of"],
                ["total_unrealized_value", "Unrealized"],
                ["total_remaining_invested_capital", "Remaining capital"],
              ]}
            />
          </>
        ) : null}
      </section>
    </div>
  );
}
