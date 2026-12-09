import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import * as api from "../../../api/bxWealth";
import { renderWithQueryClient } from "../../../query/testUtils";
import { BootstrapTab } from "../BootstrapTab";
import {
  datasetDetailFixture,
  datasetFixtures,
  runFixture,
  statusFixture,
} from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

function renderBootstrap() {
  return renderWithQueryClient(
    <MemoryRouter>
      <BootstrapTab />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthStatus.mockResolvedValue(statusFixture);
  mocked.fetchBxWealthDatasets.mockResolvedValue({
    items: datasetFixtures,
    total: datasetFixtures.length,
    limit: 50,
    offset: 0,
  });
  mocked.startBxWealthOrganize.mockResolvedValue({ run_id: "run-3" });
  mocked.startBxWealthImport.mockResolvedValue({ run_id: "run-3" });
  mocked.fetchBxWealthRun.mockResolvedValue(runFixture);
  mocked.fetchBxWealthDataset.mockResolvedValue(datasetDetailFixture);
});

describe("BootstrapTab", () => {
  it("explains the one-time scope and lists datasets", async () => {
    renderBootstrap();
    expect(
      await screen.findByRole("heading", { name: "Bootstrap import" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/One-time historical bootstrap/),
    ).toBeInTheDocument();
    expect(await screen.findByText("v3")).toBeInTheDocument();
    expect(screen.getAllByText("Draft").length).toBeGreaterThan(0);
  });

  it("starts a preview and reports the run result", async () => {
    renderBootstrap();
    await screen.findByText("v3");
    fireEvent.click(
      screen.getByRole("button", { name: "Preview organization" }),
    );
    await waitFor(() =>
      expect(mocked.startBxWealthOrganize).toHaveBeenCalledWith("dry_run"),
    );
    expect(await screen.findByText("Run complete")).toBeInTheDocument();
    expect(mocked.fetchBxWealthRun).toHaveBeenCalledWith(
      "run-3",
      expect.anything(),
    );
  });

  it("confirms apply organization before starting it", async () => {
    renderBootstrap();
    await screen.findByText("v3");
    fireEvent.click(
      screen.getByRole("button", { name: "Apply organization" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(/moves and renames files/),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Apply organization" }),
    );
    await waitFor(() =>
      expect(mocked.startBxWealthOrganize).toHaveBeenCalledWith("apply"),
    );
  });

  it("opens the staged dataset review", async () => {
    renderBootstrap();
    await screen.findByText("v3");
    fireEvent.click(screen.getAllByRole("button", { name: "Review" })[0]);
    expect(
      await screen.findByText("Review staged dataset"),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthDataset).toHaveBeenCalledWith(
      "dataset-3",
      expect.anything(),
    );
  });
});
