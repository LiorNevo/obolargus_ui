import { fireEvent, screen, waitFor } from "@testing-library/react";
import * as api from "../../../api/bxWealth";
import { renderWithQueryClient } from "../../../query/testUtils";
import type { BxWealthSheetPreview } from "../../../types/bxWealth";
import {
  DocumentViewer,
  DocumentViewerProvider,
  useDocumentViewer,
} from "../DocumentViewer";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

function preview(
  overrides: Partial<BxWealthSheetPreview> = {},
): BxWealthSheetPreview {
  return {
    sheets: ["Distributions"],
    sheet_index: 0,
    name: "Distributions",
    rows: [
      ["Fund", "Amount"],
      ["BREP X", "640000"],
    ],
    total_rows: 2,
    total_columns: 2,
    column_limit: 50,
    offset: 0,
    limit: 200,
    ...overrides,
  };
}

function Trigger() {
  const { openDocument } = useDocumentViewer();
  return (
    <button
      onClick={() =>
        openDocument({
          documentId: "doc-1",
          title: "Investor statement",
          page: 2,
        })
      }
    >
      Open document
    </button>
  );
}

function renderViewer() {
  return renderWithQueryClient(
    <DocumentViewerProvider>
      <Trigger />
    </DocumentViewerProvider>,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthDocumentContent.mockResolvedValue(
    new Blob(["pdf"], { type: "application/pdf" }),
  );
  mocked.fetchBxWealthDocumentPreview.mockResolvedValue(preview());
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: jest.fn(() => "blob:document-1"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: jest.fn(),
  });
});

describe("DocumentViewer", () => {
  it("revokes the blob URL when the viewer closes", async () => {
    const view = renderWithQueryClient(
      <DocumentViewer
        document={{ documentId: "doc-1", title: "Investor statement", page: 2 }}
        open
        onClose={() => undefined}
      />,
    );
    await waitFor(() => {
      expect(
        document.querySelector("object.bxw_document_viewer"),
      ).not.toBeNull();
    });
    view.rerender(
      <DocumentViewer
        document={null}
        open={false}
        onClose={() => undefined}
      />,
    );
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:document-1");
  });

  it("explains unsupported Word files and offers a download", async () => {
    mocked.fetchBxWealthDocumentContent.mockResolvedValue(
      new Blob(["doc"], { type: "application/msword" }),
    );
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    expect(
      await screen.findByText("Inline preview unavailable for this file type"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Download the file" }),
    ).toBeInTheDocument();
  });

  it("renders the first sheet and its row window", async () => {
    mocked.fetchBxWealthDocumentContent.mockResolvedValue(
      new Blob(["xlsx"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    expect(
      await screen.findByRole("heading", { name: "Distributions" }),
    ).toBeInTheDocument();
    expect(screen.getByText("BREP X")).toBeInTheDocument();
    expect(screen.getByText("640000")).toBeInTheDocument();
    expect(screen.getByText("Rows 1–2 of 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Sheet")).toHaveValue("0");
    expect(mocked.fetchBxWealthDocumentPreview).toHaveBeenCalledWith(
      "doc-1",
      { sheet: 0, offset: 0, limit: 200 },
      expect.anything(),
    );
  });

  it("pages rows through the preview endpoint", async () => {
    mocked.fetchBxWealthDocumentContent.mockResolvedValue(
      new Blob(["xlsx"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    mocked.fetchBxWealthDocumentPreview
      .mockResolvedValueOnce(
        preview({
          rows: Array.from({ length: 200 }, (_, index) => [`row-${index}`]),
          total_rows: 400,
          total_columns: 1,
        }),
      )
      .mockResolvedValueOnce(
        preview({
          rows: [["row-200"]],
          total_rows: 400,
          total_columns: 1,
          offset: 200,
        }),
      );
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    await screen.findByText("row-0");
    expect(await screen.findByText("row-199")).toBeInTheDocument();
    expect(screen.getByText("Rows 1–200 of 400")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next rows" }));
    expect(await screen.findByText("row-200")).toBeInTheDocument();
    expect(screen.getByText("Rows 201–201 of 400")).toBeInTheDocument();
    expect(mocked.fetchBxWealthDocumentPreview).toHaveBeenLastCalledWith(
      "doc-1",
      { sheet: 0, offset: 200, limit: 200 },
      expect.anything(),
    );
  });

  it("switches sheets through the sheet selector", async () => {
    mocked.fetchBxWealthDocumentContent.mockResolvedValue(
      new Blob(["xlsx"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    mocked.fetchBxWealthDocumentPreview
      .mockResolvedValueOnce(preview({ sheets: ["Distributions", "Detail"] }))
      .mockResolvedValueOnce(
        preview({
          sheets: ["Distributions", "Detail"],
          sheet_index: 1,
          name: "Detail",
          rows: [["Account", "Amount"], ["[account]", "640000"]],
        }),
      );
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    await screen.findByRole("heading", { name: "Distributions" });
    fireEvent.change(screen.getByLabelText("Sheet"), {
      target: { value: "1" },
    });
    expect(
      await screen.findByRole("heading", { name: "Detail" }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthDocumentPreview).toHaveBeenLastCalledWith(
      "doc-1",
      { sheet: 1, offset: 0, limit: 200 },
      expect.anything(),
    );
  });

  it("names the columns omitted from a wide sheet", async () => {
    mocked.fetchBxWealthDocumentContent.mockResolvedValue(
      new Blob(["xlsx"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    mocked.fetchBxWealthDocumentPreview.mockResolvedValue(
      preview({
        rows: [["Fund", "Amount"]],
        total_rows: 1,
        total_columns: 180,
        column_limit: 100,
      }),
    );
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    expect(await screen.findByText("Columns truncated")).toBeInTheDocument();
    expect(
      screen.getByText(/Showing 100 of 180 columns/),
    ).toBeInTheDocument();
  });

  it("keeps the download when a sheet preview fails", async () => {
    mocked.fetchBxWealthDocumentContent.mockResolvedValue(
      new Blob(["xls"], { type: "application/vnd.ms-excel" }),
    );
    mocked.fetchBxWealthDocumentPreview.mockRejectedValue(
      new Error("preview failed"),
    );
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    expect(await screen.findByText("Sheet unavailable")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download" })).toBeInTheDocument();
  });

  it("fits the page when no page is cited", async () => {
    renderWithQueryClient(
      <DocumentViewer
        document={{ documentId: "doc-1", title: "Investor statement" }}
        open
        onClose={() => undefined}
      />,
    );
    await waitFor(() => {
      expect(
        document.querySelector("object.bxw_document_viewer"),
      ).not.toBeNull();
    });
    const viewer = document.querySelector("object.bxw_document_viewer");
    expect(viewer?.getAttribute("data")).toBe(
      "blob:document-1#view=Fit&zoom=page-fit",
    );
  });

  it("fetches the protected document and shows it at the cited page", async () => {
    renderViewer();
    fireEvent.click(screen.getByRole("button", { name: "Open document" }));
    await waitFor(() => {
      expect(
        document.querySelector("object.bxw_document_viewer"),
      ).not.toBeNull();
    });
    const viewer = document.querySelector("object.bxw_document_viewer");
    expect(viewer?.getAttribute("data")).toBe(
      "blob:document-1#page=2&view=Fit&zoom=page-fit",
    );
    expect(mocked.fetchBxWealthDocumentContent).toHaveBeenCalledWith(
      "doc-1",
      expect.anything(),
    );
  });
});
