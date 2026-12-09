import { fireEvent, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import * as api from "../../../api/bxWealth";
import { renderWithQueryClient } from "../../../query/testUtils";
import { DatasetReviewModal } from "../DatasetReviewModal";
import {
  datasetDetailFixture,
  datasetFixtures,
} from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

const safeDetail = {
  ...datasetDetailFixture,
  exceptions: datasetDetailFixture.exceptions.filter(
    (exception) => exception.severity !== "blocking",
  ),
};

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthDataset.mockResolvedValue(datasetDetailFixture);
});

function renderReview(onNotify = jest.fn()) {
  return renderWithQueryClient(
    <DatasetReviewModal
      datasetId="dataset-3"
      open
      onClose={jest.fn()}
      onNotify={onNotify}
    />,
  );
}

describe("DatasetReviewModal", () => {
  it("shows totals, counts, exceptions, and blocks approval", async () => {
    renderReview();
    expect(await screen.findByText("Approval blocked")).toBeInTheDocument();
    expect(
      screen.getByText(/1 blocking exception.*must be resolved/),
    ).toBeInTheDocument();
    expect(screen.getByText("Unknown fund")).toBeInTheDocument();
    expect(screen.getAllByText("Contributions").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Approve dataset" })).toBeDisabled();
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("approves a safe draft with the reviewed version and shows the command", async () => {
    mocked.fetchBxWealthDataset.mockResolvedValue(safeDetail);
    mocked.approveBxWealthDataset.mockResolvedValue({
      dataset: { ...datasetFixtures[0], status: "approved" },
      migration_command: "obolargus-cli generate --dataset dataset-3",
    });
    const notify = jest.fn();
    renderReview(notify);
    const approve = await screen.findByRole("button", {
      name: "Approve dataset",
    });
    expect(approve).toBeEnabled();
    fireEvent.click(approve);
    await waitFor(() =>
      expect(mocked.approveBxWealthDataset).toHaveBeenCalledWith(
        "dataset-3",
        3,
      ),
    );
    expect(
      await screen.findByText(/obolargus-cli generate --dataset dataset-3/),
    ).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith(
      "success",
      "Dataset approved",
      expect.any(String),
    );
  });

  it("recovers from a stale approval", async () => {
    mocked.fetchBxWealthDataset.mockResolvedValue(safeDetail);
    mocked.approveBxWealthDataset.mockRejectedValue(
      Object.assign(new Error("changed"), { status: 409, code: "conflict" }),
    );
    renderReview();
    fireEvent.click(
      await screen.findByRole("button", { name: "Approve dataset" }),
    );
    expect(
      await screen.findByText(/changed since you opened it/),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(mocked.fetchBxWealthDataset).toHaveBeenCalledTimes(2),
    );
  });

  it("keeps the review open on a verification failure", async () => {
    mocked.fetchBxWealthDataset.mockResolvedValue(safeDetail);
    mocked.approveBxWealthDataset.mockRejectedValue(
      Object.assign(new Error("1 reconciliation remains"), {
        status: 422,
        code: "verification_failed",
      }),
    );
    renderReview();
    fireEvent.click(
      await screen.findByRole("button", { name: "Approve dataset" }),
    );
    expect(
      await screen.findByText("1 reconciliation remains"),
    ).toBeInTheDocument();
    expect(screen.getByText("Review staged dataset")).toBeInTheDocument();
  });
});
