import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AUTH_CALLBACK_PATH } from "@/lib/auth/constants";
import { AUTH_COOKIE_NAME } from "@/lib/auth/cookie";
import { logger } from "@/lib/logger";
import { ROUTES } from "@/lib/routes";
import { proxy } from "./proxy";

// logger.ts never calls console.* directly (see its module doc) — mock
// it so tests don't trigger a real transport call (server-side calls
// cloudwatch-logs.ts directly; proxy.ts runs server-side).
vi.mock("@/lib/logger", () => ({
  logger: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    setDebug: vi.fn(),
  },
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Build a NextRequest for the proxy to inspect. NextRequest extends the
 * Web Fetch Request so we can pass URL + headers as for new Request(...).
 * Cookies are set via the special cookie header.
 */
function buildRequest(
  url: string,
  opts: { authCookie?: string } = {},
): NextRequest {
  const headers = new Headers();
  if (opts.authCookie !== undefined) {
    headers.set("cookie", `${AUTH_COOKIE_NAME}=${opts.authCookie}`);
  }
  return new NextRequest(new URL(url), { headers });
}

beforeEach(() => {
  // Deterministic baseline: production, no bypass, no service token. Use
  // vi.stubEnv rather than direct process.env assignment because
  // NODE_ENV is typed read-only by Node @types.
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ENABLE_DEV_BYPASS", "");
  vi.stubEnv("BACKEND_SERVICE_TOKEN", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// ─── Code interception on / ────────────────────────────────────────────────

describe("proxy — ?code on / forwarding", () => {
  it("redirects /?code=… to the callback handler", () => {
    const req = buildRequest("http://localhost/?code=abc123");
    const res = proxy(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe(AUTH_CALLBACK_PATH);
    expect(location.searchParams.get("code")).toBe("abc123");
  });

  it("does NOT intercept ?code=… on non-root paths (keeps active session safe)", () => {
    const req = buildRequest("http://localhost/supervisors?code=abc123", {
      authCookie: "valid-jwt",
    });
    const res = proxy(req);
    // The proxy should pass through, NOT redirect to /auth/callback.
    expect(res.headers.get("x-middleware-next")).toBeTruthy();
    const location = res.headers.get("location");
    expect(location).toBeNull();
  });
});

// ─── Callback path passthrough ───────────────────────────────────────────────

describe("proxy — /auth/callback passthrough", () => {
  it("allows /auth/callback through unauthenticated", () => {
    const req = buildRequest("http://localhost/auth/callback?code=abc123");
    const res = proxy(req);
    // NextResponse.next() carries the x-middleware-next header.
    expect(res.headers.get("x-middleware-next")).toBeTruthy();
  });
});

// ─── Dev bypass — triple-gate ────────────────────────────────────────────────

describe("proxy — dev bypass guard", () => {
  it("does NOT inject cookie when NODE_ENV=production even if ENABLE_DEV_BYPASS=true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "secret-service-token");

    const req = buildRequest("http://localhost/supervisors");
    const res = proxy(req);
    // Should redirect to home (unauthenticated, NOT the bypass).
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe(ROUTES.HOME);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("does NOT inject cookie when NODE_ENV=development but ENABLE_DEV_BYPASS is unset", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "secret-service-token");

    const req = buildRequest("http://localhost/supervisors");
    const res = proxy(req);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("does NOT inject cookie when ENABLE_DEV_BYPASS is anything other than the literal string 'true'", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "1"); // truthy in some languages but not the literal "true"
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "secret-service-token");

    const req = buildRequest("http://localhost/supervisors");
    const res = proxy(req);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("injects cookie when BOTH NODE_ENV != production AND ENABLE_DEV_BYPASS=true AND token is set", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "secret-service-token");

    const req = buildRequest("http://localhost/supervisors");
    const res = proxy(req);
    expect(res.headers.get("set-cookie")).toContain(
      `${AUTH_COOKIE_NAME}=secret-service-token`,
    );
    expect(logger.warn).toHaveBeenCalledWith("PROXY_DEV_BYPASS_INJECTED", {
      path: "/supervisors",
    });
  });

  it("does NOT inject cookie when the user already has an auth cookie", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "secret-service-token");

    const req = buildRequest("http://localhost/supervisors", {
      authCookie: "existing-jwt",
    });
    const res = proxy(req);
    // Should pass through (user already authenticated), no set-cookie header.
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("x-middleware-next")).toBeTruthy();
  });

  it("redirects bypass-injected requests from / to /supervisors", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_DEV_BYPASS", "true");
    vi.stubEnv("BACKEND_SERVICE_TOKEN", "secret-service-token");

    const req = buildRequest("http://localhost/");
    const res = proxy(req);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe(ROUTES.SUPERVISORS);
  });
});

// ─── Auth gating for non-bypass requests ─────────────────────────────────────

describe("proxy — auth gating", () => {
  it("allows unauthenticated requests to / to render the waiting page", () => {
    const req = buildRequest("http://localhost/");
    const res = proxy(req);
    expect(res.headers.get("x-middleware-next")).toBeTruthy();
  });

  it("redirects unauthenticated requests to protected routes back to /", () => {
    const req = buildRequest("http://localhost/supervisors");
    const res = proxy(req);
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe(ROUTES.HOME);
  });

  it("allows authenticated requests through", () => {
    const req = buildRequest("http://localhost/supervisors", {
      authCookie: "valid-jwt",
    });
    const res = proxy(req);
    expect(res.headers.get("x-middleware-next")).toBeTruthy();
  });
});
