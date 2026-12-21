import { Link, useSearchParams } from "react-router-dom";
import { Alert } from "lx_client/js/components/Alert";
import { Button } from "lx_client/js/components/Button";
import { Input } from "lx_client/js/components/Input";
import { Skeleton } from "lx_client/js/components/Skeleton";
import {
  useBxWealthHierarchyQuery,
  useBxWealthPortfolioQuery,
} from "../../query/bxWealthQueries";
import type { BxWealthPortfolioNode } from "../../types/bxWealth";
import { PortfolioDetail } from "./PortfolioDetail";
import { PortfolioNavigator } from "./PortfolioNavigator";
import { formatDate } from "./format";

function containsNode(
  node: BxWealthPortfolioNode,
  portfolioId: string,
): boolean {
  if (node.portfolio_id === portfolioId) return true;
  return node.children.some((child) => containsNode(child, portfolioId));
}

function collectTargets(
  roots: BxWealthPortfolioNode[],
): Array<{ id: string; name: string }> {
  const targets: Array<{ id: string; name: string }> = [];
  const visit = (node: BxWealthPortfolioNode) => {
    if (node.node_kind !== "holding") {
      targets.push({ id: node.portfolio_id, name: node.name });
    }
    node.children.forEach(visit);
  };
  roots.forEach(visit);
  return targets;
}

/** Portfolio section: navigator plus selected detail. */
export function PortfolioTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const asOf = searchParams.get("as_of") ?? "";
  const knownAsOf = searchParams.get("known_as_of") ?? "";
  const timeParams = {
    asOf: asOf || null,
    knownAsOf: knownAsOf || null,
  };
  const hierarchy = useBxWealthHierarchyQuery(timeParams);
  const root = hierarchy.data?.root ?? null;
  const allocationRoots = hierarchy.data?.allocation_roots ?? [];
  const roots = root
    ? [
        root,
        ...allocationRoots.filter(
          (candidate) => !containsNode(root, candidate.portfolio_id),
        ),
      ]
    : allocationRoots;
  const requestedId = searchParams.get("portfolio");
  const requestedIsKnown = Boolean(
    requestedId && roots.some((node) => containsNode(node, requestedId)),
  );
  const selectedId =
    requestedId && requestedIsKnown
      ? requestedId
      : root?.portfolio_id ?? null;
  const detail = useBxWealthPortfolioQuery(
    requestedId && !requestedIsKnown ? null : selectedId,
    timeParams,
  );

  const setTimeParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const clearTime = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("as_of");
    next.delete("known_as_of");
    setSearchParams(next, { replace: true });
  };

  const timeControls = (
    <div className="bxw_time_travel">
      <Input
        id="bxw-portfolio-as-of"
        label="As of"
        type="date"
        value={asOf}
        onChange={(value) => setTimeParam("as_of", value)}
      />
      <Input
        id="bxw-portfolio-known-as-of"
        label="Known as of"
        type="date"
        value={knownAsOf}
        onChange={(value) => setTimeParam("known_as_of", value)}
      />
      <Button
        variant="secondary"
        onClick={clearTime}
        disabled={!asOf && !knownAsOf}
      >
        Latest
      </Button>
      <p className="bxw_time_travel_caption">
        {hierarchy.data?.known_as_of
          ? `Values as of ${formatDate(hierarchy.data.as_of)}, known as of ${formatDate(hierarchy.data.known_as_of)}.`
          : `Values as of ${formatDate(hierarchy.data?.as_of)} with latest knowledge.`}
      </p>
    </div>
  );

  if (hierarchy.isPending && !hierarchy.data) {
    return (
      <div className="bxw_split">
        {timeControls}
        <div className="bxw_panel">
          <Skeleton height="2rem" width="40%" />
          <Skeleton lines={8} height="1.5rem" />
        </div>
        <div className="bxw_panel">
          <Skeleton height="2rem" width="30%" />
          <Skeleton lines={6} height="1.5rem" />
        </div>
      </div>
    );
  }

  if (hierarchy.isError) {
    return (
      <div className="bxw_split">
        {timeControls}
        <Alert
          tone="error"
          title="Portfolio hierarchy unavailable"
          action={
            <Button variant="secondary" onClick={() => void hierarchy.refetch()}>
              Retry
            </Button>
          }
        >
          The portfolio hierarchy could not be loaded. Check the database and the
          approved migration package.
        </Alert>
      </div>
    );
  }

  if (!root) {
    return (
      <div className="bxw_split">
        {timeControls}
        <Alert tone="neutral" title="No portfolios at this date">
          No portfolio existed at the selected date, or the reference hierarchy
          has not been seeded yet.
        </Alert>
      </div>
    );
  }

  const rootHref = (() => {
    const next = new URLSearchParams(searchParams);
    next.delete("portfolio");
    const query = next.toString();
    return query ? `?${query}` : "";
  })();

  return (
    <div className="bxw_split">
      {timeControls}
      <PortfolioNavigator
        roots={roots}
        selectedId={selectedId ?? root.portfolio_id}
        asOf={hierarchy.data?.as_of ?? null}
      />
      <div className="bxw_detail_column">
        {requestedId && !requestedIsKnown ? (
          <Alert
            tone="warning"
            title="Portfolio not found"
            action={
              <Link className="bxw_text_link" to={rootHref}>
                Back to {root.name}
              </Link>
            }
          >
            The selected portfolio is no longer in the selected historical
            hierarchy.
          </Alert>
        ) : detail.isPending && !detail.data ? (
          <div className="bxw_panel" aria-busy="true">
            <Skeleton height="2rem" width="35%" />
            <Skeleton lines={3} height="1.5rem" />
            <Skeleton height="12rem" />
          </div>
        ) : detail.isError ? (
          <Alert
            tone="error"
            title="Portfolio detail unavailable"
            action={
              <Button
                variant="secondary"
                onClick={() => void detail.refetch()}
              >
                Retry
              </Button>
            }
          >
            The selected portfolio could not be loaded.
          </Alert>
        ) : detail.data ? (
          <PortfolioDetail
            detail={detail.data}
            targets={collectTargets(roots)}
          />
        ) : null}
      </div>
    </div>
  );
}
