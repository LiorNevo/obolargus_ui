import { useEffect, useMemo, useState } from "react";
import { Alert } from "lx_client/js/components/Alert";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Input } from "lx_client/js/components/Input";
import { IconButton } from "lx_client/js/components/Icon";
import { Select } from "lx_client/js/components/Select";
import { Skeleton } from "lx_client/js/components/Skeleton";
import Loading from "lx_client/js/components/Loading";
import SplitPanel from "lx_client/js/components/SplitPanel";
import { Table } from "lx_client/js/components/Table";
import TabPanel from "lx_client/js/components/TabPanel";
import type { TableColumnDef } from "lx_client/js/components/Table";
import {
  useApproveAllImportRecordsMutation,
  useCommitImportMutation,
  useCreateImportSessionMutation,
  useDecideImportSubjectMutation,
  useDiscardImportMutation,
  useDownloadImportFileMutation,
  useImportAdaptersQuery,
  useImportPreviewQuery,
  useImportSessionsQuery,
  useSetImportDestinationMutation,
  useUploadImportFilesMutation,
} from "../../../query/importQueries";
import type {
  ImportFile,
  ImportRecord,
  ImportSession,
  ImportSessionCounts,
} from "../../../types/imports";
import type {
  PortfolioTarget,
  RecordAssignment,
} from "../../../types/portfolios";
import { saveImportMapping } from "../../../api/imports";

const PORTFOLIO_SCOPED_RECORDS = new Set([
  "position",
  "holding",
  "transaction",
  "event",
  "valuation",
  "contribution",
  "distribution",
  "capital_call",
  "ytd_distribution",
  "bx_equity_snapshot",
  "allocation",
]);

/** Preview a record's effective destination/blocker and optional override. */
function AssignmentStatus({ assignment }: { assignment?: RecordAssignment }) {
  if (!assignment) return null;
  if (assignment.blocker) {
    return (
      <Badge tone="danger">{assignment.blocker}</Badge>
    );
  }
  if (!assignment.effective_destination_portfolio_id) {
    return <Badge tone="neutral">No destination</Badge>;
  }
  const path = assignment.effective_path.length
    ? assignment.effective_path.map((segment) => segment.name).join(" / ")
    : assignment.effective_destination_portfolio_id;
  return (
    <Badge tone={assignment.assignment_source === "none" ? "warning" : "success"}>
      {assignment.assignment_source}: {path}
    </Badge>
  );
}

/** Allocate one loaded record to a portfolio during review. */
function AllocationControl({
  record,
  assignment,
  sessionId,
  targets,
  onMessage,
  onError,
}: {
  record: ImportRecord;
  assignment?: RecordAssignment;
  sessionId: string;
  targets: PortfolioTarget[];
  onMessage: (message: string) => void;
  onError: (message: string) => void;
}) {
  const scope = assignment?.scope ?? "portfolio_required";
  const knownType = PORTFOLIO_SCOPED_RECORDS.has(record.record_type);
  const portfolioRequired = knownType || scope === "portfolio_required";
  const optionalAttachment = !portfolioRequired && scope === "document_or_tax";
  if ((!portfolioRequired && !optionalAttachment) || targets.length === 0) {
    return null;
  }
  const [targetId, setTargetId] = useState(
    assignment?.effective_destination_portfolio_id ??
      (portfolioRequired ? targets[0]?.portfolio_id : "") ??
      "",
  );
  const [share, setShare] = useState(assignment?.share ?? "0.7");
  const [busy, setBusy] = useState(false);
  const supportsShare =
    record.record_type === "position" || record.record_type === "allocation";
  const allocate = async () => {
    if (!targetId) return;
    setBusy(true);
    try {
      await saveImportMapping(sessionId, {
        source_type: record.record_type,
        source_key: record.natural_key,
        target_entity_type: "portfolio",
        target_entity_id: targetId,
        ...(supportsShare && share ? { share } : {}),
      });
      setBusy(false);
      onMessage(
        supportsShare
          ? "Allocation recorded for this position."
          : "Destination recorded for this record.",
      );
    } catch (error) {
      setBusy(false);
      onError(error instanceof Error ? error.message : "Allocation failed.");
    }
  };
  const options = [
    {
      value: "",
      label: optionalAttachment
        ? "Do not attach to a portfolio"
        : "Choose a portfolio…",
    },
    ...targets.map((target) => ({
      value: target.portfolio_id,
      label:
        target.path && target.path.length > 0
          ? target.path.map((segment) => segment.name).join(" / ")
          : target.name,
    })),
  ];
  return (
    <span className="document-import__decisions">
      <Select
        id={`allocate-target-${record.id}`}
        label={optionalAttachment ? "Attach to portfolio" : "Allocate to"}
        value={targetId}
        onChange={setTargetId}
        options={options}
      />
      {portfolioRequired && supportsShare ? (
        <Input
          id={`allocate-share-${record.id}`}
          label="Share"
          value={share}
          onChange={setShare}
        />
      ) : null}
      <Button
        variant="secondary"
        disabled={busy || !targetId || (portfolioRequired && supportsShare && !share)}
        onClick={() => void allocate()}
      >
        {optionalAttachment ? "Attach" : "Allocate"}
      </Button>
      <AssignmentStatus assignment={assignment} />
    </span>
  );
}
import { SourceLocationPanel } from "./SourceLocationPanel";
import "./document-import.css";

