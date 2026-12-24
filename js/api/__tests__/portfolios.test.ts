import {
  createPortfolio,
  fetchPortfolioDetail,
  fetchPortfolioTree,
  transferPosition,
  updatePortfolio,
} from "../portfolios";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("portfolios API", () => {
  afterEach(() => jest.restoreAllMocks());

  it("fetches the tree with optional time parameters", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => jsonResponse({ roots: [] }));

    await expect(fetchPortfolioTree()).resolves.toEqual({ roots: [] });
    expect(String(fetchMock.mock.calls[0][0])).toContain("/portfolios");
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("?");

    await fetchPortfolioTree({ asOf: "2026-08-15", knownAsOf: null });
    expect(String(fetchMock.mock.calls[1][0])).toContain(
      "/portfolios?as_of=2026-08-15",
    );

    await fetchPortfolioTree({ asOf: "2026-08-15", knownAsOf: "2026-08-16" });
    const url = String(fetchMock.mock.calls[2][0]);
    expect(url).toContain("as_of=2026-08-15");
    expect(url).toContain("known_as_of=2026-08-16");
  });

  it("encodes portfolio ids and forwards time parameters on detail reads", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ portfolio: { portfolio_id: "p 1" } }));

    await expect(
      fetchPortfolioDetail("p 1", { knownAsOf: "2026-08-16" }),
    ).resolves.toEqual({ portfolio: { portfolio_id: "p 1" } });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain("/portfolios/p%201?known_as_of=2026-08-16");
  });

  it("sends create, update, and transfer mutations with the expected bodies", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => jsonResponse({ portfolio_id: "p1" }));

    await createPortfolio({ parentId: "root", name: "Brokerage" });
    let [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toContain("/portfolios");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      parent_id: "root",
      name: "Brokerage",
      purpose: null,
    });

    await updatePortfolio("p1", { name: "Renamed", purpose: "Tax" });
    [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(String(url)).toContain("/portfolios/p1");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({
      name: "Renamed",
      purpose: "Tax",
      parent_id: null,
    });

    await updatePortfolio("p1", {});
    const [, emptyPatch] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(JSON.parse(String(emptyPatch.body))).toEqual({
      name: null,
      purpose: null,
      parent_id: null,
    });

    const request = {
      asset_id: "asset-1",
      to_portfolio_id: "p2",
      quantity: "2.5",
      effective_date: "2026-01-02",
    };
    await transferPosition("p1", request);
    [url, init] = fetchMock.mock.calls[3] as [string, RequestInit];
    expect(String(url)).toContain("/portfolios/p1/transfers");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual(request);
  });

  it("uses the server error message and falls back when the error body is not JSON", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch");
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: { message: "Portfolio not found" } }, 404),
    );
    await expect(fetchPortfolioDetail("missing")).rejects.toThrow(
      "Portfolio not found",
    );

    fetchMock.mockResolvedValueOnce(
      new Response("not json", { status: 500 }),
    );
    await expect(fetchPortfolioTree()).rejects.toThrow(
      "Portfolio request failed with status 500",
    );
  });
});
