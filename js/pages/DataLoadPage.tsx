import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { usePageTitle } from "lx_client/js/navigation/usePageTitle";
import Loading from "lx_client/js/components/Loading";
import { Button } from "lx_client/js/components/Button";
import { ConfirmDialog } from "lx_client/js/components/ConfirmDialog";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Select } from "lx_client/js/components/Select";
import { Input } from "lx_client/js/components/Input";
import TabPanel from "lx_client/js/components/TabPanel";
import type {
  DomainEntry,
  HistoryFiltersValue,
  LoadReport as LoadReportType,
  RangeProgress,
  RangeReport as RangeReportType,
  SourceCatalogEntry,
} from "../types/dataLoad";
import { DataLoadApiError } from "../api/dataLoad";
import { AUTH_ENABLED } from "../auth/config";
import { useAuthStore } from "../auth/store";
import {
  OfflineUnavailableError,
  normalizeOfflineError,
} from "../offline/errors";
import { LastUpdatedLabel } from "../offline/LastUpdatedLabel";
import { useOfflineStore } from "../offline/offlineStore";
import { useDataLoadStore } from "../store/dataLoadStore";
import {
  historyDetailQueryOptions,
  useDomainsQuery,
  useHistoryDetailQuery,
  useHistoryQuery,
  useSourcesQuery,
} from "../query/dataLoadQueries";
import { useImportSessionsQuery } from "../query/importQueries";
import { useRangeProgressQuery } from "../query/progressQueries";
import {
  useLoadOnceMutation,
  useStartRangeLoadMutation,
  useStopRangeLoadMutation,
  useToggleSourceMutation,
} from "../query/mutations";
import {
  invalidateAfterLoad,
  invalidateAfterProgressTerminal,
} from "../query/invalidation";
import { normalizeHistoryFilters, queryKeys } from "../query/keys";
import { LoadReport } from "./data-load/LoadReport";
import { RangeReport } from "./data-load/RangeReport";
import { validateDraft } from "./data-load/LoadForm";
import { SourceSummary } from "./data-load/SourceSummary";
import { HistoryPanel } from "./data-load/HistoryPanel";
import { RunDetailModal } from "./data-load/RunDetailModal";
import { ManualLoadModal } from "./data-load/ManualLoadModal";
import { ProviderConnectionDialog } from "./data-load/ProviderConnectionDialog";
import { rangeReportFromDetail } from "./data-load/reportFromDetail";
import { DocumentImportSection } from "./data-load/imports/DocumentImportSection";
import "./data-load/data-load.css";

const FALLBACK_DOMAINS: DomainEntry[] = [
  {
    id: "market_data",
    label: "Market & reference data",
    loadable: true,
    unavailable_reason: null,
  },
  {
    id: "holdings",
    label: "Holdings",
    loadable: false,
    unavailable_reason: "Holdings loading is not available in this release.",
  },
];

const TERMINAL_PROGRESS_STATUSES: ReadonlySet<RangeProgress["status"]> =
  new Set(["complete", "partial", "failed"]);

type DataLoadTab = "documents" | "market";

