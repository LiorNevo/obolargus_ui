import { DashboardDataError } from "lx_client/js/components/Dashboard";
import { createPortfolioAdapter } from "../createPortfolioAdapter";
import * as api from "../../../api/portfolios";

jest.mock("../../../api/portfolios");

const mocked = api as jest.Mocked<typeof api>;

function node() {
  return {
    portfolio_id: "nevo",
    name: "Nevo Family",
    node_kind: "root",
    root_key: "nevo_family",
    starter_key: null,
    parent_id: null,
    path: [{ portfolio_id: "nevo", name: "Nevo Family" }],
    strategy: null,
    fund_code: null,
    status: "active",
    value: "100",
    value_source: "aggregate",
    value_as_of: "2026-08-15T00:00:00Z",
    known_at: "2026-08-16T00:00:00Z",
    remaining_invested_capital: null,
    coverage: "complete" as const,
    unpriced_children: [],
    unpriced_names: [],
    holdings: [
      {
        asset_id: "asset-1",
        asset_name: "Fund",
        quantity: "1",
        quantity_as_of: "2026-08-15T00:00:00Z",
        price: "100",
        price_source: "nav",
        price_source_id: "src",
        price_adjustment: "1",
        price_as_of: "2026-08-15T00:00:00Z",
        price_known_at: "2026-08-16T00:00:00Z",
        value: "100",
      },
    ],
    allocations: [],
    children: [
      {
        portfolio_id: "bx",
        name: "BX Wealth",
        node_kind: "starter",
        root_key: null,
        starter_key: "bx_wealth",
        parent_id: "nevo",
        path: [
          { portfolio_id: "nevo", name: "Nevo Family" },
          { portfolio_id: "bx", name: "BX Wealth" },
        ],
        strategy: null,
        fund_code: null,
        status: "active",
        value: "80",
        value_source: "aggregate",
        value_as_of: null,
        known_at: null,
        remaining_invested_capital: null,
        coverage: "complete" as const,
        unpriced_children: [],
        unpriced_names: [],
        holdings: [],
        allocations: [],
        children: [],
      },
    ],
  };
}

function tree() {
  return {
    as_of: "2026-08-15T00:00:00Z",
    known_as_of: null,
    currency: "USD",
    coverage: "complete" as const,
    value: "100",
    roots: [node()],
  };
}

