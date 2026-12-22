import {
  DashboardDataError,
  type PortfolioAllocationEntry,
  type PortfolioDataAdapter,
  type PortfolioHolding,
  type PortfolioSubtreeNode,
  type PortfolioTreeOption,
  type PortfolioTreeSnapshot,
} from "lx_client/js/components/Dashboard";
import {
  createPortfolio,
  fetchPortfolioDetail,
  fetchPortfolioTree,
  transferPosition,
  updatePortfolio,
} from "../../api/portfolios";
import { BASE_PATH } from "../../config";
import type {
  PortfolioAllocationEntry as WireAllocation,
  PortfolioDetail as WireDetail,
  PortfolioHolding as WireHolding,
  PortfolioNode as WireNode,
  PortfolioTreeResponse as WireTree,
  PortfolioWriteResult,
} from "../../types/portfolios";

function isAbortError(caught: unknown): boolean {
  return (
    typeof caught === "object" &&
    caught !== null &&
    (caught as { name?: unknown }).name === "AbortError"
  );
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isPath(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (segment) =>
        typeof segment === "object" &&
        segment !== null &&
        typeof (segment as { portfolio_id?: unknown }).portfolio_id === "string" &&
        typeof (segment as { name?: unknown }).name === "string",
    )
  );
}

function isWireNode(value: unknown): value is WireNode {
  if (typeof value !== "object" || value === null) return false;
  const node = value as Record<string, unknown>;
  return (
    typeof node.portfolio_id === "string" &&
    typeof node.name === "string" &&
    typeof node.node_kind === "string" &&
    isNullableString(node.parent_id) &&
    isPath(node.path) &&
    isNullableString(node.value) &&
    isNullableString(node.value_source) &&
    isNullableString(node.value_as_of) &&
    isNullableString(node.remaining_invested_capital) &&
    ["complete", "partial", "none"].includes(String(node.coverage)) &&
    Array.isArray(node.unpriced_names) &&
    node.unpriced_names.every((item) => typeof item === "string") &&
    Array.isArray(node.children) &&
    node.children.every(isWireNode)
  );
}

function isTreeResponse(value: unknown): value is WireTree {
  if (typeof value !== "object" || value === null) return false;
  const body = value as Record<string, unknown>;
  return (
    typeof body.as_of === "string" &&
    isNullableString(body.known_as_of) &&
    typeof body.currency === "string" &&
    Array.isArray(body.roots) &&
    body.roots.every(isWireNode)
  );
}

function isDetailResponse(value: unknown): value is WireDetail {
  if (typeof value !== "object" || value === null) return false;
  const body = value as Record<string, unknown>;
  return (
    typeof body.as_of === "string" &&
    isNullableString(body.known_as_of) &&
    typeof body.currency === "string" &&
    isWireNode(body.portfolio)
  );
}

function isWriteResult(value: unknown): value is PortfolioWriteResult {
  if (typeof value !== "object" || value === null) return false;
  const body = value as Record<string, unknown>;
  return (
    typeof body.portfolio_id === "string" &&
    typeof body.name === "string" &&
    (body.path === undefined || isPath(body.path))
  );
}

function isTransferResult(value: unknown): value is { event_id: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { event_id?: unknown }).event_id === "string"
  );
}

function invalidPayload(): DashboardDataError {
  return new DashboardDataError(
    "The portfolio data returned by the server was not in the expected format.",
    { code: "invalid_portfolio_payload", retryable: false },
  );
}

function translateError(caught: unknown): DashboardDataError {
  if (caught instanceof DashboardDataError) return caught;
  const message =
    caught instanceof Error ? caught.message : "The portfolio data request failed.";
  return new DashboardDataError(message, {
    code: "portfolio_request_failed",
    retryable: true,
  });
}

function mapHolding(holding: WireHolding): PortfolioHolding {
  return {
    asset_id: holding.asset_id,
    asset_name: holding.asset_name,
    quantity: holding.quantity,
    quantity_as_of: holding.quantity_as_of,
    price: holding.price,
    price_source: holding.price_source,
    price_source_id: holding.price_source_id,
    price_adjustment: holding.price_adjustment,
    price_as_of: holding.price_as_of,
    price_known_at: holding.price_known_at,
    value: holding.value,
  };
}

function mapAllocation(allocation: WireAllocation): PortfolioAllocationEntry {
  return {
    holding_id: allocation.holding_id,
    source_portfolio_id: allocation.source_portfolio_id,
    source_portfolio_name: allocation.source_portfolio_name,
    business_unit: allocation.business_unit,
    fund_code: allocation.fund_code,
    investment_name: allocation.investment_name,
    investment_date: allocation.investment_date,
    call_date: allocation.call_date,
    share: allocation.share,
    value: allocation.value,
    realized_value: allocation.realized_value,
    remaining_invested_capital: allocation.remaining_invested_capital,
    source: allocation.source,
    known_at: allocation.known_at,
  };
}

