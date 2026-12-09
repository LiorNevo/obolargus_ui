import { fireEvent, screen } from "@testing-library/react";
import * as api from "../../../api/bxWealth";
import { renderWithQueryClient } from "../../../query/testUtils";
import { DocumentsTab } from "../DocumentsTab";
import { documentFixtures } from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthDocuments.mockResolvedValue({
    items: documentFixtures,
    total: 319,
    limit: 50,
    offset: 0,
  });
});

describe("DocumentsTab", () => {
  it("filters by search, family, and clears", async () => {
    renderWithQueryClient(<DocumentsTab />);
    expect(await screen.findByText("6 of 6 documents")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "BREP X" },
    });
    expect(
      await screen.findByText("2 of 6 documents match these filters"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Family"), {
      target: { value: "capital_call" },
    });
    expect(
      await screen.findByText("1 of 6 documents match these filters"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByText("6 of 6 documents")).toBeInTheDocument();
  });

  it("pages through the document table", async () => {
    const items = Array.from({ length: 30 }, (_, index) => ({
      ...documentFixtures[0],
      id: `doc-${index}`,
      display_filename: `document-${index}.pdf`,
    }));
    mocked.fetchBxWealthDocuments.mockResolvedValue({
      items,
      total: 30,
      limit: 50,
      offset: 0,
    });
    renderWithQueryClient(<DocumentsTab />);
    await screen.findByText("30 of 30 documents");
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("document-0.pdf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByText("document-25.pdf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    expect(await screen.findByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("document-0.pdf")).toBeInTheDocument();
  });

  it("shows an empty state for no matches", async () => {
    renderWithQueryClient(<DocumentsTab />);
    await screen.findByText("6 of 6 documents");
    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "no-match" },
    });
    expect(await screen.findByText("No documents match")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Clear filters" }).length,
    ).toBeGreaterThan(1);
  });

  it("exposes an error state with retry", async () => {
    mocked.fetchBxWealthDocuments.mockRejectedValue(new Error("offline"));
    renderWithQueryClient(<DocumentsTab />);
    expect(
      await screen.findByText("Document index unavailable"),
    ).toBeInTheDocument();
  });
});
