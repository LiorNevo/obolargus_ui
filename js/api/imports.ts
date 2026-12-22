/** HTTP bindings for the generic document-import platform. */

import { apiFetch } from "./http";
import type {
  ImportAdapter,
  ImportCommitReport,
  ImportList,
  ImportPreview,
  ImportSession,
} from "../types/imports";

const UPLOAD_TIMEOUT_MS = 60_000;

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Import request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // keep status message
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export async function fetchImportAdapters(): Promise<
  ImportList<ImportAdapter>
> {
  return readJson(await apiFetch("/imports/adapters"));
}

export async function fetchImportSessions(): Promise<
  ImportList<ImportSession>
> {
  return readJson(await apiFetch("/imports"));
}

export async function createImportSession(
  kind = "upload",
  adapterId?: string,
  destinationPortfolioId?: string | null,
): Promise<ImportSession> {
  return readJson(
    await apiFetch("/imports", {
      method: "POST",
      body: JSON.stringify({
        kind,
        adapter_id: adapterId ?? null,
        destination_portfolio_id: destinationPortfolioId ?? null,
      }),
    }),
  );
}

/** Set or clear the destination portfolio for an editable import session. */
export async function setImportDestination(
  sessionId: string,
  portfolioId: string | null,
): Promise<{ session_id: string; destination_portfolio_id: string | null }> {
  return readJson(
    await apiFetch(`/imports/${sessionId}/destination`, {
      method: "PATCH",
      body: JSON.stringify({ portfolio_id: portfolioId }),
    }),
  );
}

export async function uploadImportFiles(
  sessionId: string,
  files: File[],
): Promise<unknown> {
  const form = new FormData();
  for (const file of files) form.append("file", file, file.name);
  return readJson(
    await apiFetch(`/imports/${sessionId}/files`, {
      method: "POST",
      body: form,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    }),
  );
}

export async function fetchImportPreview(
  sessionId: string,
): Promise<ImportPreview> {
  return readJson(await apiFetch(`/imports/${sessionId}/preview`));
}

/** Download one owner-scoped uploaded source file. */
export async function downloadImportFile(
  sessionId: string,
  fileId: string,
): Promise<Blob> {
  const response = await apiFetch(
    `/imports/${sessionId}/files/${fileId}/content`,
  );
  if (!response.ok) {
    let message = `Import download failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // keep status message
    }
    throw new Error(message);
  }
  return response.blob();
}

export async function decideImportSubject(
  sessionId: string,
  subjectType: "record" | "document",
  subjectId: string,
  decision: "approve" | "exclude" | "defer",
  reason: string,
): Promise<{ status: string }> {
  return readJson(
    await apiFetch(`/imports/${sessionId}/decisions`, {
      method: "POST",
      body: JSON.stringify({
        subject_type: subjectType,
        subject_id: subjectId,
        decision,
        reason,
      }),
    }),
  );
}

/** Approve every staged record in one session. */
export async function approveAllImportRecords(
  sessionId: string,
): Promise<{ status: string; approved: number }> {
  return readJson(
    await apiFetch(`/imports/${sessionId}/decisions`, {
      method: "POST",
      body: JSON.stringify({
        subject_type: "record",
        decision: "approve",
        reason: "owner approved all",
        all: true,
      }),
    }),
  );
}

export async function commitImport(
  sessionId: string,
): Promise<ImportCommitReport> {
  return readJson(
    await apiFetch(`/imports/${sessionId}/commit`, { method: "POST" }),
  );
}

/** Confirm an allocation mapping for one staged record. */
export async function saveImportMapping(
  sessionId: string,
  request: {
    source_type: string;
    source_key: string;
    target_entity_type: "portfolio";
    target_entity_id: string;
    share?: string;
  },
): Promise<{ status: string }> {
  const body: Record<string, unknown> = {
    source_type: request.source_type,
    source_key: request.source_key,
    target_entity_type: request.target_entity_type,
    target_entity_id: request.target_entity_id,
  };
  if (request.share !== undefined) body.share = request.share;
  return readJson(
    await apiFetch(`/imports/${sessionId}/mappings`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

export async function discardImport(
  sessionId: string,
): Promise<{ status: string }> {
  return readJson(
    await apiFetch(`/imports/${sessionId}/discard`, { method: "POST" }),
  );
}

export async function updateImportSource(
  path: string | null,
): Promise<{ watched_folder: string | null }> {
  return readJson(
    await apiFetch("/imports/settings/source-location", {
      method: "PATCH",
      body: JSON.stringify({ path }),
    }),
  );
}

export async function scanWatchedFolder(): Promise<{
  sessions: ImportSession[];
}> {
  return readJson(await apiFetch("/imports/scan", { method: "POST" }));
}
