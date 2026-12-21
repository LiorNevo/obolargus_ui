import { fireEvent, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { DocumentImportSection } from "../data-load/imports/DocumentImportSection";
import { renderWithQueryClient } from "../../query/testUtils";
import * as api from "../../api/imports";
import {
  adapterFixture,
  previewFixture,
  sessionFixture,
} from "../data-load/imports/__fixtures__/imports";

jest.mock("../../api/imports");

const mocked = api as jest.Mocked<typeof api>;

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchImportAdapters.mockResolvedValue({
    items: [adapterFixture],
    total: 1,
    limit: 50,
    offset: 0,
  });
  mocked.fetchImportSessions.mockResolvedValue({
    items: [sessionFixture],
    total: 1,
    limit: 50,
    offset: 0,
  });
  mocked.fetchImportPreview.mockResolvedValue(previewFixture);
  mocked.createImportSession.mockResolvedValue(sessionFixture);
  mocked.uploadImportFiles.mockResolvedValue({
    session: sessionFixture,
    files: [],
  });
  mocked.discardImport.mockResolvedValue({ status: "discarded" });
  mocked.approveAllImportRecords.mockResolvedValue({
    status: "recorded",
    approved: 1,
  });
  mocked.saveImportMapping.mockResolvedValue({ status: "recorded" });
  mocked.updateImportSource.mockResolvedValue({
    watched_folder: "/tmp/imports",
  });
  mocked.scanWatchedFolder.mockResolvedValue({ sessions: [] });
  mocked.downloadImportFile.mockResolvedValue(new Blob(["source"]));
  mocked.commitImport.mockResolvedValue({
    session_id: "session-1",
    commit_id: "commit-1",
    status: "committed",
    counts: { records: { transaction: 1 }, created: 1, updated: 0, skipped: 0 },
    totals: {},
    committed_at: "2026-12-06T00:00:00Z",
  });
});