function statusTone(
  status: string,
): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "complete" || status === "committed") return "success";
  if (status === "failed") return "danger";
  if (status === "review" || status === "partial") return "info";
  if (status === "discarded") return "neutral";
  return "warning";
}

function sessionRecordCount(counts: ImportSessionCounts): number {
  const records = counts.records;
  if (typeof records === "number") return records;
  if (records) {
    return Object.values(records).reduce((total, value) => total + value, 0);
  }
  return Object.values(counts).reduce<number>(
    (total, value) => total + (typeof value === "number" ? value : 0),
    0,
  );
}

function saveBlob(blob: Blob, filename: string) {
  if (typeof URL.createObjectURL !== "function") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function filePicker(onFiles: (files: File[]) => void) {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = true;
  input.onchange = () => onFiles(Array.from(input.files ?? []));
  input.click();
}

/** Stack the two tables on tablet/phone; use a split panel on desktop. */
function useStackedImportLayout(): boolean {
  const [stacked, setStacked] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-width: 1023px)").matches,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const media = window.matchMedia("(max-width: 1023px)");
    const onChange = (event: MediaQueryListEvent) => setStacked(event.matches);
    setStacked(media.matches);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, []);
  return stacked;
}

/** Optional URL-backed session selection. */
export interface DocumentImportSectionProps {
  /** Session selected by the page (for example `?session=`). */
  selectedSessionId?: string | null;
  /** Called when a session is selected or cleared. */
  onSelectSession?: (sessionId: string | null) => void;
}

