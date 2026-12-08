import { useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Select } from "lx_client/js/components/Select";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
import TabPanel from "lx_client/js/components/TabPanel";
import type { TableColumnDef } from "lx_client/js/components/Table";
import {
  useCommitImportMutation,
  useCreateImportSessionMutation,
  useDecideImportSubjectMutation,
  useDiscardImportMutation,
  useDownloadImportFileMutation,
  useImportAdaptersQuery,
  useImportPreviewQuery,
  useImportSessionsQuery,
  useUploadImportFilesMutation,
} from "../../../query/importQueries";
import type {
  ImportFile,
  ImportRecord,
  ImportSession,
} from "../../../types/imports";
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
  const downloadFile = useDownloadImportFileMutation();
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);
  const [reviewTab, setReviewTab] = useState(1);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [adapterId, setAdapterId] = useState("");
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const selectedId =
    selectedSessionId !== undefined ? selectedSessionId : localSelectedId;
  const selectSession = (sessionId: string | null) => {
    setLocalSelectedId(sessionId);
    onSelectSession?.(sessionId);
  };
  const preview = useImportPreviewQuery(selectedId);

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
    try {
      const session = await createSession.mutateAsync(adapterId || undefined);
      await uploadFiles.mutateAsync({ sessionId: session.id, files });
      selectSession(session.id);
      setMessage(`${files.length} file(s) uploaded and staged.`);
      void sessions.refetch();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    }
  };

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
    [selectedId, downloadFile],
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
        cell: ({ row }) => <code>{row.original.natural_key}</code>,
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
        id: "decision",
        header: "Decision",
        cell: ({ row }) => (
          <span className="document-import__decisions">
            {(["approve", "exclude", "defer"] as const).map((decision) => (
              <Button
                key={decision}
                variant="secondary"
                disabled={!selectedId || decide.isPending}
                onClick={() => {
                  if (!selectedId) return;
                  void decide
                    .mutateAsync({
                      sessionId: selectedId,
                      subjectType: "record",
                      subjectId: row.original.id,
                      decision,
                      reason: `owner ${decision}`,
                    })
                    .then(() => setMessage(`Decision recorded: ${decision}.`))
                    .catch((error: unknown) =>
                      setMessage(
                        error instanceof Error
                          ? error.message
                          : "Decision failed.",
                      ),
                    );
                }}
              >
                {decision}
              </Button>
            ))}
          </span>
        ),
      },
    ],
    [selectedId, decide],
  );

  const busy = createSession.isPending || uploadFiles.isPending;
  const blockingExceptions =
    preview.data?.exceptions.filter(
      (exception) => exception.severity === "blocking",
    ) ?? [];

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
      <p id="document-import-limits" className="document-import__muted">
        Supported formats and the current size limit are enforced by the
        server when the upload starts.
      </p>

      {message ? <p role="status">{message}</p> : null}
      {uploadFiles.isError ? (
        <p role="alert" className="document-import__error">
          {uploadFiles.error instanceof Error
            ? uploadFiles.error.message
            : "Upload failed."}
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

      <div className="document-import__grid">
        <div>
          <h3>Import history</h3>
          {sessions.isLoading ? (
            <Skeleton height="8rem" />
          ) : sessions.isError ? (
            <p role="alert" className="document-import__error">
              The import history could not be loaded.
            </p>
          ) : sessions.data?.items.length ? (
            <ul className="document-import__sessions" aria-label="Import sessions">
              {sessions.data.items.map((session) => (
                <li key={session.id} className="document-import__session">
                  <div className="document-import__session_header">
                    <Badge tone={statusTone(session.status)}>
                      {session.status}
                    </Badge>
                    <span>{new Date(session.created_at).toLocaleString()}</span>
                  </div>
                  <div className="document-import__session_meta">
                    <span>
                      {session.adapter_id ?? session.kind.replaceAll("_", " ")}
                    </span>
                    <span>{session.counts.files ?? "—"} files</span>
                    <span>
                      {session.counts.records ??
                        Object.values(session.counts).reduce(
                          (total, value) => total + Number(value),
                          0,
                        )}{" "}
                      records
                    </span>
                    <span>{session.counts.exceptions ?? "—"} exceptions</span>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => selectSession(session.id)}
                  >
                    Review
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No import sessions yet.</p>
          )}
        </div>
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
                <div role="alert" className="document-import__blocking">
                  <p>
                    {blockingExceptions.length} blocking exception(s) must be
                    resolved before this import can be committed.
                  </p>
                  <ul>
                    {blockingExceptions.map((exception) => (
                      <li key={exception.id}>{exception.message}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="document-import__actions">
                <Button
                  variant="primary"
                  disabled={!preview.data.can_commit || commit.isPending}
                  onClick={() => {
                    void commit
                      .mutateAsync(selectedId)
                      .then(() => {
                        setMessage("Import committed.");
                        void sessions.refetch();
                      })
                      .catch((error: unknown) => {
                        setMessage(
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
                        setMessage("Import discarded.");
                        void sessions.refetch();
                      })
                      .catch((error: unknown) => {
                        setMessage(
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
      </div>
    </section>
  );
}
