import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { ConfirmDialog } from "lx_client/js/components/ConfirmDialog";
import { MetricGrid } from "lx_client/js/components/MetricGrid";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import { Toast, ToastRegion } from "lx_client/js/components/Toast";
import type { ToastTone } from "lx_client/js/components/Toast";
import {
  useBxWealthDatasetsQuery,
  useBxWealthRunQuery,
  useBxWealthStatusQuery,
  useStartBxWealthImportMutation,
  useStartBxWealthOrganizeMutation,
} from "../../query/bxWealthQueries";
import type { BxWealthDataset } from "../../types/bxWealth";
import { DatasetReviewModal } from "./DatasetReviewModal";
import {
  formatCount,
  formatDateTime,
  formatMoney,
  humanizeLabel,
} from "./format";

type ToastItem = {
  id: number;
  tone: ToastTone;
  title: string;
  message: string;
};

function datasetValue(dataset: BxWealthDataset): string {
  const value =
    dataset.totals.current_value ?? dataset.totals.root_reported_value;
  return value === null || value === undefined
    ? "Not reported"
    : formatMoney(String(value), "Not reported");
}

function datasetRecords(dataset: BxWealthDataset): number {
  return Object.values(dataset.record_counts).reduce(
    (total, count) => total + count,
    0,
  );
}

function statusTone(status: string): "success" | "warning" | "danger" | "info" {
  if (status === "complete" || status === "approved") return "success";
  if (status === "failed") return "danger";
  if (status === "partial" || status === "draft") return "info";
  return "warning";
}

function useElapsed(startedAt: string | null, active: boolean): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active || !startedAt) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active, startedAt]);
  if (!startedAt) return null;
  const start = Date.parse(startedAt);
  return Number.isFinite(start) ? Math.max(0, Math.floor((now - start) / 1000)) : null;
}

