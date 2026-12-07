import { useMemo, useState } from "react";
import { Badge } from "lx_client/js/components/Badge";
import { Button } from "lx_client/js/components/Button";
import { Select } from "lx_client/js/components/Select";
import { Skeleton } from "lx_client/js/components/Skeleton";
import { Table } from "lx_client/js/components/Table";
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

/** Document-import section hosted by the existing Data Load page. */
export function DocumentImportSection() {
  const sessions = useImportSessionsQuery();
  const adapters = useImportAdaptersQuery();
  const createSession = useCreateImportSessionMutation();
  const uploadFiles = useUploadImportFilesMutation();
  const commit = useCommitImportMutation();
  const discard = useDiscardImportMutation();
  const decide = useDecideImportSubjectMutation();
  const downloadFile = useDownloadImportFileMutation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adapterId, setAdapterId] = useState("");
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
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
      setSelectedId(session.id);
      setMessage(`${files.length} file(s) uploaded and staged.`);
      void sessions.refetch();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    }
  };

  const sessionColumns = useMemo<TableColumnDef<ImportSession>[]>(
    () => [
      {
        id: "created",
        header: "Created",
        cell: ({ row }) => new Date(row.original.created_at).toLocaleString(),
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
        id: "kind",
        header: "Kind",
        cell: ({ row }) => row.original.kind.replaceAll("_", " "),
      },
      {
        id: "counts",
        header: "Records",
        cell: ({ row }) =>
          Object.values(row.original.counts).reduce(
            (total, value) => total + Number(value),
            0,
          ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <Button
            variant="secondary"
            onClick={() => setSelectedId(row.original.id)}
          >
            Review
          </Button>
        ),
      },
    ],
    [],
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
        id: "payload",
        header: "Preview",
        cell: ({ row }) => (
          <span className="document-import__payload">
            {JSON.stringify(row.original.payload).slice(0, 140)}
          </span>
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
        <span>{adapters.data?.items.length ?? 0} adapters registered</span>
        <span>Runtime imports never generate migrations</span>
      </div>

      <Select
        id="import-adapter"
        label="Adapter"
        value={adapterId}
        onChange={setAdapterId}
        options={adapterOptions}
      />

      <SourceLocationPanel />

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
            <Table
              tableKey="document-import-sessions"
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
              {preview.data.files.length ? (
                <Table
                  tableKey={`document-import-files-${selectedId}`}
                  columns={fileColumns}
                  data={preview.data.files}
                  enableSorting={false}
                  enableFiltering={false}
                  enablePagination={false}
                  enableColumnCustomization={false}
                />
              ) : null}
              {preview.data.exceptions.length ? (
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
              )}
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
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
