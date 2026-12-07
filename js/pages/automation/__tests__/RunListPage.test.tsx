import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import RunListPage from "../RunListPage";
import { renderWithQueryClient } from "../../../query/testUtils";

const mockRuns = {
  items: [
    {
      id: "run-1",
      flow_id: "flow-1",
      flow_name: "Nightly",
      flow_version_number: 2,
      trigger_kind: "manual",
      status: "failed",
      queued_at: "2026-01-01T00:00:00Z",
      started_at: "2026-01-01T00:00:01Z",
      duration_ms: 1_000,
      message_count: 2,
    },
    {
      id: "run-2",
      flow_id: "flow-1",
      flow_name: "Nightly",
      flow_version_number: null,
      trigger_kind: "schedule",
      status: "succeeded",
      queued_at: "2026-01-02T00:00:00Z",
      started_at: null,
      duration_ms: 2_000,
      message_count: 4,
    },
  ],
  total: 60,
};

jest.mock("../../../query/automationQueries", () => ({
  useRunsQuery: () => ({
    isPending: false,
    isError: false,
    isSuccess: true,
    data: mockRuns,
    error: null,
  }),
}));

describe("RunListPage", () => {
  it("renders filtered runs and pages through them", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <MemoryRouter
        initialEntries={["/automation/runs?status=failed&flow_id=flow-1&page=1"]}
      >
        <RunListPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Nightly").length).toBeGreaterThan(0);
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Clear flow filter" }));

    expect(document.getElementById("runs-title")).toHaveTextContent(
      "Automation runs",
    );
  });
});
