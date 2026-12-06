/** BX Wealth HTTP bindings. */

import { apiFetch } from "./http";
import type {
  BxWealthDataset,
  BxWealthDatasetDetail,
  BxWealthDocument,
  BxWealthList,
  BxWealthMigrationSet,
  BxWealthPortfolioDetail,
  BxWealthPortfolioHierarchy,
  BxWealthRun,
  BxWealthStatus,
  BxWealthTaxRecord,
} from "../types/bxWealth";

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `BX Wealth request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { message?: string };
      };
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep the status-based message.
    }
    throw new Error(message);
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

/** Reads the portfolio hierarchy. */
export async function fetchBxWealthHierarchy(
  signal?: AbortSignal,
): Promise<BxWealthPortfolioHierarchy> {
  return readJson(
    await apiFetch("/bx-wealth/portfolios", { signal }),
  );
}

/** Reads one portfolio. */
export async function fetchBxWealthPortfolio(
  portfolioId: string,
  signal?: AbortSignal,
): Promise<BxWealthPortfolioDetail> {
  return readJson(
    await apiFetch(`/bx-wealth/portfolios/${portfolioId}`, { signal }),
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

/** Approves a staged dataset. */
export async function approveBxWealthDataset(
  datasetId: string,
): Promise<{ dataset: BxWealthDataset; migration_command: string }> {
  return readJson(
    await apiFetch(`/bx-wealth/datasets/${datasetId}/approve`, {
      method: "POST",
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