/** Document-import section hosted by the existing Data Load page. */
export function DocumentImportSection({
  selectedSessionId,
  onSelectSession,
}: DocumentImportSectionProps = {}) {
  const sessions = useImportSessionsQuery();
  const adapters = useImportAdaptersQuery();
  const createSession = useCreateImportSessionMutation();
  const uploadFiles = useUploadImportFilesMutation();
  const commit = useCommitImportMutation();
  const discard = useDiscardImportMutation();
  const decide = useDecideImportSubjectMutation();
  const approveAll = useApproveAllImportRecordsMutation();
  const downloadFile = useDownloadImportFileMutation();
  const setDestination = useSetImportDestinationMutation();
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);
  const [reviewTab, setReviewTab] = useState(1);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [adapterId, setAdapterId] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const stacked = useStackedImportLayout();
  const selectedId =
    selectedSessionId !== undefined ? selectedSessionId : localSelectedId;
  const selectSession = (sessionId: string | null) => {
    setLocalSelectedId(sessionId);
    onSelectSession?.(sessionId);
  };
  const preview = useImportPreviewQuery(selectedId);
  const sessionReviewable =
    preview.data?.session.status === "review" ||
    preview.data?.session.status === "partial";
  useEffect(() => {
    if (preview.data) {
      setDestinationId(
        preview.data.destination_portfolio_id ??
          preview.data.session.destination_portfolio_id ??
          "",
      );
    }
  }, [preview.data]);

  const adapterOptions = useMemo(
    () => [
      { value: "", label: "Auto-detect adapter" },
      ...(adapters.data?.items ?? []).map((adapter) => ({
        value: adapter.id,
        label: `${adapter.display_name} (${adapter.version})`,
      })),
    ],
    [adapters.data],
  );

  const startUpload = async (files: File[]) => {
    if (files.length === 0) return;
    setMessage(null);
    setErrorMessage(null);
    try {
      const session = await createSession.mutateAsync(adapterId || undefined);
      await uploadFiles.mutateAsync({ sessionId: session.id, files });
      selectSession(session.id);
      setMessage(`${files.length} file(s) uploaded and staged.`);
      void sessions.refetch();
    } catch {
      // Mutation state renders the single upload error below.
    }
  };

  const sessionColumns = useMemo<TableColumnDef<ImportSession>[]>(
    () => [
      {
        id: "review",
        header: "Action",
        cell: ({ row }) => (
          <Button variant="secondary" onClick={() => selectSession(row.original.id)}>
            Review
          </Button>
        ),
      },
      {
        id: "created",
        header: "Created",
        cell: ({ row }) =>
          new Date(row.original.created_at).toLocaleString([], {
            month: "numeric",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge tone={statusTone(row.original.status)}>
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "records",
        header: "Records",
        cell: ({ row }) => sessionRecordCount(row.original.counts),
      },
    ],
    [selectSession],
  );

  const fileColumns = useMemo<TableColumnDef<ImportFile>[]>(
    () => [
      {
        id: "filename",
        header: "Source file",
        cell: ({ row }) => row.original.display_filename,
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge tone={statusTone(row.original.status)}>
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "blocked_by",
        header: "Blocked by",
        cell: ({ row }) => {
          const file = row.original;
          if (!file.duplicate_of) return "—";
          const blockerSession = file.blocked_by_session_id;
          const uploadedAt = file.blocked_by_created_at
            ? new Date(file.blocked_by_created_at).toLocaleString()
            : null;
          return (
            <div className="document-import__blocked_by">
              <span>{file.blocked_by_display_filename ?? "Earlier upload"}</span>
              <span className="document-import__muted">
                {blockerSession
                  ? `Session ${blockerSession.slice(0, 8)}`
                  : "Unknown session"}
                {file.blocked_by_session_status
                  ? ` · ${file.blocked_by_session_status}`
                  : ""}
                {uploadedAt ? ` · ${uploadedAt}` : ""}
              </span>
              {blockerSession ? (
                <Button
                  variant="secondary"
                  onClick={() => selectSession(blockerSession)}
                >
                  Open
                </Button>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "size",
        header: "Size",
        cell: ({ row }) => `${Math.ceil(row.original.size_bytes / 1024)} KB`,
      },
      {
        id: "download",
        header: "",
        cell: ({ row }) => (
          <Button
            variant="secondary"
            disabled={!selectedId || downloadFile.isPending}
            onClick={() => {
              if (!selectedId) return;
              void downloadFile
                .mutateAsync({ sessionId: selectedId, fileId: row.original.id })
                .then((blob) => saveBlob(blob, row.original.display_filename))
                .catch((error: unknown) =>
                  setMessage(
                    error instanceof Error ? error.message : "Download failed.",
                  ),
                );
            }}
          >
            Download
          </Button>
        ),
      },
    ],
    [selectedId, downloadFile, selectSession],
  );

  const assignmentByRecord = useMemo(
    () =>
      new Map(
        (preview.data?.record_assignments ?? []).map((assignment) => [
          assignment.record_id,
          assignment,
        ]),
      ),
    [preview.data?.record_assignments],
  );

  const recordColumns = useMemo<TableColumnDef<ImportRecord>[]>(
    () => [
      {
        id: "type",
        header: "Type",
        cell: ({ row }) => row.original.record_type.replaceAll("_", " "),
      },
      {
        id: "key",
        header: "Natural key",
        cell: ({ row }) => (
          <code
            className="document-import__natural_key"
            title={row.original.natural_key}
          >
            {row.original.natural_key}
          </code>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge tone={statusTone(row.original.status)}>
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "allocation",
        header: "Allocation",
        cell: ({ row }) => (
          <AllocationControl
            record={row.original}
            assignment={assignmentByRecord.get(row.original.id)}
            sessionId={selectedId ?? ""}
            targets={preview.data?.portfolios ?? []}
            onMessage={(text) => {
              setErrorMessage(null);
              setMessage(text);
            }}
            onError={(text) => {
              setMessage(null);
              setErrorMessage(text);
            }}
          />
        ),
      },
      {
        id: "decision",
        header: "Decision",
        cell: ({ row }) => (
          <span className="document-import__decisions">
            {(
              [
                {
                  decision: "approve",
                  icon: "check_circle",
                  label: "Approve",
                  status: "approved",
                },
                {
                  decision: "exclude",
                  icon: "block",
                  label: "Exclude",
                  status: "excluded",
                },
                {
                  decision: "defer",
                  icon: "schedule",
                  label: "Defer",
                  status: "deferred",
                },
              ] as const
            ).map((action) => (
              <IconButton
                key={action.decision}
                icon={action.icon}
                label={action.label}
                variant={
                  row.original.status === action.status
                    ? action.decision === "exclude"
                      ? "danger"
                      : "primary"
                    : "ghost"
                }
                disabled={!selectedId || decide.isPending || !sessionReviewable}
                onClick={() => {
                  if (!selectedId) return;
                  void decide
                    .mutateAsync({
                      sessionId: selectedId,
                      subjectType: "record",
                      subjectId: row.original.id,
                      decision: action.decision,
                      reason: `owner ${action.decision}`,
                    })
                    .then(() => setMessage(`Decision recorded: ${action.decision}.`))
                    .catch((error: unknown) => {
                      setMessage(null);
                      setErrorMessage(
                        error instanceof Error
                          ? error.message
                          : "Decision failed.",
                      );
                    });
                }}
              />
            ))}
          </span>
        ),
      },
    ],
    [
      selectedId,
      decide,
      sessionReviewable,
      preview.data?.portfolios,
      assignmentByRecord,
    ],
  );

  const uploadError = uploadFiles.error ?? createSession.error;
  const busy = createSession.isPending || uploadFiles.isPending;
  const stagedRecordCount =
    preview.data?.records.filter((record) => record.status === "staged").length ??
    0;
  const blockingExceptions =
    preview.data?.exceptions.filter(
      (exception) =>
        exception.status === "open" && exception.severity === "blocking",
    ) ?? [];

  const historyPanel = (
      <div>
        <h3>Import history</h3>
        {sessions.isLoading ? (
          <Skeleton height="8rem" />
        ) : sessions.isError ? (
          <p role="alert" className="document-import__error">
            The import history could not be loaded.
          </p>
        ) : sessions.data?.items.length ? (
          <Table
            tableKey="document-import-history"
            columns={sessionColumns}
            data={sessions.data.items}
            enableSorting={false}
            enableFiltering={false}
            enablePagination={false}
            enableColumnCustomization={false}
          />
        ) : (
          <p>No import sessions yet.</p>
        )}
      </div>
  );

  const reviewPanel = (
      <div>
        <h3>Staged review</h3>
        {!selectedId ? (
          <p>Select an import to review its staged records.</p>
        ) : preview.isLoading ? (
          <Skeleton height="10rem" />
        ) : preview.isError ? (
          <p role="alert" className="document-import__error">
            The staged preview could not be loaded.
          </p>
        ) : preview.data ? (
          <>
            <div className="document-import__summary">
              <Badge tone={statusTone(preview.data.session.status)}>
                {preview.data.session.status}
              </Badge>
              <span>{preview.data.files.length} files</span>
              <span>{preview.data.records.length} records</span>
              <span>{preview.data.exceptions.length} exceptions</span>
            </div>
            {blockingExceptions.length ? (
              <Alert
                tone="warning"
                role="alert"
                title="Blocking exceptions"
              >
                <p>
                  {blockingExceptions.length} blocking exception(s) must be
                  resolved before this import can be committed.
                </p>
                <ul>
                  {blockingExceptions.map((exception) => (
                    <li key={exception.id}>{exception.message}</li>
                  ))}
                </ul>
              </Alert>
            ) : null}
            {preview.data.commit_blockers &&
            preview.data.commit_blockers.length > 0 ? (
              <Alert
                tone="warning"
                role="alert"
                title="Commit is blocked until destination assignments are complete"
              >
                <ul>
                  {preview.data.commit_blockers.map((blocker) => (
                    <li key={blocker}>{blocker}</li>
                  ))}
                </ul>
              </Alert>
            ) : null}
            {selectedId ? (
              <Select
                id="import-destination-portfolio"
                label="Destination portfolio"
                value={destinationId}
                onChange={(value) => {
                  setDestinationId(value);
                  void setDestination.mutateAsync({
                    sessionId: selectedId,
                    portfolioId: value || null,
                  });
                }}
                options={[
                  { value: "", label: "Choose a destination portfolio…" },
                  ...(preview.data.portfolios ?? []).map((target) => ({
                    value: target.portfolio_id,
                    label:
                      target.path && target.path.length > 0
                        ? target.path.map((segment) => segment.name).join(" / ")
                        : target.name,
                  })),
                ]}
              />
            ) : null}
            <p className="document-import__muted">
              Approving records does not commit the import. Use Commit import when
              review is done.
            </p>
              <div className="document-import__actions">
              <Button
                variant="primary"
                disabled={!preview.data.can_commit || commit.isPending}
                onClick={() => {
                  void commit
                    .mutateAsync(selectedId)
                    .then(() => {
                      setErrorMessage(null);
                      setMessage("Import committed.");
                      void sessions.refetch();
                    })
                    .catch((error: unknown) => {
                      setMessage(null);
                      setErrorMessage(
                        error instanceof Error
                          ? error.message
                          : "Commit failed.",
                      );
                    });
                }}
              >
                {commit.isPending ? "Committing…" : "Commit import"}
              </Button>
              <Button
                variant="danger"
                disabled={discard.isPending}
                onClick={() => {
                  void discard
                    .mutateAsync(selectedId)
                    .then(() => {
                      setErrorMessage(null);
                      setMessage("Import discarded.");
                      void sessions.refetch();
                    })
                    .catch((error: unknown) => {
                      setMessage(null);
                      setErrorMessage(
                        error instanceof Error
                          ? error.message
                          : "Discard failed.",
                      );
                    });
                }}
              >
                Discard
              </Button>
            </div>
            <TabPanel
              ariaLabel="Import review"
              variant="plain"
              tabs={[
                { id: "files", header: `Files (${preview.data.files.length})` },
                {
                  id: "records",
                  header: `Records (${preview.data.records.length})`,
                },
                {
                  id: "exceptions",
                  header: `Exceptions (${preview.data.exceptions.length})`,
                },
              ]}
              selected={reviewTab}
              onSelect={setReviewTab}
              content={
                reviewTab === 0 ? (
                  preview.data.files.length ? (
                    <Table
                      tableKey={`document-import-files-${selectedId}`}
                      columns={fileColumns}
                      data={preview.data.files}
                      enableSorting={false}
                      enableFiltering={false}
                      enablePagination={false}
                      enableColumnCustomization={false}
                    />
                  ) : (
                    <p>No files in this import.</p>
                  )
                ) : reviewTab === 1 ? (
                  <div className="document-import__records">
                    <div className="document-import__record_actions">
                      <span className="document-import__muted">
                        {stagedRecordCount} staged record
                        {stagedRecordCount === 1 ? "" : "s"}
                      </span>
                      <Button
                        variant="secondary"
                        disabled={
                          !selectedId ||
                          approveAll.isPending ||
                          stagedRecordCount === 0
                        }
                        onClick={() => {
                          if (!selectedId) return;
                          void approveAll
                            .mutateAsync(selectedId)
                            .then((result) =>
                              setMessage(
                                `Approved ${result.approved} record(s).`,
                              ),
                            )
                            .catch((error: unknown) =>
                              setMessage(
                                error instanceof Error
                                  ? error.message
                                  : "Approve all failed.",
                              ),
                            );
                        }}
                      >
                        {approveAll.isPending ? "Approving…" : "Approve all"}
                      </Button>
                    </div>
                    <Table
                      tableKey={`document-import-records-${selectedId}`}
                      columns={recordColumns}
                      data={preview.data.records}
                      enableSorting={false}
                      enableFiltering
                      enablePagination
                      enableColumnCustomization={false}
                      pageSize={10}
                    />
                  </div>
                ) : preview.data.exceptions.length ? (
                  <ul className="document-import__exceptions">
                    {preview.data.exceptions.map((exception) => (
                      <li key={exception.id}>
                        <Badge
                          tone={
                            exception.severity === "blocking"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {exception.severity}
                        </Badge>
                        <span>{exception.message}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No exceptions.</p>
                )
              }
            />
          </>
        ) : null}
      </div>
  );

  return (
    <section className="document-import" aria-label="Document import">
      <div className="document-import__header">
        <div>
          <h2>Document import</h2>
          <p>
            Upload statements, K-1s, W-2s, and other supported documents. Every
            upload is staged for review before commit.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => filePicker((files) => void startUpload(files))}
          disabled={busy}
        >
          {busy ? "Uploading…" : "Choose files"}
        </Button>
      </div>

      <div
        className={`document-import__dropzone${dragging ? " document-import__dropzone--active" : ""}`}
        role="button"
        tabIndex={0}
        aria-busy={busy}
        aria-describedby="document-import-limits"
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ")
            filePicker((files) => void startUpload(files));
        }}
        onClick={() => filePicker((files) => void startUpload(files))}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void startUpload(Array.from(event.dataTransfer.files));
        }}
      >
        Drag files here, or choose files. Maximum size and MIME type are
        enforced by the server.
      </div>
      {busy ? <Loading compact label="Uploading and staging files…" /> : null}
      <p id="document-import-limits" className="document-import__muted">
        Supported formats and the current size limit are enforced by the
        server when the upload starts.
      </p>

      {message ? <p role="status">{message}</p> : null}
      {errorMessage ? (
        <Alert tone="error" role="alert">
          {errorMessage}
        </Alert>
      ) : null}
      {uploadError ? (
        <p role="alert" className="document-import__error">
          {uploadError instanceof Error ? uploadError.message : "Upload failed."}
        </p>
      ) : null}
      {decide.isError ? (
        <p role="alert" className="document-import__error">
          {decide.error instanceof Error
            ? decide.error.message
            : "Decision failed."}
        </p>
      ) : null}

      <div className="document-import__meta">
        <span>{adapters.data?.items.length ?? 0} adapter(s) registered</span>
      </div>

      <div className="document-import__adapter_row">
        <Select
          id="import-adapter"
          label="Adapter"
          value={adapterId}
          onChange={setAdapterId}
          options={adapterOptions}
        />
        <Button
          type="button"
          onClick={() => setAdvancedOpen((value) => !value)}
          aria-expanded={advancedOpen}
        >
          {advancedOpen ? "Hide advanced source settings" : "Advanced source settings"}
        </Button>
      </div>
      {advancedOpen ? <SourceLocationPanel /> : null}

      {stacked ? (
        <div className="document-import__stack">
          {historyPanel}
          {reviewPanel}
        </div>
      ) : (
        <SplitPanel
          vertical
          initialRatio={50}
          firstChild={historyPanel}
          secondChild={reviewPanel}
        />
      )}
    </section>
  );
}
