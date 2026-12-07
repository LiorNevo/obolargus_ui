import { apiFetch } from "../http";
import { healthCheck } from "../client";

jest.mock("../http", () => ({ apiFetch: jest.fn() }));

const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

describe("healthCheck", () => {
  it("returns the decoded health payload", async () => {
    mockedFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "ok" }),
    } as Response);

    await expect(healthCheck()).resolves.toEqual({ status: "ok" });
    expect(mockedFetch).toHaveBeenCalledWith("/health", { signal: undefined });
  });

  it("throws with the status when the probe fails", async () => {
    mockedFetch.mockResolvedValueOnce({ ok: false, status: 503 } as Response);

    await expect(healthCheck()).rejects.toThrow(
      "health check failed with status 503",
    );
  });
});
