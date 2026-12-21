import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "../../../query/client";
import * as api from "../../../api/bxWealth";
import { PortfolioTab } from "../PortfolioTab";
import {
  brepXDetailFixture,
  hierarchyFixture,
  rootDetailFixture,
} from "../__fixtures__/bxWealth";

jest.mock("../../../api/bxWealth");

const mocked = api as jest.Mocked<typeof api>;

function renderAt(entry: string) {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <PortfolioTab />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  mocked.fetchBxWealthHierarchy.mockResolvedValue(hierarchyFixture);
  mocked.fetchBxWealthPortfolio.mockImplementation(async (id: string) =>
    id === "brepx" ? brepXDetailFixture : rootDetailFixture,
  );
});

describe("PortfolioTab", () => {
  it("selects the consolidated root by default", async () => {
    renderAt("/");
    expect(
      await screen.findByRole("heading", { name: "BX Wealth", level: 2 }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthPortfolio).toHaveBeenCalledWith(
      "root",
      { asOf: null, knownAsOf: null },
      expect.anything(),
    );
  });

  it("restores the selected fund from the URL", async () => {
    renderAt("/?portfolio=brepx");
    expect(
      await screen.findByRole("heading", { name: "BREP X", level: 2 }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthPortfolio).toHaveBeenCalledWith(
      "brepx",
      { asOf: null, knownAsOf: null },
      expect.anything(),
    );
  });

  it("passes the selected as-of date into both reads", async () => {
    renderAt("/?as_of=2026-10-15&known_as_of=2026-11-01");
    expect(
      await screen.findByRole("heading", { name: "BX Wealth", level: 2 }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthHierarchy).toHaveBeenCalledWith(
      { asOf: "2026-10-15", knownAsOf: "2026-11-01" },
      expect.anything(),
    );
    expect(mocked.fetchBxWealthPortfolio).toHaveBeenCalledWith(
      "root",
      { asOf: "2026-10-15", knownAsOf: "2026-11-01" },
      expect.anything(),
    );
  });

  it("shows and selects person allocation roots alongside the household root", async () => {
    const base = hierarchyFixture.root!;
    const pe = {
      ...base,
      portfolio_id: "pe",
      name: "Private Equity",
      node_kind: "sub_portfolio" as const,
      value: "1050",
      children: [],
    };
    const nadav = {
      ...base,
      portfolio_id: "nadav",
      name: "Nadav",
      node_kind: "person" as const,
      value: "1050",
      children: [pe],
    };
    mocked.fetchBxWealthHierarchy.mockResolvedValueOnce({
      ...hierarchyFixture,
      allocation_roots: [nadav],
    });
    mocked.fetchBxWealthPortfolio.mockImplementation(async (id: string) =>
      id === "nadav"
        ? {
            ...rootDetailFixture,
            portfolio: {
              ...rootDetailFixture.portfolio,
              portfolio_id: "nadav",
              name: "Nadav",
              node_kind: "person",
            },
          }
        : id === "brepx"
          ? brepXDetailFixture
          : rootDetailFixture,
    );
    renderAt("/?portfolio=nadav");
    expect(
      await screen.findByRole("heading", { name: "Nadav", level: 2 }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthPortfolio).toHaveBeenCalledWith(
      "nadav",
      { asOf: null, knownAsOf: null },
      expect.anything(),
    );
    expect(screen.getByRole("link", { name: /Nadav/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    const moveTarget = await screen.findByLabelText("To portfolio");
    expect(moveTarget).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Private Equity" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "BX Wealth" }),
    ).toBeInTheDocument();
  });

  it("recovers from an unknown portfolio without fetching it", async () => {
    renderAt("/?portfolio=missing");
    expect(await screen.findByText("Portfolio not found")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to BX Wealth/ }),
    ).toBeInTheDocument();
    expect(mocked.fetchBxWealthPortfolio).not.toHaveBeenCalled();
  });
});
