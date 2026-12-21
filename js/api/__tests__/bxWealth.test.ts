import {
  approveBxWealthDataset,
  BxWealthApiError,
  decideBxWealthSubject,
  fetchBxWealthDataset,
  fetchBxWealthDatasets,
  fetchBxWealthDocumentContent,
  fetchBxWealthDocumentPreview,
  fetchBxWealthDocuments,
  fetchBxWealthHierarchy,
  fetchBxWealthMigrations,
  fetchBxWealthPortfolio,
  fetchBxWealthRun,
  fetchBxWealthStatus,
  fetchBxWealthTax,
  startBxWealthImport,
  transferPosition,
} from "../bxWealth";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("BX Wealth API", () => {
  afterEach(() => jest.restoreAllMocks());

  it("covers every read and write binding", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => jsonResponse({ items: [] }));
    await fetchBxWealthStatus();
    await fetchBxWealthHierarchy();
    await fetchBxWealthPortfolio("portfolio-1");
    await fetchBxWealthDocuments();
    await fetchBxWealthDocumentContent("doc-1");
    await fetchBxWealthDocumentPreview("doc-1", {
      sheet: 0,
      offset: 0,
      limit: 200,
    });
    await fetchBxWealthTax();
    await fetchBxWealthDatasets();
    await fetchBxWealthDataset("dataset-1");
    await fetchBxWealthRun("run-1");
    await fetchBxWealthMigrations();
    fetchMock.mockImplementation(async () => jsonResponse({ run_id: "run-1" }));
    await startBxWealthImport("BX Wealth");
    fetchMock.mockImplementation(async () =>
      jsonResponse({
        dataset: { id: "dataset-1" },
        migration_command: "generate",
      }),
    );
    await approveBxWealthDataset("dataset-1", 3);
    fetchMock.mockImplementation(async () => jsonResponse({ status: "recorded" }));
    await decideBxWealthSubject("dataset-1", {
      subject_type: "portfolio",
      subject_key: "portfolio:1",
      decision: "defer",
      reason: "waiting",
    });
    const calls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(calls).toEqual(
      expect.arrayContaining([
        expect.stringContaining("/bx-wealth/status"),
        expect.stringContaining("/bx-wealth/portfolios/portfolio-1"),
        expect.stringContaining("/bx-wealth/documents/doc-1/content"),
        expect.stringContaining(
          "/bx-wealth/documents/doc-1/preview?sheet=0&offset=0&limit=200",
        ),
        expect.stringContaining("/bx-wealth/datasets/dataset-1/approve"),
        expect.stringContaining("/bx-wealth/datasets/dataset-1/decisions"),
      ]),
    );
    const approveCall = fetchMock.mock.calls.find((call) =>
      String(call[0]).includes("/approve"),
    );
    expect(approveCall?.[1]?.body).toBe(JSON.stringify({ expected_version: 3 }));
  });

  it("preserves the server status and code", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "conflict",
            message: "dataset is now version 4; expected version 3",
          },
        },
        409,
      ),
    );
    await expect(fetchBxWealthStatus()).rejects.toMatchObject({
      name: "BxWealthApiError",
      status: 409,
      code: "conflict",
      message: "dataset is now version 4; expected version 3",
    });
  });

  it("classifies verification failures", async () => {
    jest.spyOn(globalThis, "fetch").mockImplementation(async () =>
      jsonResponse(
        {
          error: {
            code: "verification_failed",
            message: "1 reconciliation and 1 blocking exception(s) remain",
          },
        },
        422,
      ),
    );
    await expect(fetchBxWealthStatus()).rejects.toBeInstanceOf(
      BxWealthApiError,
    );
    await expect(fetchBxWealthStatus()).rejects.toMatchObject({
      status: 422,
      code: "verification_failed",
    });
  });

  it("moves a position or part of one between portfolios", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ event_id: "event-1" }));
    await expect(
      transferPosition("source-1", {
        asset_id: "asset-1",
        to_portfolio_id: "target-1",
        quantity: "0.5",
        effective_date: "2026-03-01",
      }),
    ).resolves.toEqual({ event_id: "event-1" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/portfolios/source-1/transfers");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("content-type")).toBe(
      "application/json",
    );
    expect(init?.body).toBe(
      JSON.stringify({
        asset_id: "asset-1",
        to_portfolio_id: "target-1",
        quantity: "0.5",
        effective_date: "2026-03-01",
      }),
    );
  });

  it("falls back to the status message when the body is not JSON", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("nope", { status: 502 }));
    await expect(fetchBxWealthStatus()).rejects.toThrow(
      "BX Wealth request failed with status 502",
    );
  });
});