/** One-time bootstrap import, run progress, and staged dataset review. */
export function BootstrapTab() {
  const status = useBxWealthStatusQuery();
  const datasets = useBxWealthDatasetsQuery();
  const startImport = useStartBxWealthImportMutation();
  const startOrganize = useStartBxWealthOrganizeMutation();
  const [runId, setRunId] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const terminalRef = useRef<string | null>(null);
  const run = useBxWealthRunQuery(runId);

  const notify = (tone: ToastTone, title: string, message: string) => {
    setToasts((current) => [
      ...current,
      { id: Date.now() + Math.random(), tone, title, message },
    ]);
  };
  const dismiss = (id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  const running = run.data?.status === "running";
  const reviewCount =
    run.data?.kind === "organize" ? Number(run.data.counts.review ?? 0) : 0;
  const busy =
    running || startImport.isPending || startOrganize.isPending;
  const elapsed = useElapsed(run.data?.started_at ?? null, Boolean(running));

  useEffect(() => {
    if (!run.data || !runId || run.data.status === "running") return;
    const marker = `${runId}:${run.data.status}`;
    if (terminalRef.current === marker) return;
    terminalRef.current = marker;
    void datasets.refetch();
    if (run.data.status === "failed") {
      notify(
        "error",
        "Run failed",
        run.data.error ?? "The import run failed.",
      );
    } else {
      notify(
        "success",
        "Run complete",
        `${humanizeLabel(run.data.kind)} finished with status ${humanizeLabel(
          run.data.status,
        )}.`,
      );
    }
  }, [run.data, runId, datasets]);

  const start = () => {
    startImport.mutate(undefined, {
      onSuccess: (result) => {
        setRunId(result.run_id);
        notify("info", "Import started", "The import run is starting.");
      },
      onError: (error) => {
        notify(
          "error",
          "Import failed to start",
          error instanceof Error ? error.message : "The request failed.",
        );
      },
    });
  };

  const organize = (mode: "dry_run" | "apply") => {
    startOrganize.mutate(mode, {
      onSuccess: (result) => {
        setRunId(result.run_id);
        setApplyOpen(false);
        notify(
          "info",
          mode === "apply" ? "Organization started" : "Preview started",
          "The corpus run is starting.",
        );
      },
      onError: (error) => {
        notify(
          "error",
          "Organization failed to start",
          error instanceof Error ? error.message : "The request failed.",
        );
      },
    });
  };

  const columns: TableColumnDef<BxWealthDataset>[] = [
    {
      id: "version",
      accessorKey: "version",
      header: "Version",
      cell: ({ row }) => `v${row.original.version}`,
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge tone={statusTone(row.original.status)}>
          {humanizeLabel(row.original.status)}
        </Badge>
      ),
    },
    {
      id: "records",
      accessorFn: (row) => datasetRecords(row),
      header: "Records",
      cell: ({ row }) => formatCount(datasetRecords(row.original)),
    },
    {
      id: "value",
      header: "Root value",
      cell: ({ row }) => datasetValue(row.original),
    },
    {
      id: "created",
      accessorKey: "created_at",
      header: "Created",
      cell: ({ row }) => formatDateTime(row.original.created_at),
    },
    {
      id: "approved",
      header: "Approved",
      cell: ({ row }) =>
        row.original.approved_at
          ? formatDateTime(row.original.approved_at)
          : "—",
    },
    {
      id: "actions",
      header: "Review",
      cell: ({ row }) => (
        <Button
          variant="secondary"
          onClick={() => setSelectedDataset(row.original.id)}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="bxw_stack">
      <Alert tone="info" title="One-time historical bootstrap">
        This section imports the historical BX Wealth corpus. New documents
        are imported from <Link to="/data-load">Data Load</Link>, not here.
      </Alert>

      <section className="bxw_panel" aria-label="Bootstrap import">
        <div className="bxw_panel_header">
          <div>
            <h2>Bootstrap import</h2>
            <p className="bxw_muted">
              Organize the corpus, import a staged dataset, and approve the
              version that produces the migration package.
            </p>
          </div>
          <div className="bxw_actions">
            <Button
              variant="secondary"
              onClick={() => organize("dry_run")}
              disabled={busy}
            >
              Preview organization
            </Button>
            <Button
              variant="secondary"
              onClick={() => setApplyOpen(true)}
              disabled={busy}
            >
              Apply organization
            </Button>
            <Button variant="primary" onClick={start} disabled={busy}>
              {startImport.isPending ? "Starting…" : "Start import"}
            </Button>
          </div>
        </div>

        {status.isPending && !status.data ? (
          <Skeleton height="4rem" />
        ) : status.isError ? (
          <Alert
            tone="error"
            title="Bootstrap status unavailable"
            action={
              <Button variant="secondary" onClick={() => void status.refetch()}>
                Retry
              </Button>
            }
          >
            The corpus status could not be loaded.
          </Alert>
        ) : status.data ? (
          <MetricGrid
            ariaLabel="Bootstrap status"
            items={[
              {
                label: "Document library",
                value: status.data.corpus_present ? "Available" : "Missing",
                hint: status.data.corpus_root,
              },
              {
                label: "Documents",
                value: formatCount(status.data.counts.documents),
              },
              {
                label: "Datasets",
                value: formatCount(datasets.data?.total ?? 0),
              },
              {
                label: "Last approved",
                value: status.data.last_approved_dataset
                  ? `v${status.data.last_approved_dataset.version}`
                  : "None",
                hint: status.data.last_approved_dataset
                  ? formatDateTime(
                      status.data.last_approved_dataset.approved_at,
                    )
                  : undefined,
              },
            ]}
          />
        ) : null}

        {run.data ? (
          <div className="bxw_run_status" aria-live="polite">
            <div>
              <Badge tone={statusTone(run.data.status)}>
                {humanizeLabel(run.data.status)}
              </Badge>{" "}
              <span className="bxw_muted">
                Run {run.data.id.slice(0, 8)} · {humanizeLabel(run.data.kind)} ·{" "}
                {humanizeLabel(run.data.phase)}
              </span>
            </div>
            <div className="bxw_muted">
              {run.data.started_at
                ? `Started ${formatDateTime(run.data.started_at)}`
                : "Not started"}
              {elapsed !== null ? ` · ${elapsed}s elapsed` : ""}
              {run.data.ended_at
                ? ` · Ended ${formatDateTime(run.data.ended_at)}`
                : ""}
            </div>
            {Object.keys(run.data.counts).length > 0 ? (
              <MetricGrid
                ariaLabel="Run counts"
                items={Object.entries(run.data.counts).map(([label, value]) => ({
                  label: humanizeLabel(label),
                  value: String(value),
                }))}
              />
            ) : null}
            {run.data.kind === "organize" &&
            run.data.status !== "running" ? (
              <Alert
                tone={reviewCount > 0 ? "warning" : "success"}
                title={
                  reviewCount > 0
                    ? "Files need review"
                    : "Every discovered file is classified"
                }
              >
                {reviewCount > 0
                  ? `${reviewCount} file(s) are unclassified and need review.`
                  : "No unclassified files were found in this run."}
              </Alert>
            ) : null}
            {run.data.error ? (
              <Alert tone="error" title="Run error">
                {run.data.error}
              </Alert>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="bxw_panel" aria-label="Staged datasets">
        <div className="bxw_panel_header">
          <div>
            <h2>Staged datasets</h2>
            <p className="bxw_muted">
              Review the staged records and exceptions, then approve the draft
              that should produce the migration package.
            </p>
          </div>
        </div>
        {datasets.isError ? (
          <Alert
            tone="error"
            title="Datasets unavailable"
            action={
              <Button variant="secondary" onClick={() => void datasets.refetch()}>
                Retry
              </Button>
            }
          >
            The staged dataset list could not be loaded.
          </Alert>
        ) : datasets.data?.items.length ? (
          <Table
            tableKey="bxw-datasets"
            columns={columns}
            data={datasets.data.items}
            loading={datasets.isPending}
            skeletonRows={4}
            enableSorting
            enablePagination={false}
            enableFiltering={false}
            enableColumnCustomization={false}
          />
        ) : datasets.isPending ? (
          <Table
            tableKey="bxw-datasets"
            columns={columns}
            data={[]}
            loading
            skeletonRows={4}
            enableSorting={false}
            enablePagination={false}
            enableFiltering={false}
            enableColumnCustomization={false}
          />
        ) : (
          <Alert tone="neutral" title="No datasets yet">
            Start an import to create the first staged dataset.
          </Alert>
        )}
      </section>

      <ConfirmDialog
        open={applyOpen}
        title="Apply corpus organization?"
        message="This moves and renames files in the corpus library. Preview the organization first if you have not reviewed the plan."
        confirmLabel="Apply organization"
        tone="danger"
        busy={startOrganize.isPending}
        onCancel={() => setApplyOpen(false)}
        onConfirm={() => organize("apply")}
      />

      <DatasetReviewModal
        datasetId={selectedDataset}
        open={Boolean(selectedDataset)}
        onClose={() => setSelectedDataset(null)}
        onNotify={notify}
      />

      <ToastRegion>
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            tone={toast.tone}
            title={toast.title}
            autoCloseMs={toast.tone === "error" ? 0 : 6000}
            onClose={() => dismiss(toast.id)}
          >
            {toast.message}
          </Toast>
        ))}
      </ToastRegion>
    </div>
  );
}