describe("DocumentImportSection", () => {
  it("shows import history and staged preview", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    expect(await screen.findByText("Document import")).toBeInTheDocument();
    expect(await screen.findByText("review")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(await screen.findByText("transaction")).toBeInTheDocument();
    expect(screen.getByText("Commit import")).toBeInTheDocument();
  });

  it("renders committed session counts without crashing", async () => {
    mocked.fetchImportSessions.mockResolvedValue({
      items: [
        {
          ...sessionFixture,
          status: "complete",
          phase: "committed",
          counts: {
            records: { position: 414 },
            created: 0,
            updated: 0,
            skipped: 0,
          },
        },
      ],
      total: 1,
      limit: 50,
      offset: 0,
    });
    renderWithQueryClient(<DocumentImportSection />);
    expect(await screen.findByText("414")).toBeInTheDocument();
  });

  it("opens the file picker and shows the empty history state", async () => {
    mocked.fetchImportSessions.mockResolvedValue({
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
    });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("Document import");
    fireEvent.click(screen.getByRole("button", { name: "Choose files" }));
    expect(
      await screen.findByText("No import sessions yet."),
    ).toBeInTheDocument();
  });

  it("shows a history load error", async () => {
    mocked.fetchImportSessions.mockRejectedValue(new Error("offline"));
    renderWithQueryClient(<DocumentImportSection />);
    expect(
      await screen.findByText("The import history could not be loaded."),
    ).toBeInTheDocument();
  });

  it("uploads dropped files and reports failures", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("Document import");
    const dropzone = screen.getByText(/Drag files here/);
    const file = new File(["Date,Action\n2026-01-02,Buy"], "schwab.csv", {
      type: "text/csv",
    });
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });
    await waitFor(() =>
      expect(mocked.uploadImportFiles).toHaveBeenCalledWith("session-1", [
        file,
      ]),
    );

    mocked.createImportSession.mockRejectedValueOnce(
      new Error("upload rejected"),
    );
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });
    expect(await screen.findByText("upload rejected")).toBeInTheDocument();
  });

  it("discards a selected session", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("Discard");
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    await waitFor(() =>
      expect(mocked.discardImport).toHaveBeenCalledWith("session-1"),
    );
  });

  it("commits the selected session", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("Commit import");
    fireEvent.click(screen.getByRole("button", { name: "Commit import" }));
    await waitFor(() =>
      expect(mocked.commitImport).toHaveBeenCalledWith("session-1"),
    );
  });

  it("passes the selected adapter to a new session", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("Document import");
    await screen.findByRole("option", { name: "Charles Schwab (1.0.0)" });
    fireEvent.change(screen.getByLabelText("Adapter"), {
      target: { value: "schwab" },
    });
    const dropzone = screen.getByText(/Drag files here/);
    const file = new File(["Date,Action\n2026-01-02,Buy"], "statement.csv", {
      type: "text/csv",
    });
    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });
    await waitFor(() =>
      expect(mocked.createImportSession).toHaveBeenCalledWith(
        "upload",
        "schwab",
      ),
    );
  });

  it("reports a failed commit instead of swallowing it", async () => {
    mocked.commitImport.mockRejectedValueOnce(
      new Error("2 blocking exceptions remain"),
    );
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("Commit import");
    fireEvent.click(screen.getByRole("button", { name: "Commit import" }));
    expect(
      await screen.findByText("2 blocking exceptions remain"),
    ).toBeInTheDocument();
  });

  it("saves the watched source and starts a scan", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("Document import");
    fireEvent.click(
      screen.getByRole("button", { name: "Advanced source settings" }),
    );
    fireEvent.change(screen.getByLabelText("Watched folder"), {
      target: { value: "/tmp/imports" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save source" }));
    await waitFor(() =>
      expect(mocked.updateImportSource).toHaveBeenCalledWith("/tmp/imports"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Scan now" }));
    await waitFor(() => expect(mocked.scanWatchedFolder).toHaveBeenCalled());
  });

  it("records per-record decisions", async () => {
    mocked.decideImportSubject.mockResolvedValue({ status: "recorded" });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await screen.findByText("transaction");
    fireEvent.click(screen.getByRole("button", { name: "Exclude" }));
    await waitFor(() =>
      expect(mocked.decideImportSubject).toHaveBeenCalledWith(
        "session-1",
        "record",
        "record-1",
        "exclude",
        "owner exclude",
      ),
    );
  });

  it("allocates a staged position with a share", async () => {
    mocked.fetchImportPreview.mockResolvedValueOnce({
      ...previewFixture,
      records: [
        {
          ...previewFixture.records[0],
          record_type: "position",
          natural_key: "investment_breakdown:2025-03-31:bxg:7 brew",
        },
      ],
      portfolios: [
        {
          portfolio_id: "pe-1",
          name: "Private Equity",
          kind: "sub_portfolio",
          parent_portfolio_id: "nadav",
        },
      ],
    });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    fireEvent.change(await screen.findByLabelText("Allocate to"), {
      target: { value: "pe-1" },
    });
    fireEvent.change(screen.getByLabelText("Share"), {
      target: { value: "0.7" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Allocate" }));
    await waitFor(() =>
      expect(mocked.saveImportMapping).toHaveBeenCalledWith("session-1", {
        source_type: "position",
        source_key: "investment_breakdown:2025-03-31:bxg:7 brew",
        target_entity_type: "portfolio",
        target_entity_id: "pe-1",
        share: "0.7",
      }),
    );
    expect(
      await screen.findByText("Allocation recorded for this position."),
    ).toBeInTheDocument();

    mocked.saveImportMapping.mockRejectedValueOnce(
      new Error("share must be between 0 and 1"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Allocate" }));
    expect(
      await screen.findByText("share must be between 0 and 1"),
    ).toBeInTheDocument();

    mocked.saveImportMapping.mockRejectedValueOnce("unexpected rejection");
    fireEvent.click(screen.getByRole("button", { name: "Allocate" }));
    expect(
      await screen.findByText("Allocation failed."),
    ).toBeInTheDocument();
  });

  it("approves every staged record at once", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Approve all" }),
    );
    await waitFor(() =>
      expect(mocked.approveAllImportRecords).toHaveBeenCalledWith("session-1"),
    );
    expect(await screen.findByText("Approved 1 record(s).")).toBeInTheDocument();
  });

  it("downloads a source file", async () => {
    const createObjectURL = jest.fn(() => "blob:file");
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: jest.fn(),
      configurable: true,
    });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    const filesTab = await screen.findByRole("tab", { name: /Files/ });
    fireEvent.click(filesTab);
    await screen.findByText("schwab.csv");
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() =>
      expect(mocked.downloadImportFile).toHaveBeenCalledWith(
        "session-1",
        "file-1",
      ),
    );
    expect(createObjectURL).toHaveBeenCalled();
  });

  it("shows which upload blocked a duplicate file", async () => {
    const blockerSession = "11111111-2222-3333-4444-555555555555";
    mocked.fetchImportPreview.mockResolvedValueOnce({
      ...previewFixture,
      files: [
        {
          ...previewFixture.files[0],
          status: "duplicate",
          duplicate_of: "file-0",
          blocked_by_display_filename: "earlier-schwab.csv",
          blocked_by_session_id: blockerSession,
          blocked_by_session_status: "complete",
          blocked_by_created_at: "2026-11-01T00:00:00Z",
        },
      ],
      records: [],
      record_counts: {},
      can_commit: false,
    });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    fireEvent.click(await screen.findByRole("tab", { name: /Files/ }));
    expect(await screen.findByText("earlier-schwab.csv")).toBeInTheDocument();
    expect(screen.getByText(/Session 11111111/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    await waitFor(() =>
      expect(mocked.fetchImportPreview).toHaveBeenCalledWith(blockerSession),
    );
  });

  it("disables commit when blocking exceptions remain", async () => {
    mocked.fetchImportPreview.mockResolvedValueOnce({
      ...previewFixture,
      can_commit: false,
      exceptions: [
        {
          id: "exception-1",
          file_id: "file-1",
          document_id: null,
          record_id: null,
          kind: "parse_error",
          severity: "blocking",
          message: "A required account column is missing.",
          status: "open",
        },
      ],
    });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(
      await screen.findByRole("button", { name: "Commit import" }),
    ).toBeDisabled();
    expect(
      screen.getByText(/blocking exception\(s\) must be resolved/),
    ).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("Document import");
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
