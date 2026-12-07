import { useEffect, useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import type { TableColumnDef } from "lx_client/js/components/Table";
import {
  useApproveBxWealthDatasetMutation,
  useBxWealthDatasetQuery,
  useBxWealthDatasetsQuery,
  useBxWealthRunQuery,
  useBxWealthStatusQuery,
  useStartBxWealthImportMutation,
  useStartBxWealthOrganizeMutation,
} from "../../query/bxWealthQueries";
import type { BxWealthDataset } from "../../types/bxWealth";
import { ExceptionList } from "./ExceptionList";
import { formatMoney } from "./format";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The request failed.";
}

type RecordCountRow = { id: string; recordType: string; count: number };

/** Import controls, dataset preview, and approval. */
export function ImportTab() {
  const status = useBxWealthStatusQuery();
  const datasets = useBxWealthDatasetsQuery();
  const startImport = useStartBxWealthImportMutation();
  const startOrganize = useStartBxWealthOrganizeMutation();
  const approve = useApproveBxWealthDatasetMutation();
  const [runId, setRunId] = useState<string | null>(null);
  const [selectedDataset, setSelectedDataset] = useState<string | null>(null);
  const run = useBxWealthRunQuery(runId);
  const detail = useBxWealthDatasetQuery(selectedDataset);

  useEffect(() => {
    if (run.data?.status === "complete" || run.data?.status === "partial") {
      void datasets.refetch();
    }
  }, [run.data?.status, datasets]);

  useEffect(() => {
    if (!selectedDataset && datasets.data?.items.length) {
      setSelectedDataset(datasets.data.items[0].id);
    }
  }, [datasets.data?.items, selectedDataset]);

  const datasetColumns = useMemo<TableColumnDef<BxWealthDataset>[]>(
    () => [
      {
        id: "version",
        header: "Version",
        cell: ({ row }) => `v${row.original.version}`,
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            tone={
              row.original.status === "approved"
                ? "success"
                : row.original.status === "draft"
                  ? "info"
                  : "neutral"
            }
          >
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "records",
        header: "Records",
        cell: ({ row }) =>
          Object.values(row.original.record_counts).reduce(
            (total, count) => total + count,
            0,
          ),
      },
      {
        id: "created",
        header: "Created",
        cell: ({ row }) => new Date(row.original.created_at).toLocaleString(),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Button
            variant="secondary"
            onClick={() => setSelectedDataset(row.original.id)}
          >
            Review
          </Button>
        ),
      },
    ],
    [],
  );

  const recordRows = useMemo<RecordCountRow[]>(
    () =>
      Object.entries(detail.data?.record_counts ?? {})
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([recordType, count]) => ({
          id: recordType,
          recordType,
          count,
        })),
    [detail.data?.record_counts],
  );

  const recordColumns = useMemo<TableColumnDef<RecordCountRow>[]>(
    () => [
      {
        id: "record-type",
        header: "Record type",
        cell: ({ row }) => row.original.recordType.replaceAll("_", " "),
      },
      { id: "count", accessorKey: "count", header: "Count" },
    ],
    [],
  );

  const start = () => {
    startImport.mutate(undefined, {
      onSuccess: (result) => setRunId(result.run_id),
    });
  };

  const organize = (mode: "dry_run" | "apply") => {
    startOrganize.mutate(mode, {
      onSuccess: (result) => setRunId(result.run_id),
    });
  };
  const reviewCount =
    run.data?.kind === "organize" ? Number(run.data.counts.review ?? 0) : 0;

  return (
    <div className="bxw_stack">
      <section className="bxw_panel">
        <div className="bxw_panel_header">
          <div>
            <h2>Import</h2>
            <p className="bxw_muted">
              Extract, stage, review, and approve the BX Wealth corpus.
            </p>
          </div>
          <div className="bxw_actions">
            <Button
              variant="secondary"
              onClick={() => organize("dry_run")}
              disabled={startOrganize.isPending}
            >
              Preview organization
            </Button>
            <Button
              variant="secondary"
              onClick={() => organize("apply")}
              disabled={startOrganize.isPending}
            >
              Apply organization
            </Button>
            <Button
              variant="primary"
              onClick={start}
              disabled={startImport.isPending}
            >
              {startImport.isPending ? "Starting…" : "Start import"}
            </Button>
          </div>
        </div>
        {status.isLoading ? (
          <Skeleton height="4rem" />
        ) : status.data ? (
          <dl className="bxw_stat_grid">
            <div>
              <dt>Corpus</dt>
              <dd>
                {status.data.corpus_present ? "Available" : "Missing"} ·{" "}
                {status.data.corpus_root}
              </dd>
            </div>
            <div>
              <dt>Documents</dt>
              <dd>{status.data.counts.documents}</dd>
            </div>
            <div>
              <dt>Datasets</dt>
              <dd>{datasets.data?.total ?? 0}</dd>
            </div>
            <div>
              <dt>Last approved</dt>
              <dd>
                {status.data.last_approved_dataset
                  ? `v${status.data.last_approved_dataset.version}`
                  : "None"}
              </dd>
            </div>
          </dl>
        ) : null}
        {startImport.isError ? (
          <p role="alert" className="bxw_error">
            {errorMessage(startImport.error)}
          </p>
        ) : null}
        {run.data ? (
          <p className="bxw_run_status">
            Run {run.data.id.slice(0, 8)} ·{" "}
            <Badge
              tone={
                run.data.status === "running"
                  ? "info"
                  : run.data.status === "complete"
                    ? "success"
                    : "warning"
              }
            >
              {run.data.status}
            </Badge>{" "}
            <span className="bxw_muted">{run.data.phase}</span>
            {run.data.error ? (
              <span className="bxw_error"> · {run.data.error}</span>
            ) : null}
          </p>
        ) : null}
        {run.data?.kind === "organize" && run.data.status !== "running" ? (
          <p className={reviewCount > 0 ? "bxw_error" : "bxw_muted"}>
            {reviewCount > 0
              ? `${reviewCount} file(s) are unclassified and need review.`
              : "Every discovered file is classified."}
          </p>
        ) : null}
      </section>

      <section className="bxw_panel">
        <div className="bxw_panel_header">
          <div>
            <h2>Staged datasets</h2>
            <p className="bxw_muted">
              Review the staged records, then approve the dataset that should
              produce the migration package.
            </p>
          </div>
        </div>
        {datasets.isLoading ? (
          <Skeleton height="8rem" />
        ) : datasets.isError ? (
          <p role="alert" className="bxw_error">
            {errorMessage(datasets.error)}
          </p>
        ) : datasets.data?.items.length ? (
          <Table
            tableKey="bxw-datasets"
            columns={datasetColumns}
            data={datasets.data.items}
            enableSorting={false}
            enableFiltering={false}
            enablePagination={false}
            enableColumnCustomization={false}
          />
        ) : (
          <p className="bxw_muted">No datasets yet. Start an import.</p>
        )}
      </section>

      {selectedDataset && detail.data ? (
        <section className="bxw_panel">
          <div className="bxw_panel_header">
            <div>
              <h2>Dataset v{detail.data.dataset.version}</h2>
              <p className="bxw_muted">
                {detail.data.dataset.status} ·{" "}
                {Object.values(detail.data.record_counts).reduce(
                  (total, count) => total + count,
                  0,
                )}{" "}
                records
              </p>
            </div>
            <div className="bxw_actions">
              <Button
                variant="primary"
                disabled={
                  !detail.data.can_approve ||
                  approve.isPending ||
                  detail.data.dataset.status !== "draft"
                }
                onClick={() =>
                  approve.mutate(detail.data.dataset.id, {
                    onSuccess: () => {
                      void datasets.refetch();
                      void detail.refetch();
                    },
                  })
                }
              >
                {approve.isPending ? "Approving…" : "Approve dataset"}
              </Button>
            </div>
          </div>
          <dl className="bxw_stat_grid">
            {Object.entries(detail.data.dataset.totals)
              .filter(([, value]) => typeof value !== "object" || value === null)
              .map(([key, value]) => (
                <div key={key}>
                  <dt>{key.replaceAll("_", " ")}</dt>
                  <dd>
                    {key.includes("value") ||
                    key.includes("distribution") ||
                    key.includes("call")
                      ? formatMoney(String(value))
                      : String(value)}
                  </dd>
                </div>
              ))}
          </dl>
          <h3>Exceptions</h3>
          <ExceptionList exceptions={detail.data.exceptions ?? []} />
          <Table
            tableKey="bxw-dataset-records"
            columns={recordColumns}
            data={recordRows}
            enableSorting={false}
            enableFiltering={false}
            enablePagination={false}
            enableColumnCustomization={false}
          />
          {approve.isError ? (
            <p role="alert" className="bxw_error">
              {errorMessage(approve.error)}
            </p>
          ) : null}
          {detail.data.dataset.status === "approved" ? (
            <p className="bxw_muted">
              Approved. Generate the encrypted seed package with{" "}
              <code>
                obolargus-cli bx-wealth migrations generate --dataset{" "}
                {detail.data.dataset.id} --recipient age1…
              </code>
              .
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
