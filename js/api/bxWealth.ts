/** BX Wealth HTTP bindings. */

import { apiFetch } from "./http";
import type {
  BxWealthDataset,
  BxWealthDatasetDetail,
  BxWealthDocument,
  BxWealthSheetPreview,
  BxWealthList,
  BxWealthMigrationSet,
  BxWealthPortfolioDetail,
  BxWealthPortfolioHierarchy,
  BxWealthRun,
  BxWealthStatus,
  BxWealthTaxRecord,
} from "../types/bxWealth";

/** A BX Wealth request failure with the server status and error code. */
export class BxWealthApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details: unknown) {
    super(message);
    this.name = "BxWealthApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `BX Wealth request failed with status ${response.status}`;
    let code = "request_failed";
    let details: unknown = null;
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string; details?: unknown };
      };
      if (body.error?.message) message = body.error.message;
      if (body.error?.code) code = body.error.code;
      if (body.error?.details) details = body.error.details;
    } catch {
      // Keep the status-based message.
    }
    throw new BxWealthApiError(response.status, code, message, details);
  }
  return (await response.json()) as T;
}

/** Reads the overall BX Wealth status. */
export async function fetchBxWealthStatus(
  signal?: AbortSignal,
): Promise<BxWealthStatus> {
  return readJson(
    await apiFetch("/bx-wealth/status", { signal }),
  );
}

/** Optional time-travel parameters for BX portfolio reads. */
export interface BxWealthTimeParams {
  asOf?: string | null;
  knownAsOf?: string | null;
}

function portfolioQuery(params?: BxWealthTimeParams): string {
  const query = new URLSearchParams();
  if (params?.asOf) query.set("as_of", params.asOf);
  if (params?.knownAsOf) query.set("known_as_of", params.knownAsOf);
  const text = query.toString();
  return text ? `?${text}` : "";
}

/** Reads the portfolio hierarchy. */
export async function fetchBxWealthHierarchy(
  params?: BxWealthTimeParams,
  signal?: AbortSignal,
): Promise<BxWealthPortfolioHierarchy> {
  return readJson(
    await apiFetch(`/bx-wealth/portfolios${portfolioQuery(params)}`, { signal }),
  );
}

/** Reads one portfolio. */
export async function fetchBxWealthPortfolio(
  portfolioId: string,
  params?: BxWealthTimeParams,
  signal?: AbortSignal,
): Promise<BxWealthPortfolioDetail> {
  return readJson(
    await apiFetch(
      `/bx-wealth/portfolios/${portfolioId}${portfolioQuery(params)}`,
      { signal },
    ),
  );
}

/** Reads documents. */
export async function fetchBxWealthDocuments(
  signal?: AbortSignal,
): Promise<BxWealthList<BxWealthDocument>> {
  return readJson(
    await apiFetch("/bx-wealth/documents", { signal }),
  );
}

/** Reads one document's binary content through the authenticated API client. */
export async function fetchBxWealthDocumentContent(
  documentId: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await apiFetch(
    `/bx-wealth/documents/${documentId}/content`,
    { signal },
  );
  if (!response.ok) {
    await readJson(response);
  }
  return response.blob();
}

/** Reads one sheet row window of a spreadsheet for in-app preview. */
export async function fetchBxWealthDocumentPreview(
  documentId: string,
  page: { sheet: number; offset: number; limit: number },
  signal?: AbortSignal,
): Promise<BxWealthSheetPreview> {
  const params = new URLSearchParams({
    sheet: String(page.sheet),
    offset: String(page.offset),
    limit: String(page.limit),
  });
  return readJson(
    await apiFetch(`/bx-wealth/documents/${documentId}/preview?${params}`, {
      signal,
    }),
  );
}

/** Reads tax records. */
export async function fetchBxWealthTax(
  signal?: AbortSignal,
): Promise<BxWealthList<BxWealthTaxRecord>> {
  return readJson(await apiFetch("/bx-wealth/tax", { signal }));
}

/** Reads staged datasets. */
export async function fetchBxWealthDatasets(
  signal?: AbortSignal,
): Promise<BxWealthList<BxWealthDataset>> {
  return readJson(await apiFetch("/bx-wealth/datasets", { signal }));
}

/** Reads one staged dataset. */
export async function fetchBxWealthDataset(
  datasetId: string,
  signal?: AbortSignal,
): Promise<BxWealthDatasetDetail> {
  return readJson(
    await apiFetch(`/bx-wealth/datasets/${datasetId}`, { signal }),
  );
}

/** Starts a corpus organization run. */
export async function startBxWealthOrganize(
  mode: "dry_run" | "apply" = "dry_run",
): Promise<{ run_id: string }> {
  return readJson(
    await apiFetch("/bx-wealth/organize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode }),
    }),
  );
}

/** Starts an import run. */
export async function startBxWealthImport(
  corpusRoot?: string,
): Promise<{ run_id: string }> {
  return readJson(
    await apiFetch("/bx-wealth/imports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ corpus_root: corpusRoot ?? null }),
    }),
  );
}

/** Reads one import run. */
export async function fetchBxWealthRun(
  runId: string,
  signal?: AbortSignal,
): Promise<BxWealthRun> {
  return readJson(await apiFetch(`/bx-wealth/imports/${runId}`, { signal }));
}

/** Approves a staged dataset tied to the version the owner reviewed. */
export async function approveBxWealthDataset(
  datasetId: string,
  expectedVersion: number,
): Promise<{ dataset: BxWealthDataset; migration_command: string }> {
  return readJson(
    await apiFetch(`/bx-wealth/datasets/${datasetId}/approve`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expected_version: expectedVersion }),
    }),
  );
}

/** Records a review decision. */
export async function decideBxWealthSubject(
  datasetId: string,
  request: {
    subject_type: string;
    subject_key: string;
    decision: "approve" | "exclude" | "defer";
    reason: string;
  },
): Promise<{ status: string }> {
  return readJson(
    await apiFetch(`/bx-wealth/datasets/${datasetId}/decisions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    }),
  );
}

/** Reads migration sets. */
export async function fetchBxWealthMigrations(
  signal?: AbortSignal,
): Promise<BxWealthList<BxWealthMigrationSet>> {
  return readJson(await apiFetch("/bx-wealth/migrations", { signal }));
}

/** Moves a position or a portion of one to another portfolio. */
export async function transferPosition(
  portfolioId: string,
  request: {
    asset_id: string;
    to_portfolio_id: string;
    quantity: string;
    effective_date: string;
  },
): Promise<{ event_id: string }> {
  return readJson(
    await apiFetch(`/portfolios/${portfolioId}/transfers`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    }),
  );
}
