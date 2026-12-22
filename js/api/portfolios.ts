/** HTTP bindings for the unified portfolio tree. */

import { apiFetch } from "./http";
import type {
  PortfolioDetail,
  PortfolioTreeResponse,
  PortfolioWriteResult,
} from "../types/portfolios";

export interface PortfolioTimeParams {
  asOf?: string | null;
  knownAsOf?: string | null;
}

function timeQuery(params?: PortfolioTimeParams): string {
  const query = new URLSearchParams();
  if (params?.asOf) query.set("as_of", params.asOf);
  if (params?.knownAsOf) query.set("known_as_of", params.knownAsOf);
  const text = query.toString();
  return text ? `?${text}` : "";
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Portfolio request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep the status message when the body is not JSON.
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export async function fetchPortfolioTree(
  params?: PortfolioTimeParams,
  signal?: AbortSignal,
): Promise<PortfolioTreeResponse> {
  return readJson(
    await apiFetch(`/portfolios${timeQuery(params)}`, { signal }),
  );
}

export async function fetchPortfolioDetail(
  portfolioId: string,
  params?: PortfolioTimeParams,
  signal?: AbortSignal,
): Promise<PortfolioDetail> {
  return readJson(
    await apiFetch(
      `/portfolios/${encodeURIComponent(portfolioId)}${timeQuery(params)}`,
      { signal },
    ),
  );
}

export async function createPortfolio(
  input: {
    parentId: string;
    name: string;
    purpose?: string;
  },
  signal?: AbortSignal,
): Promise<PortfolioWriteResult> {
  return readJson(
    await apiFetch("/portfolios", {
      method: "POST",
      signal,
      body: JSON.stringify({
        parent_id: input.parentId,
        name: input.name,
        purpose: input.purpose ?? null,
      }),
    }),
  );
}

export async function updatePortfolio(
  portfolioId: string,
  input: {
    name?: string;
    purpose?: string;
    parentId?: string;
  },
  signal?: AbortSignal,
): Promise<PortfolioWriteResult> {
  return readJson(
    await apiFetch(`/portfolios/${encodeURIComponent(portfolioId)}`, {
      method: "PATCH",
      signal,
      body: JSON.stringify({
        name: input.name ?? null,
        purpose: input.purpose ?? null,
        parent_id: input.parentId ?? null,
      }),
    }),
  );
}

export async function transferPosition(
  portfolioId: string,
  request: {
    asset_id: string;
    to_portfolio_id: string;
    quantity: string;
    effective_date: string;
  },
  signal?: AbortSignal,
): Promise<{ event_id: string }> {
  return readJson(
    await apiFetch(`/portfolios/${portfolioId}/transfers`, {
      method: "POST",
      signal,
      body: JSON.stringify(request),
    }),
  );
}
