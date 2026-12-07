import { fireEvent, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { BxWealthPage } from "../BxWealthPage";
import { renderWithQueryClient } from "../../query/testUtils";
import * as api from "../../api/bxWealth";

jest.mock("../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

const status = {
  corpus_root: "BX Wealth",
  corpus_present: true,
  schema_version: "0021",
  owner_scope: "primary" as const,
  last_import_run: null,
  last_approved_dataset: null,
  counts: {
    documents: 319,
    funds: 15,
    portfolios: 22,
    contributions: 379,
    distributions: 388,
    valuations: 128,
    tax_records: 113,
  },
};

const hierarchy = {
  root: {
    portfolio_id: "root",
    name: "BX Wealth — Lior Nevo",
    node_kind: "root" as const,
    strategy: null,
    fund_code: null,
    status: "active",
    reported_value: "586600",
    remaining_invested_capital: null,
    as_of_date: "2026-09-30",
    children: [
      {
        portfolio_id: "pe",
        name: "Private Equity",
        node_kind: "strategy" as const,
        strategy: "private_equity",
        fund_code: null,
        status: "active",
        reported_value: "280720",
        remaining_invested_capital: null,
        as_of_date: "2026-09-30",
        children: [
          {
            portfolio_id: "fund-brep-x",
            name: "BREP X",
            node_kind: "fund" as const,
            strategy: "real_estate",
            fund_code: "BREP X",
            status: "active",
            reported_value: "65700",
            remaining_invested_capital: "49922",
            as_of_date: "2026-09-30",
            children: [],
          },
        ],
      },
    ],
  },
  reported_value: "586600",
  as_of_date: "2026-09-30",
  currency: "USD",
};

const portfolio = {
  portfolio: {
    portfolio_id: "fund-brep-x",
    name: "BREP X",
    node_kind: "fund",
    fund_code: "BREP X",
    status: "active",
  },
  summary: {
    reported_value: "65700",
    remaining_invested_capital: "49922",
    as_of_date: "2026-09-30",
    currency: "USD",
  },
  contributions: [
    {
      id: "c1",
      effective_date: "2026-02-23",
      amount: "220.46",
      amount_type: "optional_side_by_side",
      investment_date: null,
      election_period: "2025 Annual Period",
      investment_name: "Altus Affordable Housing Portfolio",
      source_document_id: "d1",
      source_page: 2,
    },
  ],
  distributions: [],
  valuations: [],
  missing_periods: [],
  investment_details: [],
  children: [],
};

const documents = {
  items: [
    {
      id: "doc-1",
      canonical_filename: "02-12-26 - Capital Call Due Feb 23, 2026_M21944143.pdf",
      display_filename: "02-12-26 - Capital Call Due Feb 23, 2026_M21944143.pdf",
      document_family: "capital_call",
      fund_code: null,
      document_date: "2026-02-12",
      tax_year: null,
      jurisdiction: null,
      size_bytes: 2048,
      mime_type: "application/pdf",
      page_count: 3,
      content_url: "/bx-wealth/documents/doc-1/content",
    },
  ],
  total: 1,
  limit: 50,
  offset: 0,
};

const datasets = {
  items: [
    {
      id: "dataset-1",
      owner_id: "dev-user",
      import_run_id: "run-1",
      version: 3,
      status: "draft",
      corpus_fingerprint: "sha256:abc",
      manifest_key: "manifest:abc",
      record_counts: { contribution: 379, valuation: 128 },
      totals: {
        private_equity_unrealized_value: "280720",
        root_reported_value: "586600",
        capital_call_2026_02_23: "14094.10",
        import_counts: { discovered: 319, extracted: 312 },
      },
      approved_at: null,
      approved_by: null,
      created_at: "2026-12-05T12:00:00Z",
    },
  ],
  total: 1,
  limit: 50,
  offset: 0,
};

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthStatus.mockResolvedValue(status);
  mocked.fetchBxWealthHierarchy.mockResolvedValue(hierarchy);
  mocked.fetchBxWealthPortfolio.mockResolvedValue(portfolio);
  mocked.fetchBxWealthDocuments.mockResolvedValue(documents);
  mocked.fetchBxWealthTax.mockResolvedValue({
    items: [
      {
        id: "tax-1",
        tax_year: 2025,
        fund_code: "BCP VIII",
        document_type: "schedule_k1",
        jurisdiction: "federal",
        form_type: "K-1",
        key_totals: { "Ordinary business income": "1234" },
        source_document_id: "doc-2",
        source_page: 1,
      },
    ],
    total: 1,
    limit: 50,
    offset: 0,
  });
  mocked.fetchBxWealthDatasets.mockResolvedValue(datasets);
  mocked.fetchBxWealthDataset.mockResolvedValue({
    dataset: datasets.items[0],
    documents: [],
    records: [],
    record_counts: { contribution: 379, valuation: 128 },
    exceptions: [],
    can_approve: true,
  });
  mocked.fetchBxWealthRun.mockResolvedValue({
    id: "run-organize",
    owner_id: "owner-1",
    kind: "organize",
    status: "complete",
    phase: "report",
    corpus_root: "BX Wealth",
    corpus_fingerprint: "sha256:abc",
    started_at: "2026-12-06T12:00:00Z",
    ended_at: "2026-12-06T12:00:05Z",
    counts: { discovered: 2, review: 1 },
    error: null,
  });
  mocked.fetchBxWealthMigrations.mockResolvedValue({
    items: [
      {
        id: "migration-1",
        package_version: "bxw-20261205",
        dataset_id: "dataset-1",
        schema_version: "0021",
        corpus_fingerprint: "sha256:abc",
        status: "applied",
        generated_at: "2026-12-05T12:00:00Z",
        applied_at: "2026-12-05T12:05:00Z",
        verified_at: null,
      },
    ],
    total: 1,
    limit: 50,
    offset: 0,
  });
});

