import { fireEvent, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router-dom";
import { BxWealthPage } from "../BxWealthPage";
import * as api from "../../api/bxWealth";
import { renderWithQueryClient } from "../../query/testUtils";
import {
  datasetDetailFixture,
  datasetFixtures,
  documentFixtures,
  hierarchyFixture,
  migrationFixtures,
  rootDetailFixture,
  statusFixture,
  taxFixtures,
} from "../bx-wealth/__fixtures__/bxWealth";

jest.mock("../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

function renderPage(entry = "/") {
  return renderWithQueryClient(
    <MemoryRouter initialEntries={[entry]}>
      <BxWealthPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthStatus.mockResolvedValue(statusFixture);
  mocked.fetchBxWealthHierarchy.mockResolvedValue(hierarchyFixture);
  mocked.fetchBxWealthPortfolio.mockResolvedValue(rootDetailFixture);
  mocked.fetchBxWealthDocuments.mockResolvedValue({
    items: documentFixtures,
    total: 319,
    limit: 50,
    offset: 0,
  });
  mocked.fetchBxWealthTax.mockResolvedValue({
    items: taxFixtures,
    total: 111,
    limit: 50,
    offset: 0,
  });
  mocked.fetchBxWealthDatasets.mockResolvedValue({
    items: datasetFixtures,
    total: datasetFixtures.length,
    limit: 50,
    offset: 0,
  });
  mocked.fetchBxWealthDataset.mockResolvedValue(datasetDetailFixture);
  mocked.fetchBxWealthMigrations.mockResolvedValue({
    items: migrationFixtures,
    total: migrationFixtures.length,
    limit: 50,
    offset: 0,
  });
});

describe("BxWealthPage shell", () => {
  it("opens on Portfolios and loads only the default section", async () => {
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "BX Wealth", level: 1 }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/reported as of/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Portfolios" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(mocked.fetchBxWealthPortfolio).toHaveBeenCalled();
    expect(mocked.fetchBxWealthDocuments).not.toHaveBeenCalled();
    expect(mocked.fetchBxWealthTax).not.toHaveBeenCalled();
    expect(mocked.fetchBxWealthDatasets).not.toHaveBeenCalled();
    expect(mocked.fetchBxWealthMigrations).not.toHaveBeenCalled();
  });

  it("loads a section when it is first opened", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "BX Wealth", level: 1 });
    fireEvent.click(screen.getByRole("tab", { name: "Documents" }));
    expect(
      await screen.findByRole("heading", { name: "Documents" }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthDocuments).toHaveBeenCalledTimes(1);
    expect(mocked.fetchBxWealthDatasets).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("tab", { name: "Bootstrap" }));
    expect(
      await screen.findByRole("heading", { name: "Bootstrap import" }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthDatasets).toHaveBeenCalledTimes(1);
  });

  it("restores a section from the URL and falls back from an unknown one", async () => {
    const { unmount } = renderPage("/?tab=tax");
    expect(
      await screen.findByRole("heading", { name: "Tax documents" }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthTax).toHaveBeenCalledTimes(1);
    expect(mocked.fetchBxWealthDocuments).not.toHaveBeenCalled();
    unmount();

    renderPage("/?tab=unknown");
    expect(
      await screen.findByRole("heading", { name: "BX Wealth", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Portfolios" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  it("renders the header snapshot", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "BX Wealth", level: 1 });
    expect(
      (await screen.findAllByText("$48,765,432.10")).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("319")).toBeInTheDocument();
  });

  it("has no detectable accessibility violations in each section", async () => {
    const { container } = renderPage();
    await waitFor(() =>
      expect(mocked.fetchBxWealthStatus).toHaveBeenCalled(),
    );
    await screen.findByRole("heading", { name: "BX Wealth", level: 1 });
    expect(await axe(container)).toHaveNoViolations();

    for (const [tab, heading] of [
      ["Documents", "Documents"],
      ["Tax", "Tax documents"],
      ["Bootstrap", "Bootstrap import"],
      ["Migrations", "Migration packages"],
    ] as const) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      await screen.findByRole("heading", { name: heading });
      expect(await axe(container)).toHaveNoViolations();
    }
  });
});
