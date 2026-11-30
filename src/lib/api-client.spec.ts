import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./auth/session", () => ({
  getAuthToken: vi.fn(async () => "test-token"),
}));

vi.mock("./config", () => ({
  getConfig: vi.fn(async () => ({
    backendApiUrl: "http://backend/api/v1",
    apiKey: "test-key",
    applicationCode: "CRUDITA",
    application: "CRUDITA",
    flags: {},
    debug: false,
  })),
}));

// logger.ts never calls console.* directly (see its module doc). Mock
// logger here so a real call doesn't trigger a real cloudwatch-logs.ts
// call as a side effect of these tests. Keep the real formatLog (pure
// function).
vi.mock("./logger", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./logger")>();
  return {
    ...actual,
    logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
  };
});

import { ApiError, apiClient } from "./api-client";
import { getConfig } from "./config";

function mockFetch(
  response: Partial<Response> & { jsonBody?: unknown; textBody?: string },
) {
  const fetchMock = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      ({
        ok: response.ok ?? true,
        status: response.status ?? 200,
        headers: response.headers ?? new Headers(),
        json: async () => response.jsonBody,
        text: async () => response.textBody ?? "",
      }) as unknown as Response,
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiClient", () => {
  it("builds the URL from getConfig().backendApiUrl and sets X-Api-Key + Bearer token", async () => {
    const fetchMock = mockFetch({ ok: true, status: 200, jsonBody: { id: 1 } });

    const result = await apiClient<{ id: number }>("/officers");

    expect(result).toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://backend/api/v1/officers");
    const headers = init.headers as Record<string, string>;
    expect(headers["X-Api-Key"]).toBe("test-key");
    expect(headers.Authorization).toBe("Bearer test-token");
  });

  it("returns undefined on 204 No Content", async () => {
    mockFetch({ ok: true, status: 204 });

    const result = await apiClient("/officers/1", { method: "DELETE" });

    expect(result).toBeUndefined();
  });

  it("throws ApiError with the parsed backend message on non-OK responses", async () => {
    mockFetch({
      ok: false,
      status: 403,
      textBody: JSON.stringify({ message: "No autorizado" }),
    });

    await expect(apiClient("/officers")).rejects.toMatchObject({
      name: "ApiError",
      status: 403,
      message: "No autorizado",
    });
  });

  it("exposes status helpers on ApiError", () => {
    const err = new ApiError("nope", 404);
    expect(err.isNotFound).toBe(true);
    expect(err.isUnauthorized).toBe(false);
  });

  it("throws a clear ApiError (503) instead of hitting fetch when backendApiUrl is empty", async () => {
    vi.mocked(getConfig).mockResolvedValueOnce({
      backendApiUrl: "",
      apiKey: "",
      applicationCode: "CRUDITA",
      application: "CRUDITA",
      flags: {},
      debug: false,
      mockMode: false,
    });
    const fetchMock = mockFetch({ ok: true, status: 200 });

    await expect(apiClient("/officers")).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
    });
    // Never issued a request to a relative URL.
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