describe("createPortfolioAdapter", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("flattens the tree into path-labelled options and builds dashboard hrefs", async () => {
    mocked.fetchPortfolioTree.mockResolvedValue(tree());
    const adapter = createPortfolioAdapter();
    const controller = new AbortController();
    const options = await adapter.listPortfolios({ signal: controller.signal });
    expect(mocked.fetchPortfolioTree).toHaveBeenCalledWith(
      undefined,
      controller.signal,
    );
    expect(options).toEqual([
      {
        portfolio_id: "nevo",
        name: "Nevo Family",
        node_kind: "root",
        parent_portfolio_id: null,
        path: [{ portfolio_id: "nevo", name: "Nevo Family" }],
      },
      {
        portfolio_id: "bx",
        name: "BX Wealth",
        node_kind: "starter",
        parent_portfolio_id: "nevo",
        path: [
          { portfolio_id: "nevo", name: "Nevo Family" },
          { portfolio_id: "bx", name: "BX Wealth" },
        ],
      },
    ]);
    expect(adapter.portfolioHref?.("nevo")).toBe("/obolargus/?portfolio=nevo");
  });

  it("loads the full tree with time params and maps complete nodes", async () => {
    mocked.fetchPortfolioTree.mockResolvedValue(tree());
    const adapter = createPortfolioAdapter();
    const controller = new AbortController();
    const snapshot = await adapter.loadPortfolioTree({
      asOf: "2026-08-15",
      knownAsOf: "2026-08-16",
      signal: controller.signal,
    });
    expect(mocked.fetchPortfolioTree).toHaveBeenCalledWith(
      { asOf: "2026-08-15", knownAsOf: "2026-08-16" },
      controller.signal,
    );
    expect(snapshot.value).toBe("100");
    expect(snapshot.roots[0].path).toEqual([{ portfolio_id: "nevo", name: "Nevo Family" }]);
    expect(snapshot.roots[0].holdings?.[0].asset_name).toBe("Fund");
    expect(snapshot.roots[0].children[0].name).toBe("BX Wealth");
  });

  it("loads a detail subtree with activity and maps the node", async () => {
    mocked.fetchPortfolioDetail.mockResolvedValue({
      as_of: "2026-08-15T23:59:59Z",
      known_as_of: "2026-08-16T00:00:00Z",
      currency: "USD",
      portfolio: node(),
    });
    const adapter = createPortfolioAdapter();
    const controller = new AbortController();
    const subtree = await adapter.loadPortfolioSubtree("nevo", {
      asOf: "2026-08-15",
      knownAsOf: "2026-08-16",
      signal: controller.signal,
    });
    expect(mocked.fetchPortfolioDetail).toHaveBeenCalledWith(
      "nevo",
      { asOf: "2026-08-15", knownAsOf: "2026-08-16" },
      controller.signal,
    );
    expect(subtree.as_of).toBe("2026-08-15T23:59:59Z");
    expect(subtree.portfolio.portfolio_id).toBe("nevo");
    expect(subtree.portfolio.children[0].name).toBe("BX Wealth");
    expect(subtree.portfolio.holdings).toHaveLength(1);
  });

  it("forwards create, update, and transfer mutations with abort signals", async () => {
    mocked.createPortfolio.mockResolvedValue({
      portfolio_id: "new-id",
      name: "Brokerage",
      purpose: "Taxable",
      parent_id: "nevo",
      path: [
        { portfolio_id: "nevo", name: "Nevo Family" },
        { portfolio_id: "new-id", name: "Brokerage" },
      ],
    });
    mocked.updatePortfolio.mockResolvedValue({
      portfolio_id: "new-id",
      name: "Renamed",
      purpose: "",
      parent_id: "nevo",
      path: [
        { portfolio_id: "nevo", name: "Nevo Family" },
        { portfolio_id: "new-id", name: "Renamed" },
      ],
    });
    mocked.transferPosition.mockResolvedValue({ event_id: "event-1" });
    const adapter = createPortfolioAdapter();
    const controller = new AbortController();
    await adapter.createPortfolio!(
      { parentId: "nevo", name: "Brokerage", purpose: "Taxable" },
      { signal: controller.signal },
    );
    expect(mocked.createPortfolio).toHaveBeenCalledWith(
      { parentId: "nevo", name: "Brokerage", purpose: "Taxable" },
      controller.signal,
    );
    await adapter.updatePortfolio!(
      "new-id",
      { name: "Renamed", parentId: "nevo" },
      { signal: controller.signal },
    );
    expect(mocked.updatePortfolio).toHaveBeenCalledWith(
      "new-id",
      { name: "Renamed", parentId: "nevo" },
      controller.signal,
    );
    const moved = await adapter.transferPosition!(
      "new-id",
      {
        assetId: "asset-1",
        toPortfolioId: "bx",
        quantity: "2",
        effectiveDate: "2026-08-15",
      },
      { signal: controller.signal },
    );
    expect(moved).toEqual({ event_id: "event-1" });
    expect(mocked.transferPosition).toHaveBeenCalledWith(
      "new-id",
      {
        asset_id: "asset-1",
        to_portfolio_id: "bx",
        quantity: "2",
        effective_date: "2026-08-15",
      },
      controller.signal,
    );
  });

  it("preserves abort errors and translates request failures", async () => {
    const abort = new DOMException("Aborted", "AbortError");
    mocked.fetchPortfolioTree.mockRejectedValueOnce(abort);
    const adapter = createPortfolioAdapter();
    await expect(
      adapter.listPortfolios({ signal: new AbortController().signal }),
    ).rejects.toBe(abort);

    mocked.fetchPortfolioTree.mockRejectedValueOnce(new Error("offline"));
    await expect(
      adapter.loadPortfolioTree({ signal: new AbortController().signal }),
    ).rejects.toMatchObject({
      name: "DashboardDataError",
      code: "portfolio_request_failed",
      retryable: true,
      message: "offline",
    });

    mocked.fetchPortfolioDetail.mockRejectedValueOnce(new Error("offline"));
    await expect(
      adapter.loadPortfolioSubtree("nevo", {
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject({
      name: "DashboardDataError",
      code: "portfolio_request_failed",
      retryable: true,
      message: "offline",
    });
  });

  it("rejects malformed wire payloads with a non-retryable data error", async () => {
    mocked.fetchPortfolioTree.mockResolvedValueOnce({
      ...tree(),
      roots: [{ nope: true }],
    } as never);
    const adapter = createPortfolioAdapter();
    await expect(
      adapter.loadPortfolioTree({ signal: new AbortController().signal }),
    ).rejects.toMatchObject({
      name: "DashboardDataError",
      code: "invalid_portfolio_payload",
      retryable: false,
    });

    mocked.fetchPortfolioDetail.mockResolvedValueOnce({
      as_of: "2026-08-15T00:00:00Z",
      known_as_of: null,
      currency: "USD",
      portfolio: { portfolio_id: "nevo" },
    } as never);
    await expect(
      adapter.loadPortfolioSubtree("nevo", {
        signal: new AbortController().signal,
      }),
    ).rejects.toBeInstanceOf(DashboardDataError);

    mocked.createPortfolio.mockResolvedValueOnce({ nope: true } as never);
    await expect(
      adapter.createPortfolio!(
        { parentId: "nevo", name: "Bad" },
        { signal: new AbortController().signal },
      ),
    ).rejects.toMatchObject({ code: "invalid_portfolio_payload" });
  });
});
