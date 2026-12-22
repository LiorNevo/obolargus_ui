import type {
  HistoryFiltersValue,
  IdentifierSearchParams,
} from "../types/dataLoad";

/** The list-request parameters that identify one history page. */
export interface NormalizedHistoryFilters {
  from: string | null;
  to: string | null;
  domain: string | null;
  source: string | null;
  status: string | null;
  entry_type: string | null;
}

/** Removes URL-only state and writes absent filters as null. */
export function normalizeHistoryFilters(
  filters: HistoryFiltersValue,
): NormalizedHistoryFilters {
  return {
    from: filters.from ?? null,
    to: filters.to ?? null,
    domain: filters.domain ?? null,
    source: filters.source ?? null,
    status: filters.status ?? null,
    entry_type: filters.entry_type ?? null,
  };
}

/** Trims and collapses insignificant whitespace without changing casing. */
export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ");
}

/**
 * Central registry of every cached read identity.
 *
 * Pages and API modules must not build key arrays directly. Prefix helpers are
 * used by invalidation so a list and its detail entries refresh together.
 */
export const queryKeys = {
  health: () => ["health"] as const,

  portfolios: {
    all: () => ["portfolios"] as const,
    tree: (params?: { asOf?: string | null; knownAsOf?: string | null }) =>
      ["portfolios", "tree", params ?? {}] as const,
    detail: (
      portfolioId: string,
      params?: { asOf?: string | null; knownAsOf?: string | null },
    ) => ["portfolios", "detail", portfolioId, params ?? {}] as const,
  },

  bxWealth: {
    status: () => ["bx-wealth", "status"] as const,
    documents: (filters?: Record<string, string>) =>
      ["bx-wealth", "documents", filters ?? {}] as const,
    documentContent: (documentId: string) =>
      ["bx-wealth", "document-content", documentId] as const,
    documentSheet: (documentId: string, sheet: number, offset: number) =>
      ["bx-wealth", "document-sheet", documentId, { sheet, offset }] as const,
    tax: (filters?: Record<string, string>) =>
      ["bx-wealth", "tax", filters ?? {}] as const,
    datasets: () => ["bx-wealth", "datasets"] as const,
    dataset: (datasetId: string) =>
      ["bx-wealth", "dataset", datasetId] as const,
    run: (runId: string) => ["bx-wealth", "run", runId] as const,
    migrations: () => ["bx-wealth", "migrations"] as const,
  },

  semanticLayer: {
    document: () => ["semantic-layer", "document"] as const,
  },

  assets: {
    search: (query: string, limit: number) =>
      ["assets", "search", { query, limit }] as const,
    allSearches: () => ["assets", "search"] as const,
  },

  marketSeries: {
    detail: (assetId: string, from: string, to: string) =>
      ["market-series", assetId, { from, to }] as const,
    forAsset: (assetId: string) => ["market-series", assetId] as const,
    all: () => ["market-series"] as const,
  },

  marketCoverage: {
    detail: (assetId: string, from: string, to: string) =>
      ["market-coverage", assetId, { from, to }] as const,
    forAsset: (assetId: string) => ["market-coverage", assetId] as const,
    all: () => ["market-coverage"] as const,
  },

  calendars: {
    list: () => ["calendars", "list"] as const,
    detail: (mic: string) => ["calendars", "detail", mic] as const,
    assignments: (filter: { assetId?: string; mic?: string }) =>
      ["calendars", "assignments", filter] as const,
    all: () => ["calendars"] as const,
  },

  imports: {
    adapters: () => ["imports", "adapters"] as const,
    sessions: () => ["imports", "sessions"] as const,
    preview: (sessionId: string) => ["imports", "preview", sessionId] as const,
  },

  dataLoad: {
    domains: () => ["data-load", "domains"] as const,    sources: (domain: string | null) =>
      ["data-load", "sources", domain] as const,
    allSources: () => ["data-load", "sources"] as const,
    identifierSearch: (params: IdentifierSearchParams) =>
      ["data-load", "identifier-search", params] as const,
    allIdentifierSearches: () =>
      ["data-load", "identifier-search"] as const,
    historyList: (
      filters: NormalizedHistoryFilters,
      limit: number,
      offset: number,
    ) =>
      [
        "data-load",
        "history",
        "list",
        filters,
        { limit, offset },
      ] as const,
    historyDetail: (entryId: string) =>
      ["data-load", "history", "detail", entryId] as const,
    allHistory: () => ["data-load", "history"] as const,
    progress: (groupId: string) =>
      ["data-load", "progress", groupId] as const,
    allProgress: () => ["data-load", "progress"] as const,
  },

  automation: {
    nodeTypes: () => ["automation", "node-types"] as const,
    templates: () => ["automation", "templates"] as const,
    template: (templateId: string) =>
      ["automation", "templates", templateId] as const,
    flowList: (filters: {
      status?: string;
      search?: string;
      limit: number;
      offset: number;
    }) => ["automation", "flows", "list", filters] as const,
    allFlowLists: () => ["automation", "flows", "list"] as const,
    flow: (flowId: string) => ["automation", "flows", "detail", flowId] as const,
    allFlows: () => ["automation", "flows"] as const,
    versions: (flowId: string) =>
      ["automation", "flows", flowId, "versions"] as const,
    version: (flowId: string, versionNumber: number) =>
      ["automation", "flows", flowId, "versions", versionNumber] as const,
    audit: (flowId: string) => ["automation", "flows", flowId, "audit"] as const,
    context: (flowId: string) =>
      ["automation", "flows", flowId, "context"] as const,
    triggers: (flowId: string) =>
      ["automation", "flows", flowId, "triggers"] as const,
    runList: (filters: {
      flow_id?: string;
      status?: string;
      trigger_kind?: string;
      limit: number;
      offset: number;
    }) => ["automation", "runs", "list", filters] as const,
    allRunLists: () => ["automation", "runs", "list"] as const,
    run: (runId: string) => ["automation", "runs", "detail", runId] as const,
    runMessages: (runId: string, nodeId?: string) =>
      ["automation", "runs", runId, "messages", nodeId ?? null] as const,
    runLogs: (runId: string) => ["automation", "runs", runId, "logs"] as const,
    runNode: (runId: string, nodeId: string) =>
      ["automation", "runs", runId, "nodes", nodeId] as const,
  },
};
