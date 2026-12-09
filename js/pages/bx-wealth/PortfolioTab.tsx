import { Link, useSearchParams } from "react-router-dom";
import { Alert } from "lx_client/js/components/Alert";
import { Button } from "lx_client/js/components/Button";
import { Skeleton } from "lx_client/js/components/Skeleton";
import {
  useBxWealthHierarchyQuery,
  useBxWealthPortfolioQuery,
} from "../../query/bxWealthQueries";
import type { BxWealthPortfolioNode } from "../../types/bxWealth";
import { PortfolioDetail } from "./PortfolioDetail";
import { PortfolioNavigator } from "./PortfolioNavigator";

function containsNode(
  node: BxWealthPortfolioNode,
  portfolioId: string,
): boolean {
  if (node.portfolio_id === portfolioId) return true;
  return node.children.some((child) => containsNode(child, portfolioId));
}

/** Portfolio section: navigator plus selected detail. */
export function PortfolioTab() {
  const [searchParams] = useSearchParams();
  const hierarchy = useBxWealthHierarchyQuery();
  const root = hierarchy.data?.root ?? null;
  const requestedId = searchParams.get("portfolio");
  const requestedIsKnown = Boolean(
    root && requestedId && containsNode(root, requestedId),
  );
  const selectedId =
    requestedId && requestedIsKnown
      ? requestedId
      : root?.portfolio_id ?? null;
  const detail = useBxWealthPortfolioQuery(
    requestedId && !requestedIsKnown ? null : selectedId,
  );

  if (hierarchy.isPending && !hierarchy.data) {
    return (
      <div className="bxw_split">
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
    );
  }

  if (!root) {
    return (
      <Alert tone="neutral" title="No portfolios loaded">
        The reference portfolio hierarchy has not been seeded yet. Apply the
        approved migration package, then reload this page.
      </Alert>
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
      <PortfolioNavigator
        root={root}
        selectedId={selectedId ?? root.portfolio_id}
        asOf={hierarchy.data?.as_of_date ?? null}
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
            The selected portfolio is no longer in the hierarchy.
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
          <PortfolioDetail detail={detail.data} />
        ) : null}
      </div>
    </div>
  );
}
