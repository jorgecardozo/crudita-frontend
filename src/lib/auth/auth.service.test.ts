import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";

// NOTE: do NOT statically import ApiError here. vi.resetModules() between
// tests creates fresh module instances of @/lib/auth/auth.service and
// transitively of @/lib/api-error, so the class from a static import here
// would not match the one thrown by the dynamically-imported service —
// instanceof checks would fail with structurally identical errors. Match
// on { name: "ApiError", status: ... } instead.

// logger.ts never calls console.* directly (see its module doc). Mock it
// here so (a) a real logger.* call from this server-side code doesn't
// trigger a real cloudwatch-logs.ts call as a side effect, and (b) it
// doesn't pollute fetchMock below, which is a global fetch stub used for
// the LUPITA exchange call itself.
const loggerMock = vi.hoisted(() => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  setDebug: vi.fn(),
}));
vi.mock("@/lib/logger", () => ({ logger: loggerMock }));

// ─── Test helpers ────────────────────────────────────────────────────────────

/**
 * getConfig() (imported transitively via auth.service) caches its result
 * in-process. Each test needs a clean module import after stubbing env vars,
 * so we use vi.resetModules() + dynamic await import(...) instead of a
 * top-level static import.
 */
async function loadService() {
  return import("./auth.service");
}

function buildJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function buildTextResponse(
  body: string,
  status = 200,
  contentType = "text/html",
): Response {
  return new Response(body, {
    status,
    headers: { "content-type": contentType },
  });
}

const VALID_RESPONSE_BODY = {
  application_code: "crudita",
  access_token: "access_xyz",
  id_token: "id_token_xyz",
  refresh_token: null,
};

let fetchMock: Mock;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("LUPITA_API_URL", "https://lupita.example/api/v1");
  vi.stubEnv("BACKEND_API_KEY", "key_secret");
  vi.stubEnv("BACKEND_APPLICATION_CODE", "crudita");
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// ─── config validation ────────────────────────────────────────────────────────
//
// These three values now come from getConfig() (env var -> AppConfig ->
// default) instead of raw process.env, so the exchange no longer fails in
// environments that provision them only through the AppConfig agent.

describe("exchangeCodeForToken — config validation", () => {
  it("throws when LUPITA_API_URL is missing (no default in config)", async () => {
    vi.stubEnv("LUPITA_API_URL", "");
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("some-code")).rejects.toThrow(
      /Missing required config: LUPITA_API_URL/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws when BACKEND_API_KEY is missing (no default in config)", async () => {
    vi.stubEnv("BACKEND_API_KEY", "");
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("some-code")).rejects.toThrow(
      /Missing required config: BACKEND_API_KEY/,
    );
  });

  it('falls back to the "CRUDITA" default when BACKEND_APPLICATION_CODE is missing', async () => {
    // Unlike LUPITA_API_URL/BACKEND_API_KEY, config.ts defaults applicationCode
    // to "CRUDITA" — so an empty env var should NOT throw, it should resolve
    // to the default and let the request go through.
    vi.stubEnv("BACKEND_APPLICATION_CODE", "");
    fetchMock.mockResolvedValue(buildJsonResponse(VALID_RESPONSE_BODY));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("some-code")).resolves.toBe(
      "id_token_xyz",
    );
    const [calledUrl] = fetchMock.mock.calls[0];
    expect(calledUrl).toContain("applicationCode=CRUDITA");
  });
});

// ─── Happy path ──────────────────────────────────────────────────────────────

describe("exchangeCodeForToken — happy path", () => {
  it("returns id_token on 200 OK with valid JSON", async () => {
    fetchMock.mockResolvedValue(buildJsonResponse(VALID_RESPONSE_BODY));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("authcode-123")).resolves.toBe(
      "id_token_xyz",
    );
  });

  it("POSTs to the LUPITA endpoint with code + applicationCode as query params", async () => {
    fetchMock.mockResolvedValue(buildJsonResponse(VALID_RESPONSE_BODY));
    const { exchangeCodeForToken } = await loadService();
    await exchangeCodeForToken("authcode-123");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe(
      "https://lupita.example/api/v1/auth/token/exchange?code=authcode-123&applicationCode=crudita",
    );
    expect(calledInit).toMatchObject({
      method: "POST",
      cache: "no-store",
    });
    expect((calledInit as RequestInit).headers).toEqual({
      "X-Api-Key": "key_secret",
    });
    expect((calledInit as RequestInit).signal).toBeDefined();
  });

  it("logs metadata but never the JWT itself", async () => {
    fetchMock.mockResolvedValue(buildJsonResponse(VALID_RESPONSE_BODY));
    const { exchangeCodeForToken } = await loadService();
    await exchangeCodeForToken("authcode-123");

    expect(loggerMock.info).toHaveBeenCalledTimes(1);
    const [event, data] = loggerMock.info.mock.calls[0];
    expect(event).toBe("AUTH_TOKEN_EXCHANGE_SUCCESS");
    expect(data).toMatchObject({
      applicationCode: "crudita",
      idTokenLength: VALID_RESPONSE_BODY.id_token.length,
      hasRefreshToken: false,
    });
    expect(JSON.stringify(data)).not.toContain("id_token_xyz");
  });

  it("masks the code in logged URLs", async () => {
    // Force an error path so the safeUrl is logged.
    fetchMock.mockResolvedValue(buildTextResponse("nope", 500));
    const { exchangeCodeForToken } = await loadService();

    // Match on shape rather than toBeInstanceOf — the ApiError thrown
    // through the dynamically-imported service comes from a different module
    // instance than the statically-imported one in this file, so they fail
    // an instanceof check despite being structurally identical.
    await expect(
      exchangeCodeForToken("verylongauthcode12345"),
    ).rejects.toMatchObject({ name: "ApiError", status: 500 });

    const [event, data] = loggerMock.error.mock.calls[0];
    expect(event).toBe("AUTH_TOKEN_EXCHANGE_FAILED");
    expect(data.url).toContain("code=very...2345");
    expect(data.url).not.toContain("verylongauthcode12345");
  });
});

