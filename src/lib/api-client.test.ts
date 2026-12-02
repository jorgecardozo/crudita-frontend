import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  type MockedFunction,
  vi,
} from "vitest";

import { getAuthToken } from "./auth/session";
import { logger } from "./logger";

vi.mock("./auth/session", () => ({
  getAuthToken: vi.fn(),
}));

// next/headers's headers() reads the incoming request's headers — used
// to pick up an optional X-Correlation-Id a caller (e.g. a Cypress test)
// may have set (LUP-2133). Defaults to no headers; individual tests override
// with headersMock.mockResolvedValueOnce(...) to simulate one being present.
const headersMock = vi.hoisted(() => vi.fn(async () => new Headers()));
vi.mock("next/headers", () => ({ headers: headersMock }));

// resolveBackend reads the base URL + api key from runtime config. Mock it so
// the client is exercised in isolation (no AppConfig/env resolution) and its own
// logger calls are the only ones the logging assertions below observe.
vi.mock("./config", () => ({
  getConfig: vi.fn(async () => ({
    backendApiUrl: "https://api.example.com/v1",
    apiKey: "test-key",
    applicationCode: "CRUDITA",
    flags: {},
    debug: false,
  })),
}));

// Fully mock the logger so its methods are inspectable vi.fns. vi.hoisted keeps
// the SAME mock object across vi.resetModules(), so the instance api-client
// captures on each dynamic re-import is exactly the one asserted on below.
const loggerMock = vi.hoisted(() => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  setDebug: vi.fn(),
}));
vi.mock("./logger", async (importOriginal) => {
  // Keep the real formatLog (pure function, safe to exercise) while
  // mocking logger itself so its calls are inspectable `vi.fn()`s.
  const actual = await importOriginal<typeof import("./logger")>();
  return { ...actual, logger: loggerMock };
});

const mockedGetAuthToken = getAuthToken as MockedFunction<typeof getAuthToken>;

let fetchMock: Mock;