function newGroupId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }
  return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, "0").slice(0, 12)}`;
}

function isRangeReport(
  report: LoadReportType | RangeReportType,
): report is RangeReportType {
  return "dates" in report && Array.isArray((report as RangeReportType).dates);
}

function requestMessage(error: unknown): string {
  const normalized = normalizeOfflineError(error);
  if (normalized instanceof OfflineUnavailableError) return normalized.message;
  if (normalized instanceof DataLoadApiError) return normalized.message;
  if (normalized instanceof Error) return normalized.message;
  return "The request failed.";
}

/** Filter state derived from the URL. */
function filtersFromSearch(params: URLSearchParams): HistoryFiltersValue {
  const page = Number(params.get("page") ?? "1");
  return {
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    domain: params.get("domain") ?? undefined,
    source: params.get("source") ?? undefined,
    status: params.get("status") ?? undefined,
    entry_type: params.get("entry_type") ?? undefined,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    selected: params.get("selected") ?? undefined,
  };
}

function tabFromSearch(params: URLSearchParams): DataLoadTab {
  return params.get("tab") === "market" ? "market" : "documents";
}

function failureCount(entry: {
  rejected: number;
  source_unavailable: number;
  rate_limited: number;
  storage_failure: number;
}): number {
  return (
    entry.rejected +
    entry.source_unavailable +
    entry.rate_limited +
    entry.storage_failure
  );
}

/**
 * Data Load page: document import first, scheduled market-data review second,
 * and manual market-data loading as an explicit secondary task.
 */
export function DataLoadPage() {
  usePageTitle("Data Load");
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(
    () => filtersFromSearch(searchParams),
    [searchParams],
  );
  const activeTab = tabFromSearch(searchParams);
  const selectedSessionId = searchParams.get("session");

  const domain = useDataLoadStore((state) => state.draft.domain);
  const lastReport = useDataLoadStore((state) => state.lastReport);
  const inFlightRange = useDataLoadStore((state) => state.inFlightRange);
  const setLastReport = useDataLoadStore((state) => state.setLastReport);
  const setInFlightRange = useDataLoadStore((state) => state.setInFlightRange);
  const reset = useDataLoadStore((state) => state.reset);

  const domainsQuery = useDomainsQuery();
  const sourcesQuery = useSourcesQuery(domain);
  const importSessionsQuery = useImportSessionsQuery();
  const historyPageNumber = filters.page ?? 1;
  const historyQuery = useHistoryQuery(
    filters,
    50,
    (historyPageNumber - 1) * 50,
  );

  const [restoredDetailId, setRestoredDetailId] = useState<string | null>(null);
  const detailEntryId = filters.selected ?? restoredDetailId ?? undefined;
  const detailQuery = useHistoryDetailQuery(detailEntryId);
  const progressQuery = useRangeProgressQuery(inFlightRange?.groupId ?? null);
  const online = useOfflineStore((state) => state.status.state === "online");
  const historyOffset = (historyPageNumber - 1) * 50;
  const historyKey = useMemo(
    () =>
      queryKeys.dataLoad.historyList(
        normalizeHistoryFilters(filters),
        50,
        historyOffset,
      ),
    [filters, historyOffset],
  );
  const loadOnceMutation = useLoadOnceMutation();
  const startRangeLoadMutation = useStartRangeLoadMutation();
  const stopRangeLoadMutation = useStopRangeLoadMutation();
  const toggleSourceMutation = useToggleSourceMutation(domain);

  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [busySourceId, setBusySourceId] = useState<string | null>(null);
  const [sourceMessage, setSourceMessage] = useState<string | null>(null);
  const [returnNotice, setReturnNotice] = useState<string | null>(null);
  const [stopping, setStopping] = useState(false);
  const [manualLoadOpen, setManualLoadOpen] = useState(false);
  const [connectionSource, setConnectionSource] = useState<SourceCatalogEntry | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const authPrimaryOwner = useAuthStore(
    (state) => state.actor?.isPrimaryOwner === true,
  );
  const isPrimaryOwner = !AUTH_ENABLED || authPrimaryOwner;
  const restoredNoticeRef = useRef(false);
  const terminalHandledRef = useRef<string | null>(null);

  const domains = domainsQuery.data?.domains ?? FALLBACK_DOMAINS;
  const domainsLoading = domainsQuery.isPending;
  const sources = sourcesQuery.data?.sources ?? [];
  const catalogLoading = sourcesQuery.isPending;
  const catalogRefreshing =
    sourcesQuery.isFetching && sourcesQuery.data !== undefined;
  const catalogFailure = sourcesQuery.error ?? sourcesQuery.failureReason;
  const catalogError = catalogFailure
    ? requestMessage(catalogFailure)
    : null;

  const historyPage = historyQuery.data ?? null;
  const historyLoading = historyQuery.isPending;
  const historyRefreshing =
    historyQuery.isFetching && historyQuery.data !== undefined;
  const historyFailure = historyQuery.error ?? historyQuery.failureReason;
  const historyError = historyFailure
    ? requestMessage(historyFailure)
    : null;

  const detail = detailQuery.data ?? null;
  const detailLoading = detailQuery.isPending && Boolean(detailEntryId);
  const detailError = detailQuery.error
    ? requestMessage(detailQuery.error)
    : null;
  const detailKey = queryKeys.dataLoad.historyDetail(detailEntryId ?? "");

  const progress = inFlightRange ? progressQuery.data ?? null : null;
  const isBackgroundRefresh = [
    domainsQuery,
    sourcesQuery,
    historyQuery,
    detailQuery,
  ].some((query) => query.isFetching && query.data !== undefined);

  const pendingImports =
    importSessionsQuery.data?.items.filter(
      (session) =>
        session.status === "review" || session.status === "partial",
    ).length ?? 0;
  const latestRun = historyPage?.entries.find(
    (entry) => entry.entry_type !== "source_change",
  );

  const monitorActive = running || Boolean(inFlightRange);
  useEffect(() => {
    if (!monitorActive) return undefined;
    const started = inFlightRange?.startedAt
      ? Date.parse(inFlightRange.startedAt)
      : Date.now();
    const tick = () =>
      setElapsed(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [
    monitorActive,
    inFlightRange?.groupId,
    inFlightRange?.startedAt,
  ]);

  useEffect(() => {
    restoredNoticeRef.current = false;
    terminalHandledRef.current = null;
  }, [inFlightRange?.groupId]);

  useEffect(() => {
    if (!inFlightRange) return;
    const snapshot = progressQuery.data;
    if (!snapshot) {
      if (progressQuery.isError && !restoredNoticeRef.current) {
        restoredNoticeRef.current = true;
        setReturnNotice(
          "This run may still be running on the server. Re-running is safe.",
        );
      }
      return;
    }

    if (!restoredNoticeRef.current) {
      restoredNoticeRef.current = true;
      setReturnNotice(
        TERMINAL_PROGRESS_STATUSES.has(snapshot.status)
          ? "The range run completed on the server."
          : `This run may still be running on the server (${snapshot.dates_completed} date(s) completed). Re-running is safe.`,
      );
    }

    if (
      TERMINAL_PROGRESS_STATUSES.has(snapshot.status) &&
      terminalHandledRef.current !== inFlightRange.groupId
    ) {
      const groupId = inFlightRange.groupId;
      terminalHandledRef.current = groupId;
      setRestoredDetailId(groupId);
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set("selected", groupId);
          next.set("tab", "market");
          return next;
        },
        { replace: true },
      );
      setReturnNotice("The range run completed on the server.");

      void (async () => {
        try {
          const detail = await queryClient.fetchQuery(
            historyDetailQueryOptions(groupId),
          );
          const report = rangeReportFromDetail(detail, groupId);
          if (report) {
            setLastReport({
              domain: report.data_domain,
              mode: "range",
              completedAt: new Date().toISOString(),
              groupId,
              report,
            });
            await invalidateAfterLoad(queryClient, { report, groupId });
          } else {
            await invalidateAfterProgressTerminal(queryClient, groupId);
          }
        } catch {
          setReturnNotice(
            "The run completed, but its report could not be loaded. Refresh history to try again.",
          );
          await invalidateAfterProgressTerminal(queryClient, groupId);
        } finally {
          setInFlightRange(null);
        }
      })();
    }
  }, [
    inFlightRange,
    progressQuery.data,
    progressQuery.isError,
    queryClient,
    setInFlightRange,
    setLastReport,
    setRestoredDetailId,
    setSearchParams,
  ]);

  const updateFilters = useCallback(
    (patch: Partial<HistoryFiltersValue>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === null || value === "") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      if (!("page" in patch) && !("selected" in patch)) {
        next.set("page", "1");
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleTabSelect = useCallback(
    (index: number) => {
      const next = new URLSearchParams(searchParams);
      if (index === 1) {
        next.set("tab", "market");
      } else {
        next.delete("tab");
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleSelectSession = useCallback(
    (sessionId: string | null) => {
      const next = new URLSearchParams(searchParams);
      if (sessionId) {
        next.set("session", sessionId);
      } else {
        next.delete("session");
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const submit = useCallback(async () => {
    if (useDataLoadStore.getState().inFlightRange) return;
    const draft = useDataLoadStore.getState().draft;
    const errors = validateDraft(draft, domains, sources);
    setValidationErrors(errors);
    setRequestError(null);
    if (Object.keys(errors).length > 0) return;
    setRunning(true);
    setElapsed(0);
    setReturnNotice(null);
    terminalHandledRef.current = null;
    const identifiers = draft.identifiers.map((identifier) => ({
      type: identifier.scheme,
      value: identifier.value,
    }));

    let rangeStarted = false;
    try {
      if (draft.mode === "single") {
        const report = await loadOnceMutation.mutateAsync({
          identifiers,
          date: draft.date,
          source: draft.sourceId,
          create_missing_assets: draft.createMissingAssets,
          data_domain: draft.domain,
        });
        setLastReport({
          domain: draft.domain,
          mode: "single",
          completedAt: new Date().toISOString(),
          groupId: null,
          report,
        });
      } else {
        const groupId = newGroupId();
        setInFlightRange({
          groupId,
          startedAt: new Date().toISOString(),
          from: draft.from,
          to: draft.to,
        });
        await startRangeLoadMutation.mutateAsync({
          identifiers,
          from: draft.from,
          to: draft.to,
          concurrency: draft.concurrency,
          source: draft.sourceId,
          create_missing_assets: draft.createMissingAssets,
          data_domain: draft.domain,
          client_group_id: groupId,
        });
        rangeStarted = true;
      }
    } catch (error) {
      setRequestError(requestMessage(error));
    } finally {
      if (!rangeStarted) setInFlightRange(null);
      setRunning(false);
    }
  }, [
    domains,
    loadOnceMutation,
    startRangeLoadMutation,
    setInFlightRange,
    setLastReport,
    sources,
  ]);

  const onToggle = useCallback(
    async (source: SourceCatalogEntry, enabled: boolean) => {
      setBusySourceId(source.source_id);
      setSourceMessage(null);
      try {
        const response = (await toggleSourceMutation.mutateAsync({
          sourceId: source.source_id,
          enabled,
        })) as {
          changed?: boolean;
          source?: SourceCatalogEntry;
          error?: { message?: string };
        };
        setSourceMessage(
          response.changed === false
            ? "The source was already in that state."
            : `Source ${enabled ? "enabled" : "disabled"} — recorded in history.`,
        );
      } catch (error) {
        setSourceMessage(requestMessage(error));
      } finally {
        setBusySourceId(null);
      }
    },
    [toggleSourceMutation],
  );

  const handleSourceRefresh = useCallback(() => {
    void sourcesQuery.refetch();
  }, [sourcesQuery]);

  const handleConnectionChanged = useCallback(async () => {
    await sourcesQuery.refetch();
    setSourceMessage("Charles Schwab connection updated.");
  }, [sourcesQuery]);

  const handleSelectHistory = useCallback(
    (entryId: string) => {
      setRestoredDetailId(null);
      updateFilters({ selected: entryId });
    },
    [updateFilters],
  );

  const handleHistoryPage = useCallback(
    (page: number) => updateFilters({ page }),
    [updateFilters],
  );

  const handleCloseDetail = useCallback(() => {
    setRestoredDetailId(null);
    updateFilters({ selected: undefined });
  }, [updateFilters]);

  const handleHistoryRefresh = useCallback(() => {
    void historyQuery.refetch();
  }, [historyQuery]);

  const handleStopRange = useCallback(async () => {
    if (!inFlightRange) return;
    const groupId = inFlightRange.groupId;
    setStopping(true);
    setRequestError(null);
    try {
      const result = await stopRangeLoadMutation.mutateAsync(groupId);
      setReturnNotice(
        result.stopped
          ? "Stop requested. No new dates will start; in-flight dates are allowed to finish."
          : "This run is not active on the server (for example after a restart). Dismissed it locally.",
      );
      setInFlightRange(null);
    } catch (error) {
      setRequestError(requestMessage(error));
    } finally {
      setStopping(false);
    }
  }, [inFlightRange, stopRangeLoadMutation, setInFlightRange]);

  const handleReset = useCallback(() => {
    setResetConfirmOpen(true);
  }, []);

  const openManualLoad = useCallback(() => {
    setRequestError(null);
    setManualLoadOpen(true);
  }, []);

  const report = lastReport?.report ?? null;

  return (
    <div className="obolargus_data_load_page">
      <header className="obolargus_page_header">
        <div className="obolargus_page_header_text">
          <h1>Data Load</h1>
          <p>
            Import documents and review scheduled market-data runs. Manual
            market-data loads are available when needed.
          </p>
        </div>
        <div className="obolargus_page_header_actions">
          <span className="obolargus_status_chip">
            {online ? "Online" : "Offline"}
          </span>
          {pendingImports > 0 ? (
            <span className="obolargus_status_chip">
              {pendingImports} import(s) awaiting review
            </span>
          ) : null}
          <Button type="button" variant="ghost" onClick={handleReset}>
            Reset draft and report
          </Button>
        </div>
      </header>

      <div className="obolargus_status_region" aria-live="polite" role="status">
        {running || inFlightRange ? `Running… ${elapsed}s` : null}
        {progress
          ? ` ${progress.status} — ${progress.dates_completed} of ${
              progress.dates_requested ?? "?"
            } date(s) completed.`
          : inFlightRange
            ? " Starting — waiting for the first date."
            : null}
        {progress && !online ? " Last known progress — not live." : null}
        {isBackgroundRefresh ? " Refreshing data…" : null}
        {returnNotice}
        {sourceMessage}
      </div>

      {requestError && !manualLoadOpen ? (
        <div className="obolargus_alert" role="alert">
          <p>Load failed: {requestError}</p>
          <Button type="button" onClick={submit}>
            Retry
          </Button>
        </div>
      ) : null}

      <TabPanel
        ariaLabel="Data Load views"
        className="obolargus_data_load_tabs"
        tabs={[
          { id: "documents", header: "Documents" },
          { id: "market", header: "Market data" },
        ]}
        selected={activeTab === "documents" ? 0 : 1}
        onSelect={handleTabSelect}
        content={
          activeTab === "documents" ? (
            <DocumentImportSection
              selectedSessionId={selectedSessionId}
              onSelectSession={handleSelectSession}
            />
          ) : (
            <div className="obolargus_market_tab">
              <div className="obolargus_market_toolbar">
                <div>
                  <h2>Market data</h2>
                  <p>
                    Scheduled loads and run history. Manual loads are
                    exceptional.
                  </p>
                </div>
                <Button type="button" variant="secondary" onClick={openManualLoad}>
                  Run manual load
                </Button>
              </div>

              <div className="obolargus_market_grid">
                <div className="obolargus_panel">
                  <h2>Recent activity</h2>
                  {latestRun ? (
                    <dl className="obolargus_report_summary">
                      <dt>Status</dt>
                      <dd>{latestRun.status}</dd>
                      <dt>Started</dt>
                      <dd>{latestRun.started_at}</dd>
                      <dt>Domain</dt>
                      <dd>{latestRun.data_domain ?? "—"}</dd>
                      <dt>Loaded</dt>
                      <dd>{latestRun.loaded}</dd>
                      <dt>Failures</dt>
                      <dd>{failureCount(latestRun)}</dd>
                    </dl>
                  ) : (
                    <p>No scheduled runs yet.</p>
                  )}
                </div>
                <div className="obolargus_panel obolargus_sources_panel">
                  <SourceSummary
                    sources={sources}
                    busySourceId={busySourceId}
                    loading={catalogLoading}
                    refreshing={catalogRefreshing}
                    onRefresh={handleSourceRefresh}
                    onToggle={onToggle}
                    isPrimaryOwner={isPrimaryOwner}
                    onConnectionAction={setConnectionSource}
                  />
                </div>
              </div>

              {inFlightRange ? (
                <div
                  className="obolargus_panel obolargus_report_panel obolargus_run_monitor"
                  aria-busy="true"
                >
                  <h2>Run monitor</h2>
                  <dl className="obolargus_report_summary">
                    <dt>Group ID</dt>
                    <dd>{inFlightRange.groupId}</dd>
                    <dt>Range</dt>
                    <dd>
                      {inFlightRange.from} to {inFlightRange.to}
                    </dd>
                    <dt>Status</dt>
                    <dd>{progress?.status ?? "starting"}</dd>
                    <dt>Dates completed</dt>
                    <dd>
                      {progress?.dates_completed ?? 0} /{" "}
                      {progress?.dates_requested ?? "?"}
                    </dd>
                    <dt>Dates failed</dt>
                    <dd>{progress?.dates_failed ?? 0}</dd>
                    <dt>Dates with loads</dt>
                    <dd>{progress?.dates_with_loads ?? 0}</dd>
                    <dt>Fully closed dates / closed lines</dt>
                    <dd>
                      {progress?.dates_fully_closed ?? 0} /{" "}
                      {progress?.calendar_closed ?? 0}
                    </dd>
                    <dt>Started</dt>
                    <dd>{inFlightRange.startedAt}</dd>
                    <dt>Last update</dt>
                    <dd>{progress?.updated_at ?? "waiting for the first date"}</dd>
                    <dt>Elapsed</dt>
                    <dd>{elapsed}s</dd>
                  </dl>
                  <p className="obolargus_form_note">
                    Polling every 2 seconds. The run continues on the server if
                    you leave this page.
                  </p>
                  <p className="obolargus_form_note">
                    If the services were restarted, this run is no longer
                    active. Use Stop run to dismiss it.
                  </p>
                  {progress && !online ? (
                    <p className="obolargus_form_note">
                      Last known progress — not live.
                    </p>
                  ) : null}
                  <div className="obolargus_form_actions">
                    <Button
                      type="button"
                      variant="danger"
                      onClick={handleStopRange}
                      disabled={stopping}
                    >
                      {stopping ? "Stopping…" : "Stop run"}
                    </Button>
                  </div>
                </div>
              ) : running ? (
                <div
                  className="obolargus_panel obolargus_report_panel obolargus_loading_block"
                  aria-busy="true"
                >
                  <Loading compact label={`Loading report… ${elapsed}s`} />
                  <Skeleton width="30%" height="1.5rem" />
                  <Skeleton lines={6} height="0.9rem" />
                  <Skeleton height="9rem" />
                </div>
              ) : report ? (
                <div className="obolargus_panel obolargus_report_panel">
                  {isRangeReport(report) ? (
                    <RangeReport report={report} />
                  ) : (
                    <LoadReport report={report} />
                  )}
                  {lastReport && (
                    <p className="obolargus_form_note">
                      Report completed at {lastReport.completedAt}.
                    </p>
                  )}
                </div>
              ) : null}

              <div className="obolargus_panel obolargus_history_panel">
                <LastUpdatedLabel queryKey={historyKey} />
                <div className="obolargus_history_filters" aria-label="History filters">
                  <Select
                    id="history-type"
                    label="Type"
                    value={filters.entry_type ?? ""}
                    onChange={(value) =>
                      updateFilters({ entry_type: value || undefined, page: 1 })
                    }
                    options={[
                      { value: "", label: "All types" },
                      { value: "load_run", label: "Load run" },
                      { value: "range_run", label: "Range run" },
                      { value: "source_change", label: "Configuration change" },
                    ]}
                  />
                  <Select
                    id="history-domain"
                    label="Domain"
                    value={filters.domain ?? ""}
                    onChange={(value) =>
                      updateFilters({ domain: value || undefined, page: 1 })
                    }
                    options={[
                      { value: "", label: "All domains" },
                      { value: "market_data", label: "Market data" },
                      { value: "holdings", label: "Holdings" },
                    ]}
                  />
                  <Select
                    id="history-status"
                    label="Status"
                    value={filters.status ?? ""}
                    onChange={(value) =>
                      updateFilters({ status: value || undefined, page: 1 })
                    }
                    options={[
                      { value: "", label: "All statuses" },
                      { value: "complete", label: "Complete" },
                      { value: "partial", label: "Partial" },
                      { value: "failed", label: "Failed" },
                      { value: "running", label: "Running" },
                      { value: "source_enabled", label: "Source enabled" },
                      { value: "source_disabled", label: "Source disabled" },
                    ]}
                  />
                  <Input
                    id="history-from"
                    label="From"
                    type="date"
                    value={filters.from ?? ""}
                    onChange={(value) =>
                      updateFilters({ from: value || undefined, page: 1 })
                    }
                  />
                  <Input
                    id="history-to"
                    label="To"
                    type="date"
                    value={filters.to ?? ""}
                    onChange={(value) =>
                      updateFilters({ to: value || undefined, page: 1 })
                    }
                  />
                  <Button
                    type="button"
                    onClick={() =>
                      updateFilters({
                        from: undefined,
                        to: undefined,
                        domain: undefined,
                        status: undefined,
                        entry_type: undefined,
                        page: 1,
                      })
                    }
                  >
                    Clear filters
                  </Button>
                </div>
                <HistoryPanel
                  page={historyPage}
                  filters={filters}
                  loading={historyLoading}
                  refreshing={historyRefreshing}
                  error={historyError}
                  onSelect={handleSelectHistory}
                  onPage={handleHistoryPage}
                  onRefresh={handleHistoryRefresh}
                />
              </div>
            </div>
          )
        }
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset draft?"
        message="The draft and the last report will be cleared. This cannot be undone."
        confirmLabel="Reset"
        tone="danger"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          setResetConfirmOpen(false);
          reset();
        }}
      />

      <ProviderConnectionDialog
        open={connectionSource !== null}
        sourceName={connectionSource?.display_name ?? "Charles Schwab"}
        connection={connectionSource?.connection}
        onClose={() => setConnectionSource(null)}
        onConnectionChanged={handleConnectionChanged}
      />

      <ManualLoadModal
        open={manualLoadOpen}
        onClose={() => setManualLoadOpen(false)}
        domains={domains}
        sources={sources}
        errors={validationErrors}
        running={running}
        elapsed={elapsed}
        catalogError={catalogError}
        domainsLoading={domainsLoading}
        catalogLoading={catalogLoading}
        requestError={requestError}
        onSubmit={submit}
      />

      <RunDetailModal
        open={Boolean(detailEntryId)}
        loading={detailLoading}
        error={detailError}
        detail={detail}
        onClose={handleCloseDetail}
      />
      {detail ? (
        <span className="lx_client_visually_hidden">
          <LastUpdatedLabel queryKey={detailKey} />
        </span>
      ) : null}
    </div>
  );
}

export default DataLoadPage;
