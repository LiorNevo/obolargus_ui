import {
  approveBxWealthDataset,
  decideBxWealthSubject,
  fetchBxWealthDataset,
  fetchBxWealthDatasets,
  fetchBxWealthDocuments,
  fetchBxWealthHierarchy,
  fetchBxWealthMigrations,
  fetchBxWealthPortfolio,
  fetchBxWealthRun,
  fetchBxWealthStatus,
  fetchBxWealthTax,
  startBxWealthImport,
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
    await fetchBxWealthTax();
    await fetchBxWealthDatasets();
    await fetchBxWealthDataset("dataset-1");
    await fetchBxWealthRun("run-1");
    await fetchBxWealthMigrations();
    fetchMock.mockImplementation(async () => jsonResponse({ run_id: "run-1" }));
    await startBxWealthImport("BX Wealth");
    fetchMock.mockImplementation(async () =>
      jsonResponse({ dataset: { id: "dataset-1" }, migration_command: "generate" }),
    );
    await approveBxWealthDataset("dataset-1");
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
        expect.stringContaining("/bx-wealth/datasets/dataset-1/approve"),
        expect.stringContaining("/bx-wealth/datasets/dataset-1/decisions"),
      ]),
    );
  });

  it("throws the server error message", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: { message: "dataset is not approved" } }, 409),
    );
    await expect(fetchBxWealthStatus()).rejects.toThrow("dataset is not approved");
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