async function loadClient() {
  return import("./api-client");
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ENABLE_DEV_BYPASS", "");
  vi.stubEnv("BACKEND_SERVICE_TOKEN", "");

  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  headersMock.mockReset().mockResolvedValue(new Headers());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ─── Auth token resolution ───────────────────────────────────────────────────

describe("apiClient — token resolution", () => {
  it("uses the cookie token in the Authorization header when one is present", async () => {
    mockedGetAuthToken.mockResolvedValue("cookie-jwt");
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const { apiClient } = await loadClient();
    await apiClient("/health");

    const [, init] = fetchMock.mock.calls[0];
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer cookie-jwt");
    expect(headers["X-Api-Key"]).toBe("test-key");
  });

  it("falls back to BACKEND_SERVICE_TOKEN when dev bypass is fully enabled and no cookie is present", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "service-jwt");
    mockedGetAuthToken.mockResolvedValue(undefined);
    fetchMock.mockResolvedValue(
      new Response("{}", {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const { apiClient } = await loadClient();
    await apiClient("/health");

    const [, init] = fetchMock.mock.calls[0];
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer service-jwt");
    expect(logger.warn).toHaveBeenCalledWith("API_CLIENT_DEV_BYPASS_USED");
  });

  it("does NOT use the service token when NODE_ENV=production (even if other flags are set)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "service-jwt");
    mockedGetAuthToken.mockResolvedValue(undefined);

    const { apiClient } = await loadClient();
    await expect(apiClient("/health")).rejects.toThrow(
      /Authentication required/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does NOT use the service token when ENABLE_DEV_BYPASS is not exactly the string 'true'", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "1");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "service-jwt");
    mockedGetAuthToken.mockResolvedValue(undefined);

    const { apiClient } = await loadClient();
    await expect(apiClient("/health")).rejects.toThrow(
      /Authentication required/,
    );
  });

  it("does NOT use the service token when ENABLE_DEV_BYPASS is unset (default-deny)", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "service-jwt");
    mockedGetAuthToken.mockResolvedValue(undefined);

    const { apiClient } = await loadClient();
    await expect(apiClient("/health")).rejects.toThrow(
      /Authentication required/,
    );
  });

  it("throws when no cookie and no service token are available", async () => {
    mockedGetAuthToken.mockResolvedValue(undefined);
    const { apiClient } = await loadClient();
    await expect(apiClient("/health")).rejects.toThrow(
      /Authentication required/,
    );
  });

  // LUP-2133: resolving the token/backend config happens BEFORE the fetch
  // call — without this, a whole class of failures (no auth cookie, AppConfig
  // agent unreachable) would throw silently, never reaching logRequestOutcome,
  // making it look like the client never even attempted the call.
  it("logs API_REQUEST_FAILED when the auth token cannot be resolved, without ever calling fetch", async () => {
    mockedGetAuthToken.mockResolvedValue(undefined);
    const { apiClient } = await loadClient();

    await expect(apiClient("/officers")).rejects.toThrow(
      /Authentication required/,
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledTimes(1);
    const [event, data] = (logger.error as Mock).mock.calls[0];
    expect(event).toBe("API_REQUEST_FAILED");
    expect(data).toMatchObject({
      method: "GET",
      endpoint: "/officers",
      error: expect.stringContaining("Authentication required"),
    });
  });
});

// ─── Response handling ───────────────────────────────────────────────────────

describe("apiClient — response handling", () => {
  beforeEach(() => {
    mockedGetAuthToken.mockResolvedValue("cookie-jwt");
  });

  it("returns the parsed JSON body on 200", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ id: 1, name: "alice" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const { apiClient } = await loadClient();
    const result = await apiClient<{ id: number; name: string }>("/users/1");
    expect(result).toEqual({ id: 1, name: "alice" });
  });

  it("returns undefined for 204 No Content", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const { apiClient } = await loadClient();
    const result = await apiClient("/users/1");
    expect(result).toBeUndefined();
  });

  it("throws ApiError with the parsed message field from a JSON error body", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "User not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      }),
    );
    const { apiClient, ApiError } = await loadClient();
    await expect(apiClient("/users/999")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "User not found",
    });
    // Sanity: the re-exported ApiError is still constructible.
    expect(new ApiError("x", 500).status).toBe(500);
  });

  it("falls back to the raw body when the error body is not JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response("plain text failure", {
        status: 500,
        headers: { "content-type": "text/plain" },
      }),
    );
    const { apiClient } = await loadClient();
    await expect(apiClient("/health")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "plain text failure",
    });
  });

  it("prefers Message (capitalized) over message for backends that use PascalCase", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ Message: "Capitalized message", message: "lower" }),
        { status: 400, headers: { "content-type": "application/json" } },
      ),
    );
    const { apiClient } = await loadClient();
    await expect(apiClient("/x")).rejects.toMatchObject({
      message: "Capitalized message",
    });
  });
});

// ─── Request construction ────────────────────────────────────────────────────

