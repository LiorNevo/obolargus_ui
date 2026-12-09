import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import * as api from "../../../api/bxWealth";
import { renderWithQueryClient } from "../../../query/testUtils";
import { MigrationStatus } from "../MigrationStatus";
import { migrationFixtures } from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthMigrations.mockResolvedValue({
    items: migrationFixtures,
    total: migrationFixtures.length,
    limit: 50,
    offset: 0,
  });
});

describe("MigrationStatus", () => {
  it("shows packages and the detail timeline", async () => {
    renderWithQueryClient(
      <MemoryRouter>
        <MigrationStatus />
      </MemoryRouter>,
    );
    expect(await screen.findByText("2026.11.2")).toBeInTheDocument();
    expect(screen.getAllByText("Verified").length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole("button", { name: "View" })[0]);
    expect(screen.getByText("Migration 2026.11.2")).toBeInTheDocument();
    expect(screen.getAllByText("Generated").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Applied").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Verified").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Migration 2026.11.2")).not.toBeInTheDocument();
  });

  it("shows the empty and error states", async () => {
    mocked.fetchBxWealthMigrations.mockResolvedValueOnce({
      items: [],
      total: 0,
      limit: 50,
      offset: 0,
    });
    const { unmount } = renderWithQueryClient(
      <MemoryRouter>
        <MigrationStatus />
      </MemoryRouter>,
    );
    expect(await screen.findByText("No migration packages")).toBeInTheDocument();
    unmount();

    mocked.fetchBxWealthMigrations.mockRejectedValue(new Error("offline"));
    renderWithQueryClient(
      <MemoryRouter>
        <MigrationStatus />
      </MemoryRouter>,
    );
    expect(
      await screen.findByText("Migration packages unavailable"),
    ).toBeInTheDocument();
  });
});