describe("BxWealthPage", () => {
  it("renders the hierarchy and portfolio detail", async () => {
    renderWithQueryClient(<BxWealthPage />);
    expect(await screen.findByText("BX Wealth — Lior Nevo")).toBeInTheDocument();
    expect(screen.getByText("$586,600.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expand Private Equity" }));
    fireEvent.click(screen.getByRole("button", { name: /BREP X/i }));
    expect(
      await screen.findByRole("heading", { name: "BREP X" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Altus Affordable Housing Portfolio")).toBeInTheDocument();
  });

  it("filters and opens the document index", async () => {
    renderWithQueryClient(<BxWealthPage />);
    await screen.findByText("BX Wealth — Lior Nevo");
    fireEvent.click(screen.getByRole("tab", { name: "Documents" }));
    expect(
      await screen.findByText(
        "02-12-26 - Capital Call Due Feb 23, 2026_M21944143.pdf",
      ),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "no-match" },
    });
    expect(screen.getByText("0 of 1 documents")).toBeInTheDocument();
  });

  it("shows tax records and migration status", async () => {
    renderWithQueryClient(<BxWealthPage />);
    await screen.findByText("BX Wealth — Lior Nevo");

    fireEvent.click(screen.getByRole("tab", { name: "Tax" }));
    expect(
      await screen.findByRole("cell", { name: "BCP VIII" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Migrations" }));
    expect(await screen.findByText("bxw-20261205")).toBeInTheDocument();
    expect(screen.getByText("applied")).toBeInTheDocument();
  });

  it("shows the staged dataset and can approve it", async () => {
    mocked.approveBxWealthDataset.mockResolvedValue({
      dataset: { ...datasets.items[0], status: "approved" },
      migration_command: "generate",
    });
    renderWithQueryClient(<BxWealthPage />);
    await screen.findByText("BX Wealth — Lior Nevo");
    fireEvent.click(screen.getByRole("tab", { name: "Import" }));

    expect(await screen.findByText("v3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(await screen.findByText("Dataset v3")).toBeInTheDocument();
    expect(screen.getAllByText("$280,720.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("import counts")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Approve dataset" }));
    await waitFor(() =>
      expect(mocked.approveBxWealthDataset).toHaveBeenCalledWith("dataset-1"),
    );
  });

  it("previews the organizer and reports unclassified files", async () => {
    mocked.startBxWealthOrganize.mockResolvedValue({ run_id: "run-organize" });
    renderWithQueryClient(<BxWealthPage />);
    await screen.findByText("BX Wealth — Lior Nevo");
    fireEvent.click(screen.getByRole("tab", { name: "Import" }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Preview organization" }),
    );
    await waitFor(() =>
      expect(mocked.startBxWealthOrganize).toHaveBeenCalledWith("dry_run"),
    );
    expect(
      await screen.findByText("1 file(s) are unclassified and need review."),
    ).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = renderWithQueryClient(<BxWealthPage />);
    await screen.findByText("BX Wealth — Lior Nevo");
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