// ─── HTTP error path ─────────────────────────────────────────────────────────

describe("exchangeCodeForToken — HTTP errors", () => {
  it("throws ApiError(401) on 4xx and does NOT retry", async () => {
    fetchMock.mockResolvedValue(buildTextResponse("invalid code", 401));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws ApiError(500) on 5xx and does NOT retry (single-use code safety)", async () => {
    fetchMock.mockResolvedValue(buildTextResponse("oh no", 500));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("truncates long response bodies in error logs (≤ 200 chars + suffix)", async () => {
    const huge = "x".repeat(1500);
    fetchMock.mockResolvedValue(buildTextResponse(huge, 500));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
    });

    const [event, data] = loggerMock.error.mock.calls[0];
    expect(event).toBe("AUTH_TOKEN_EXCHANGE_FAILED");
    expect(data.response).toContain("[truncated");
    // Total logged response length must be far less than the raw body length.
    expect(data.response.length).toBeLessThan(huge.length);
  });
});

// ─── Network / timeout (status=0) ────────────────────────────────────────────

describe("exchangeCodeForToken — network errors", () => {
  it("wraps AbortError as ApiError(status=0) so callers see it as retryable", async () => {
    const abortError = Object.assign(new Error("aborted"), {
      name: "AbortError",
    });
    fetchMock.mockRejectedValue(abortError);

    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
  });

  it("wraps generic network errors (DNS, ECONNREFUSED) as ApiError(status=0)", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED 127.0.0.1:443"));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
  });

  it("wraps res.text() failures as ApiError(status=0)", async () => {
    // Build a response whose text() throws.
    const badResponse = {
      ok: true,
      status: 200,
      statusText: "OK",
      headers: new Headers({ "content-type": "application/json" }),
      text: vi.fn().mockRejectedValue(new Error("stream cut")),
    } as unknown as Response;
    fetchMock.mockResolvedValue(badResponse);

    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
  });
});

// ─── Content-Type guard ──────────────────────────────────────────────────────

describe("exchangeCodeForToken — content-type guard", () => {
  it("rejects 200 OK with a non-JSON body as ApiError(status=0)", async () => {
    fetchMock.mockResolvedValue(
      buildTextResponse(
        "<html><body>maintenance</body></html>",
        200,
        "text/html",
      ),
    );
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
  });

  it("accepts content-type with charset suffix", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(VALID_RESPONSE_BODY), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
      }),
    );
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).resolves.toBe("id_token_xyz");
  });
});

// ─── Response shape validation ───────────────────────────────────────────────

describe("exchangeCodeForToken — response shape", () => {
  it("throws Error (not ApiError) when body is valid JSON but missing id_token", async () => {
    fetchMock.mockResolvedValue(
      buildJsonResponse({ ...VALID_RESPONSE_BODY, id_token: undefined }),
    );
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toThrow(
      /missing 'id_token'/,
    );
  });

  it("throws Error when body is malformed JSON despite content-type=json", async () => {
    fetchMock.mockResolvedValue(
      new Response("{not json", {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toThrow(
      /not valid JSON/,
    );
  });
});

// ─── No-retry policy ─────────────────────────────────────────────────────────
//
// The retry loop was removed deliberately — see the Retry policy: NONE block
// in the service. These tests pin that single-attempt behavior so a future
// re-introduction of retries doesn't slip through unnoticed.

describe("exchangeCodeForToken — single-attempt policy", () => {
  it("does NOT retry on network errors (fails fast — only one fetch call)", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does NOT retry on timeouts", async () => {
    fetchMock.mockRejectedValue(
      Object.assign(new Error("aborted"), { name: "AbortError" }),
    );
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does NOT retry on 5xx responses (single-use code safety)", async () => {
    fetchMock.mockResolvedValue(buildTextResponse("server down", 503));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does NOT retry on 4xx responses", async () => {
    fetchMock.mockResolvedValue(buildTextResponse("nope", 400));
    const { exchangeCodeForToken } = await loadService();
    await expect(exchangeCodeForToken("code")).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
