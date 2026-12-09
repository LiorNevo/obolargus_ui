import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Alert } from "lx_client/js/components/Alert";
import { Button } from "lx_client/js/components/Button";
import Loading from "lx_client/js/components/Loading";
import { Modal } from "lx_client/js/components/Modal";
import { Select } from "lx_client/js/components/Select";
import { Table, type TableColumnDef } from "lx_client/js/components/Table";
import {
  useBxWealthDocumentContentQuery,
  useBxWealthSheetPreviewQuery,
} from "../../query/bxWealthQueries";
import { formatCount } from "./format";

/** A document requested for the in-app viewer. */
export interface ViewerDocument {
  documentId: string;
  title: string;
  page?: number;
}

interface DocumentViewerApi {
  openDocument: (document: ViewerDocument) => void;
}

const DocumentViewerContext = createContext<DocumentViewerApi>({
  openDocument: () => undefined,
});

/** Opens the shared in-app document viewer. */
export function useDocumentViewer(): DocumentViewerApi {
  return useContext(DocumentViewerContext);
}

const SPREADSHEET_TYPES = [
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

/** Spreadsheet-style column label for a zero-based index (A, B, ... AA). */
function columnLabel(index: number): string {
  let label = "";
  let value = index + 1;
  while (value > 0) {
    label = String.fromCharCode(65 + ((value - 1) % 26)) + label;
    value = Math.floor((value - 1) / 26);
  }
  return label;
}

function sheetColumns(
  rows: string[][],
  width: number,
  offset: number,
): TableColumnDef<string[]>[] {
  const columns = Math.max(width, ...rows.map((row) => row.length));
  return [
    {
      id: "row-number",
      header: "#",
      accessorFn: (_row: string[], index: number) => offset + index + 1,
      cell: ({ getValue }) => (
        <span className="bxw_sheet_cell bxw_sheet_row_number">
          {String(getValue() ?? "")}
        </span>
      ),
    },
    ...Array.from({ length: columns }, (_, column) => ({
      id: `c${column}`,
      header: columnLabel(column),
      accessorFn: (row: string[]) => row[column] ?? "",
      cell: ({ getValue }: { getValue: () => unknown }) => {
        const value = String(getValue() ?? "");
        return (
          <span className="bxw_sheet_cell" title={value || undefined}>
            {value}
          </span>
        );
      },
    })),
  ];
}

/**
 * In-app document viewer. Reads the protected content with the bearer token
 * through the shared query cache and renders it natively per content type.
 */
export function DocumentViewer({
  document,
  open,
  onClose,
}: {
  document: ViewerDocument | null;
  open: boolean;
  onClose: () => void;
}) {
  const documentId = document?.documentId ?? null;
  const content = useBxWealthDocumentContentQuery(documentId);
  const mimeType = content.data?.blob.type ?? "";
  const isSpreadsheet = SPREADSHEET_TYPES.includes(mimeType);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [rowOffset, setRowOffset] = useState(0);
  const [names, setNames] = useState<{
    documentId: string;
    values: string[];
  } | null>(null);

  useEffect(() => {
    setSheetIndex(0);
    setRowOffset(0);
  }, [documentId]);

  const sheet = useBxWealthSheetPreviewQuery(
    documentId,
    sheetIndex,
    rowOffset,
    isSpreadsheet,
  );
  const page = sheet.data;
  const sheetTableColumns = useMemo(
    () =>
      page
        ? sheetColumns(
            page.rows,
            Math.min(page.total_columns, page.column_limit),
            page.offset,
          )
        : [],
    [page],
  );

  useEffect(() => {
    if (page && documentId) {
      setNames({ documentId, values: page.sheets });
    }
  }, [page, documentId]);

  const sheetNames =
    names && names.documentId === documentId ? names.values : [];

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!open || !content.data) {
      setObjectUrl(null);
      return undefined;
    }
    const next = URL.createObjectURL(content.data.blob);
    setObjectUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [open, content.data]);
  const citedPage =
    document?.page && document.page > 0 ? document.page : null;
  const url = objectUrl && citedPage ? `${objectUrl}#page=${citedPage}` : objectUrl;
  // `view=Fit` fits the whole page in Chromium; `zoom=page-fit` covers pdf.js.
  const pdfUrl = objectUrl
    ? `${objectUrl}#${citedPage ? `page=${citedPage}&` : ""}view=Fit&zoom=page-fit`
    : null;
  const text = content.data?.text ?? null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={document?.title ?? "Document"}
      className={`bxw_document_modal${isSpreadsheet ? " bxw_document_modal_sheet" : ""}`}
      footer={
        <>
          {url ? (
            <a
              className="bxw_text_link"
              href={url}
              download={document?.title ?? "document.pdf"}
            >
              Download
            </a>
          ) : null}
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {content.isPending ? (
        <div className="bxw_document_viewer_state">
          <Loading compact label="Loading document…" />
        </div>
      ) : content.error ? (
        <div className="bxw_document_viewer_state">
          <Alert
            tone="error"
            title="Document unavailable"
            action={
              <Button
                variant="secondary"
                onClick={() => void content.refetch()}
              >
                Retry
              </Button>
            }
          >
            {content.error instanceof Error
              ? content.error.message
              : "The document could not be opened."}
          </Alert>
        </div>
      ) : url ? (
        mimeType.startsWith("image/") ? (
          <img
            className="bxw_document_viewer_image"
            src={url}
            alt={document?.title ?? "Document"}
          />
        ) : mimeType.includes("pdf") ? (
          <object
            className="bxw_document_viewer"
            data={pdfUrl ?? url}
            type="application/pdf"
            aria-label={document?.title ?? "Document"}
          >
            <div className="bxw_document_viewer_state">
              <Alert tone="warning" title="Inline preview unavailable">
                This browser cannot display the document inside the workspace.{" "}
                <a
                  className="bxw_text_link"
                  href={url}
                  download={document?.title ?? "document.pdf"}
                >
                  Download the document
                </a>
                .
              </Alert>
            </div>
          </object>
        ) : text !== null ? (
          <pre className="bxw_document_viewer_text">{text}</pre>
        ) : isSpreadsheet && sheet.error ? (
          <div className="bxw_document_viewer_state">
            <Alert
              tone="error"
              title="Sheet unavailable"
              action={
                <Button
                  variant="secondary"
                  onClick={() => void sheet.refetch()}
                >
                  Retry
                </Button>
              }
            >
              {sheet.error instanceof Error
                ? sheet.error.message
                : "The sheet could not be loaded."}
            </Alert>
          </div>
        ) : isSpreadsheet && sheetNames.length > 0 ? (
          <div className="bxw_document_sheets">
            <div className="bxw_document_sheet_toolbar">
              <Select
                id="bxw-sheet-select"
                label="Sheet"
                value={String(sheetIndex)}
                onChange={(value) => {
                  setSheetIndex(Number(value));
                  setRowOffset(0);
                }}
                options={sheetNames.map((name, index) => ({
                  value: String(index),
                  label: name,
                }))}
              />
            </div>
            {page ? (
              <section className="bxw_document_sheet">
                <h3 className="bxw_document_sheet_title">{page.name}</h3>
                {page.total_columns > page.column_limit ? (
                  <Alert
                    tone="warning"
                    title="Columns truncated"
                    className="bxw_document_sheet_notice"
                  >
                    Showing {formatCount(page.column_limit)} of{" "}
                    {formatCount(page.total_columns)} columns. Download the
                    document for the full sheet.
                  </Alert>
                ) : null}
                <Table
                  tableKey={`bxw-sheet-${documentId ?? "document"}`}
                  columns={sheetTableColumns}
                  data={page.rows}
                  enableSorting={false}
                  enableFiltering={false}
                  enablePagination={false}
                  enableColumnCustomization={false}
                />
                <div className="bxw_document_sheet_pager">
                  <Button
                    variant="secondary"
                    disabled={page.offset === 0}
                    onClick={() =>
                      setRowOffset(Math.max(0, page.offset - page.limit))
                    }
                  >
                    Previous rows
                  </Button>
                  <span>
                    Rows{" "}
                    {formatCount(
                      page.total_rows === 0 ? 0 : page.offset + 1,
                    )}
                    –{formatCount(page.offset + page.rows.length)} of{" "}
                    {formatCount(page.total_rows)}
                  </span>
                  <Button
                    variant="secondary"
                    disabled={
                      page.offset + page.rows.length >= page.total_rows
                    }
                    onClick={() => setRowOffset(page.offset + page.limit)}
                  >
                    Next rows
                  </Button>
                </div>
              </section>
            ) : (
              <div className="bxw_document_viewer_state">
                <Loading compact label="Loading sheet…" />
              </div>
            )}
          </div>
        ) : isSpreadsheet ? (
          <div className="bxw_document_viewer_state">
            <Loading compact label="Loading sheet…" />
          </div>
        ) : (
          <div className="bxw_document_viewer_state">
            <Alert
              tone="info"
              title="Inline preview unavailable for this file type"
            >
              This file cannot be displayed inside the workspace.{" "}
              <a
                className="bxw_text_link"
                href={url}
                download={document?.title ?? "document"}
              >
                Download the file
              </a>{" "}
              to open it in a compatible application.
            </Alert>
          </div>
        )
      ) : null}
    </Modal>
  );
}

/** Provides one shared in-app document viewer for the BX Wealth workspace. */
export function DocumentViewerProvider({ children }: { children: ReactNode }) {
  const [document, setDocument] = useState<ViewerDocument | null>(null);
  const api = useMemo<DocumentViewerApi>(
    () => ({ openDocument: setDocument }),
    [],
  );
  return (
    <DocumentViewerContext.Provider value={api}>
      {children}
      <DocumentViewer
        document={document}
        open={Boolean(document)}
        onClose={() => setDocument(null)}
      />
    </DocumentViewerContext.Provider>
  );
}