function toSubtreeNode(node: WireNode): PortfolioSubtreeNode {
  return {
    portfolio_id: node.portfolio_id,
    name: node.name,
    node_kind: node.node_kind,
    parent_id: node.parent_id,
    root_key: node.root_key,
    starter_key: node.starter_key,
    path: node.path,
    strategy: node.strategy,
    fund_code: node.fund_code,
    status: node.status,
    value: node.value,
    value_source: node.value_source,
    value_as_of: node.value_as_of,
    known_at: node.known_at,
    remaining_invested_capital: node.remaining_invested_capital,
    coverage: node.coverage,
    unpriced_children: node.unpriced_children,
    unpriced_names: node.unpriced_names,
    holdings: (node.holdings ?? []).map(mapHolding),
    allocations: (node.allocations ?? []).map(mapAllocation),
    children: (node.children ?? []).map(toSubtreeNode),
  };
}

function flattenNode(node: WireNode, out: PortfolioTreeOption[]) {
  out.push({
    portfolio_id: node.portfolio_id,
    name: node.name,
    node_kind: node.node_kind,
    parent_portfolio_id: node.parent_id,
    path: node.path,
  });
  node.children.forEach((child) => flattenNode(child, out));
}

/** Host implementation of the portfolio dashboard widget adapter. */
export function createPortfolioAdapter(): PortfolioDataAdapter {
  return {
    async listPortfolios({ signal }) {
      try {
        const raw: unknown = await fetchPortfolioTree(undefined, signal);
        if (!isTreeResponse(raw)) throw invalidPayload();
        const out: PortfolioTreeOption[] = [];
        raw.roots.forEach((root) => flattenNode(root, out));
        return out;
      } catch (caught) {
        if (isAbortError(caught)) throw caught;
        throw translateError(caught);
      }
    },
    async loadPortfolioTree({ asOf, knownAsOf, signal }): Promise<PortfolioTreeSnapshot> {
      try {
        const raw: unknown = await fetchPortfolioTree({ asOf, knownAsOf }, signal);
        if (!isTreeResponse(raw)) throw invalidPayload();
        return {
          as_of: raw.as_of,
          known_as_of: raw.known_as_of,
          currency: raw.currency,
          coverage: raw.coverage,
          value: raw.value,
          roots: raw.roots.map(toSubtreeNode),
        };
      } catch (caught) {
        if (isAbortError(caught)) throw caught;
        throw translateError(caught);
      }
    },
    async loadPortfolioSubtree(portfolioId, { asOf, knownAsOf, signal }) {
      try {
        const raw: unknown = await fetchPortfolioDetail(
          portfolioId,
          { asOf, knownAsOf },
          signal,
        );
        if (!isDetailResponse(raw)) throw invalidPayload();
        return {
          as_of: raw.as_of,
          known_as_of: raw.known_as_of,
          currency: raw.currency,
          coverage: raw.portfolio.coverage,
          value: raw.portfolio.value,
          portfolio: toSubtreeNode(raw.portfolio),
          activity: raw.activity,
        };
      } catch (caught) {
        if (isAbortError(caught)) throw caught;
        throw translateError(caught);
      }
    },
    async createPortfolio(input, { signal }) {
      try {
        const raw: unknown = await createPortfolio(
          {
            parentId: input.parentId,
            name: input.name,
            purpose: input.purpose ?? undefined,
          },
          signal,
        );
        if (!isWriteResult(raw)) throw invalidPayload();
        return raw;
      } catch (caught) {
        if (isAbortError(caught)) throw caught;
        throw translateError(caught);
      }
    },
    async updatePortfolio(portfolioId, input, { signal }) {
      try {
        const raw: unknown = await updatePortfolio(
          portfolioId,
          {
            name: input.name ?? undefined,
            purpose: input.purpose ?? undefined,
            parentId: input.parentId ?? undefined,
          },
          signal,
        );
        if (!isWriteResult(raw)) throw invalidPayload();
        return raw;
      } catch (caught) {
        if (isAbortError(caught)) throw caught;
        throw translateError(caught);
      }
    },
    async transferPosition(portfolioId, input, { signal }) {
      try {
        const raw: unknown = await transferPosition(
          portfolioId,
          {
            asset_id: input.assetId,
            to_portfolio_id: input.toPortfolioId,
            quantity: input.quantity,
            effective_date: input.effectiveDate,
          },
          signal,
        );
        if (!isTransferResult(raw)) throw invalidPayload();
        return raw;
      } catch (caught) {
        if (isAbortError(caught)) throw caught;
        throw translateError(caught);
      }
    },
    portfolioHref(portfolioId) {
      return `${BASE_PATH}/?portfolio=${encodeURIComponent(portfolioId)}`;
    },
  };
}