describe("apiClient — request construction", () => {
  beforeEach(() => {
    mockedGetAuthToken.mockResolvedValue("cookie-jwt");
    fetchMock.mockResolvedValue(
      new Response("{}", {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
  });

  it("defaults to GET and omits the body", async () => {
    const { apiClient } = await loadClient();
    await apiClient("/items");
    const [calledUrl, init] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe("https://api.example.com/v1/items");
    expect((init as RequestInit).method).toBe("GET");
    expect((init as RequestInit).body).toBeUndefined();
  });

  it("serializes a POST body as JSON and sets Content-Type", async () => {
    const { apiClient } = await loadClient();
    await apiClient("/items", { method: "POST", body: { name: "x" } });
    const [, init] = fetchMock.mock.calls[0];
    expect((init as RequestInit).method).toBe("POST");
    expect((init as RequestInit).body).toBe(JSON.stringify({ name: "x" }));
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("propagates Next.js cache tags + revalidate options to the fetch", async () => {
    const { apiClient } = await loadClient();
    await apiClient("/items", { tags: ["items"], revalidate: 60 });
    const [, init] = fetchMock.mock.calls[0];
    expect((init as RequestInit & { next?: unknown }).next).toEqual({
      tags: ["items"],
      revalidate: 60,
    });
  });

  it("logs method + URL + status + duration on non-GET requests", async () => {
    const { apiClient } = await loadClient();
    await apiClient("/items/1", { method: "DELETE" });
    expect(logger.info).toHaveBeenCalledTimes(1);
    const [event, data] = (logger.info as Mock).mock.calls[0];
    expect(event).toBe("API_RESPONSE_SUCCESS");
    expect(data).toMatchObject({
      method: "DELETE",
      endpoint: "/items/1",
      status: 200,
    });
    expect(typeof data.durationMs).toBe("number");
  });

  it("also logs GETs (LUP-2133 — successful GETs were previously silent)", async () => {
    const { apiClient } = await loadClient();
    await apiClient("/points-of-sale");
    expect(logger.info).toHaveBeenCalledTimes(1);
    const [event, data] = (logger.info as Mock).mock.calls[0];
    expect(event).toBe("API_RESPONSE_SUCCESS");
    expect(data).toMatchObject({
      method: "GET",
      endpoint: "/points-of-sale",
      status: 200,
    });
  });

  // LUP-2133: Next.js's own Data Cache can serve the SAME response twice
  // within its revalidate window (once for a <Link> prefetch, once for
  // the real navigation) — same backend response replayed, not a second
  // network round-trip, so it carries the same traceId. Only the first
  // should be logged.
  it("logs only once when the same (method, endpoint, traceId) repeats — a Data Cache replay, not a new call", async () => {
    const buildResponse = () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "x-amzn-requestid": "req-same-123",
        },
      });
    fetchMock
      .mockResolvedValueOnce(buildResponse())
      .mockResolvedValueOnce(buildResponse());
    const { apiClient } = await loadClient();

    await apiClient("/points-of-sale");
    await apiClient("/points-of-sale");

    expect(logger.info).toHaveBeenCalledTimes(1);
  });

  it("logs every call when there is no traceId to dedupe against", async () => {
    const buildResponse = () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    fetchMock
      .mockResolvedValueOnce(buildResponse())
      .mockResolvedValueOnce(buildResponse());
    const { apiClient } = await loadClient();

    await apiClient("/points-of-sale");
    await apiClient("/points-of-sale");

    expect(logger.info).toHaveBeenCalledTimes(2);
  });

  it("still logs a genuinely different traceId for the same endpoint", async () => {
    const { apiClient } = await loadClient();

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "x-amzn-requestid": "req-a" },
      }),
    );
    await apiClient("/points-of-sale");

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "x-amzn-requestid": "req-b" },
      }),
    );
    await apiClient("/points-of-sale");

    expect(logger.info).toHaveBeenCalledTimes(2);
  });

  // LUP-2133: the browser's Network tab never shows the real backend
  // endpoint in this Server Components app — only Next.js's own internal
  // RSC navigation requests. An external caller (e.g. a Cypress test using
  // cy.intercept() to tag every request it triggers with a header) needs
  // a way to later find the matching backend calls in CloudWatch.
  it("includes correlationId from the X-Correlation-Id request header when present", async () => {
    headersMock.mockResolvedValueOnce(
      new Headers({ "x-correlation-id": "cypress-test-42" }),
    );
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const { apiClient } = await loadClient();

    await apiClient("/points-of-sale");

    const [, data] = (logger.info as Mock).mock.calls[0];
    expect(data.correlationId).toBe("cypress-test-42");
  });

  it("omits correlationId when no X-Correlation-Id header was sent", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const { apiClient } = await loadClient();

    await apiClient("/points-of-sale");

    const [, data] = (logger.info as Mock).mock.calls[0];
    expect(data.correlationId).toBeUndefined();
  });

  it("still logs normally when reading headers() throws (e.g. outside a request context)", async () => {
    headersMock.mockRejectedValueOnce(new Error("no request context"));
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const { apiClient } = await loadClient();

    await expect(apiClient("/points-of-sale")).resolves.toMatchObject({
      ok: true,
    });
    const [, data] = (logger.info as Mock).mock.calls[0];
    expect(data.correlationId).toBeUndefined();
  });
});

