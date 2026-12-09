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
      expect.anything(),
    );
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
