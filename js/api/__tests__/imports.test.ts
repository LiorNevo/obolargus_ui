import {
  approveAllImportRecords,
  commitImport,
  createImportSession,
  decideImportSubject,
  discardImport,
  downloadImportFile,
  fetchImportAdapters,
  fetchImportPreview,
  fetchImportSessions,
  saveImportMapping,
  scanWatchedFolder,
  setImportDestination,
  updateImportSource,
  uploadImportFiles,
} from "../imports";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("imports API", () => {
  afterEach(() => jest.restoreAllMocks());

  it("covers adapter, session, preview, scan, and mutation bindings", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        jsonResponse({ items: [], total: 0, limit: 50, offset: 0 }),
      );
    await fetchImportAdapters();
    await fetchImportSessions();
    fetchMock.mockImplementation(async () =>
      jsonResponse({ session: {}, files: [], records: [], exceptions: [], can_commit: true }),
    );
    await fetchImportPreview("session-1");
    fetchMock.mockImplementation(async () => jsonResponse({ id: "session-1" }));
    await createImportSession("upload", "schwab");
    fetchMock.mockImplementation(async () => jsonResponse({ status: "recorded" }));
    await decideImportSubject("session-1", "record", "record-1", "approve", "ok");
    await approveAllImportRecords("session-1");
    fetchMock.mockImplementation(async () => jsonResponse({ commit_id: "commit-1" }));
    await commitImport("session-1");
    fetchMock.mockImplementation(async () => jsonResponse({ status: "discarded" }));
    await discardImport("session-1");
    fetchMock.mockImplementation(async () => jsonResponse({ watched_folder: "/tmp" }));
    await updateImportSource("/tmp");
    fetchMock.mockImplementation(async () => jsonResponse({ sessions: [] }));
    await scanWatchedFolder();
    fetchMock.mockImplementation(async () =>
      jsonResponse({ session_id: "session-1", destination_portfolio_id: "p1" }),
    );
    await setImportDestination("session-1", "p1");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("downloads an import file and surfaces server errors", async () => {
    const blob = new Blob(["csv"]);
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      blob: async () => blob,
    } as Response);
    await expect(downloadImportFile("session-1", "file-1")).resolves.toBe(blob);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/imports/session-1/files/file-1/content",
    );

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: { message: "file not found" } }, 404),
    );
    await expect(downloadImportFile("session-1", "missing")).rejects.toThrow(
      "file not found",
    );

    fetchMock.mockResolvedValueOnce(
      new Response("plain failure", { status: 500 }),
    );
    await expect(downloadImportFile("session-1", "broken")).rejects.toThrow(
      "Import download failed with status 500",
    );
  });

  it("saves an allocation mapping for a staged record", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ status: "recorded" }));
    await expect(
      saveImportMapping("session-1", {
        source_type: "position",
        source_key: "investment_breakdown:2025-03-31:bxg:7 brew",
        target_entity_type: "portfolio",
        target_entity_id: "portfolio-1",
        share: "0.7",
      }),
    ).resolves.toEqual({ status: "recorded" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/imports/session-1/mappings");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("content-type")).toBe(
      "application/json",
    );
    expect(init?.body).toBe(
      JSON.stringify({
        source_type: "position",
        source_key: "investment_breakdown:2025-03-31:bxg:7 brew",
        target_entity_type: "portfolio",
        target_entity_id: "portfolio-1",
        share: "0.7",
      }),
    );
  });

  it("uploads files as multipart form data", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ session: {}, files: [] }));
    const file = new File(["a,b\n1,2"], "test.csv", { type: "text/csv" });
    await uploadImportFiles("session-1", [file]);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
  });

  it("throws the server error message", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: { message: "import storage is not configured" } }, 503),
    );
    await expect(createImportSession()).rejects.toThrow("import storage is not configured");
  });
});