// ─── Structured logging (LUP-2133) ──────────────────────────────────────────

describe("apiClient — structured logging", () => {
  beforeEach(() => {
    mockedGetAuthToken.mockResolvedValue("cookie-jwt");
  });

  it("logs status 500 + trace_id from x-amzn-requestid on backend errors", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "boom" }), {
        status: 500,
        headers: {
          "content-type": "application/json",
          "x-amzn-requestid": "req-123",
        },
      }),
    );
    const { apiClient } = await loadClient();
    await expect(apiClient("/officers")).rejects.toMatchObject({
      status: 500,
    });
    expect(logger.error).toHaveBeenCalledTimes(1);
    const [event, data] = (logger.error as Mock).mock.calls[0];
    expect(event).toBe("API_RESPONSE_ERROR");
    expect(data).toMatchObject({
      method: "GET",
      endpoint: "/officers",
      status: 500,
      traceId: "req-123",
    });
  });

  it("never logs the Authorization/X-Api-Key headers or raw token/apiKey values", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const { apiClient } = await loadClient();
    await apiClient("/officers", {
      method: "POST",
      body: { name: "x", password: "super-secret", token: "abc.def.ghi" },
    });
    const [, data] = (logger.info as Mock).mock.calls[0];
    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain("super-secret");
    expect(serialized).not.toContain("abc.def.ghi");
    expect(serialized).not.toContain("cookie-jwt");
    expect(serialized).not.toContain("test-key");
    expect(JSON.parse(data.payload)).toMatchObject({
      name: "x",
      password: "*",
      token: "*",
    });
  });

  it("logs a network/timeout failure without a status code", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));
    const { apiClient } = await loadClient();
    await expect(apiClient("/officers")).rejects.toThrow("network down");
    expect(logger.error).toHaveBeenCalledTimes(1);
    const [event, data] = (logger.error as Mock).mock.calls[0];
    expect(event).toBe("API_REQUEST_FAILED");
    expect(data).toMatchObject({
      method: "GET",
      endpoint: "/officers",
      error: "network down",
    });
  });
});

// ─── apiClientMultipart ──────────────────────────────────────────────────────

describe("apiClientMultipart", () => {
  beforeEach(() => {
    mockedGetAuthToken.mockResolvedValue("cookie-jwt");
  });

  it("sends FormData, Authorization, and X-Api-Key but NO Content-Type", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ uploaded: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const form = new FormData();
    form.append("file", new Blob(["data"]), "x.txt");

    const { apiClientMultipart } = await loadClient();
    const result = await apiClientMultipart<{ uploaded: boolean }>(
      "/upload",
      form,
    );
    expect(result).toEqual({ uploaded: true });

    const [, init] = fetchMock.mock.calls[0];
    expect((init as RequestInit).body).toBe(form);
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer cookie-jwt");
    expect(headers["X-Api-Key"]).toBe("test-key");
    // Letting fetch set Content-Type itself is critical for multipart so the
    // boundary parameter gets generated correctly.
    expect(headers["Content-Type"]).toBeUndefined();
  });

  it("throws ApiError on non-OK", async () => {
    fetchMock.mockResolvedValue(
      new Response("file too large", { status: 413 }),
    );
    const { apiClientMultipart } = await loadClient();
    await expect(
      apiClientMultipart("/upload", new FormData()),
    ).rejects.toMatchObject({ name: "ApiError", status: 413 });
  });
});
