import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "lx_client/js/components/Button";
import { Icon } from "lx_client/js/components/Icon";
import { Input } from "lx_client/js/components/Input";
import type { BxWealthPortfolioNode } from "../../types/bxWealth";
import { formatDate, formatMoney, humanizeLabel } from "./format";

interface PortfolioNavigatorProps {
  roots: BxWealthPortfolioNode[];
  selectedId: string;
  asOf: string | null;
}

function filterNode(
  node: BxWealthPortfolioNode,
  needle: string,
): BxWealthPortfolioNode | null {
  if (!needle) return node;
  const children = node.children
    .map((child) => filterNode(child, needle))
    .filter((child): child is BxWealthPortfolioNode => child !== null);
  const selfMatches =
    node.name.toLowerCase().includes(needle) ||
    (node.fund_code ?? "").toLowerCase().includes(needle);
  if (!selfMatches && children.length === 0) return null;
  return { ...node, children };
}

function PortfolioRow({
  node,
  depth,
  selectedId,
  expanded,
  onToggle,
  forceOpen,
  hrefFor,
}: {
  node: BxWealthPortfolioNode;
  depth: number;
  selectedId: string;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  forceOpen: boolean;
  hrefFor: (id: string) => string;
}) {
  const hasChildren = node.children.length > 0;
  const open = forceOpen || expanded.has(node.portfolio_id);
  const selected = node.portfolio_id === selectedId;
  return (
    <li className="bxw_tree_node">
      <div
        className="bxw_tree_row"
        data-selected={selected || undefined}
        style={{ paddingLeft: `${depth * 1.1}rem` }}
      >
        {hasChildren ? (
          <Button
            variant="ghost"
            className="bxw_tree_toggle"
            aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
            aria-expanded={open}
            onClick={() => onToggle(node.portfolio_id)}
          >
            <Icon name={open ? "expand_more" : "chevron_right"} size={18} />
          </Button>
        ) : (
          <span className="bxw_tree_toggle" aria-hidden="true" />
        )}
        <Link
          className="bxw_tree_label"
          to={hrefFor(node.portfolio_id)}
          aria-current={selected ? "true" : undefined}
        >
          <span className="bxw_tree_name">{node.name}</span>
          <small className="bxw_tree_kind">
            {humanizeLabel(node.node_kind)}
            {node.fund_code ? ` · ${node.fund_code}` : ""}
          </small>
        </Link>
        <span className="bxw_tree_value">
          {formatMoney(node.value, "Not valued")}
        </span>
      </div>
      {hasChildren && open ? (
        <ul className="bxw_tree">
          {node.children.map((child) => (
            <PortfolioRow
              key={child.portfolio_id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              expanded={expanded}
              onToggle={onToggle}
              forceOpen={forceOpen}
              hrefFor={hrefFor}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** Portfolio hierarchy navigator with search and URL-linked selection. */
export function PortfolioNavigator({
  roots,
  selectedId,
  asOf,
}: PortfolioNavigatorProps) {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(roots.map((root) => root.portfolio_id)),
  );
  const needle = query.trim().toLowerCase();
  const visibleRoots = useMemo(
    () =>
      roots
        .map((root) => filterNode(root, needle))
        .filter((root): root is BxWealthPortfolioNode => root !== null),
    [roots, needle],
  );
  const root = roots[0];

  const hrefFor = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("portfolio", id);
    return `?${next.toString()}`;
  };

  const onToggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (visibleRoots.length === 0) {
    return (
      <section className="bxw_panel bxw_navigator" aria-label="Portfolios">
        <div className="bxw_panel_header">
          <div>
            <h2>Portfolios</h2>
            <p className="bxw_muted">
              {formatMoney(root.value)} value
              {asOf ? ` as of ${formatDate(asOf)}` : ""}
            </p>
          </div>
        </div>
        <Input
          id="bxw-portfolio-search"
          label="Find portfolio"
          type="search"
          value={query}
          onChange={setQuery}
          placeholder="Name or fund code"
        />
        <p className="bxw_muted">No portfolio matches “{query.trim()}”.</p>
      </section>
    );
  }

  return (
    <section className="bxw_panel bxw_navigator" aria-label="Portfolios">
      <div className="bxw_panel_header">
        <div>
          <h2>Portfolios</h2>
          <p className="bxw_muted">
            {formatMoney(root.value)} value
            {asOf ? ` as of ${formatDate(asOf)}` : ""}
          </p>
        </div>
      </div>
      <Input
        id="bxw-portfolio-search"
        label="Find portfolio"
        type="search"
        value={query}
        onChange={setQuery}
        placeholder="Name or fund code"
      />
      <ul className="bxw_tree" aria-label="Portfolio hierarchy">
        {visibleRoots.map((visibleRoot) => (
          <PortfolioRow
            key={visibleRoot.portfolio_id}
            node={visibleRoot}
            depth={0}
            selectedId={selectedId}
            expanded={expanded}
            onToggle={onToggle}
            forceOpen={Boolean(needle)}
            hrefFor={hrefFor}
          />
        ))}
      </ul>
    </section>
  );
}
