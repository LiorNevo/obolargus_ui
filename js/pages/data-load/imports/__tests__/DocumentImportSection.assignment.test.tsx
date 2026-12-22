import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DocumentImportSection } from "../DocumentImportSection";
import { renderWithQueryClient } from "../../../../query/testUtils";
import * as api from "../../../../api/imports";
import type { ImportPreview } from "../../../../types/imports";

jest.mock("../../../../api/imports");
const mocked = api as jest.Mocked<typeof api>;

const basePreview: ImportPreview = {
  session: {
    id: "session-1",
    owner_id: "owner-1",
    destination_portfolio_id: null,
    adapter_id: "fixture",
    adapter_version: "1.0.0",
    kind: "upload",
    status: "review",
    phase: "review",
    inputs: {},
    counts: { records: 2 },
    totals: {},
    error: null,
    started_at: "2026-08-15T00:00:00Z",
    ended_at: null,
    created_at: "2026-08-15T00:00:00Z",
  },
  files: [],
  documents: [],
  records: [
    {
      id: "record-position",
      document_id: null,
      record_type: "position",
      natural_key: "investment_breakdown:2026-08-15:fund:asset",
      payload: {},
      status: "staged",
      reason: null,
    },
    {
      id: "record-tax",
      document_id: null,
      record_type: "tax_form",
      natural_key: "tax:2025:k1",
      payload: {},
      status: "staged",
      reason: null,
    },
  ],
  exceptions: [],
  record_counts: { position: 1, tax_form: 1 },
  can_commit: false,
  destination_portfolio_id: null,
  portfolios: [
    {
      portfolio_id: "nevo",
      name: "Nevo Family",
      kind: "root",
      node_kind: "root",
      parent_portfolio_id: null,
      path: [{ portfolio_id: "nevo", name: "Nevo Family" }],
    },
    {
      portfolio_id: "ariela",
      name: "Ariela",
      kind: "root",
      node_kind: "root",
      parent_portfolio_id: null,
      path: [{ portfolio_id: "ariela", name: "Ariela" }],
    },
    {
      portfolio_id: "pe",
      name: "Private Equity",
      kind: "portfolio",
      node_kind: "portfolio",
      parent_portfolio_id: "nadav",
      path: [
        { portfolio_id: "nadav", name: "Nadav" },
        { portfolio_id: "pe", name: "Private Equity" },
      ],
    },
  ],
  record_assignments: [
    {
      record_id: "record-position",
      record_type: "position",
      scope: "portfolio_required",
      effective_destination_portfolio_id: null,
      effective_path: [],
      assignment_source: "none",
      share: null,
      blocker: "portfolio_destination_required",
    },
    {
      record_id: "record-tax",
      record_type: "tax_form",
      scope: "document_or_tax",
      effective_destination_portfolio_id: null,
      effective_path: [],
      assignment_source: "none",
      share: null,
      blocker: null,
    },
  ],
  commit_blockers: [
    "1 portfolio-affecting record(s) have no destination portfolio",
  ],
};

describe("DocumentImportSection assignment controls", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mocked.fetchImportAdapters.mockResolvedValue({
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
    });
    mocked.fetchImportSessions.mockResolvedValue({
      items: [basePreview.session],
      total: 1,
      limit: 50,
      offset: 0,
    });
    mocked.fetchImportPreview.mockResolvedValue(basePreview);
    mocked.setImportDestination.mockResolvedValue({
      session_id: "session-1",
      destination_portfolio_id: "nevo",
    });
    mocked.saveImportMapping.mockResolvedValue({ status: "mapped" });
    mocked.commitImport.mockRejectedValue(new Error("destination validation failed"));
  });

  it("shows full-path destination choices, blockers, and disables commit", async () => {
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(
      await screen.findByText(/1 portfolio-affecting record\(s\) have no destination/),
    ).toBeInTheDocument();
    expect(screen.getByText("portfolio_destination_required")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Commit import" })).toBeDisabled();
    const destination = screen.getByLabelText("Destination portfolio");
    expect(
      within(destination).getByRole("option", { name: "Nadav / Private Equity" }),
    ).toBeInTheDocument();
    fireEvent.change(destination, { target: { value: "nevo" } });
    await waitFor(() =>
      expect(mocked.setImportDestination).toHaveBeenCalledWith("session-1", "nevo"),
    );
  });

  it("records per-record mappings, optional document attachments, and commit errors", async () => {
    mocked.fetchImportPreview.mockResolvedValue({
      ...basePreview,
      can_commit: true,
      destination_portfolio_id: "nevo",
      commit_blockers: [],
      record_assignments: [
        {
          record_id: "record-position",
          record_type: "position",
          scope: "portfolio_required",
          effective_destination_portfolio_id: "nevo",
          effective_path: [{ portfolio_id: "nevo", name: "Nevo Family" }],
          assignment_source: "load",
          share: null,
          blocker: null,
        },
        {
          record_id: "record-tax",
          record_type: "tax_form",
          scope: "document_or_tax",
          effective_destination_portfolio_id: null,
          effective_path: [],
          assignment_source: "none",
          share: null,
          blocker: null,
        },
      ],
    });
    renderWithQueryClient(<DocumentImportSection />);
    await screen.findByText("review");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(await screen.findByText("load: Nevo Family")).toBeInTheDocument();
    expect(screen.getByLabelText("Allocate to")).toBeInTheDocument();
    expect(screen.getByLabelText("Share")).toBeInTheDocument();
    const attach = screen.getByLabelText("Attach to portfolio");
    fireEvent.change(attach, { target: { value: "ariela" } });
    fireEvent.click(screen.getByRole("button", { name: "Attach" }));
    await waitFor(() =>
      expect(mocked.saveImportMapping).toHaveBeenCalledWith("session-1", {
        source_type: "tax_form",
        source_key: "tax:2025:k1",
        target_entity_type: "portfolio",
        target_entity_id: "ariela",
      }),
    );
    const commit = screen.getByRole("button", { name: "Commit import" });
    expect(commit).toBeEnabled();
    fireEvent.click(commit);
    expect(
      await screen.findByText("destination validation failed"),
    ).toBeInTheDocument();
  });
});
