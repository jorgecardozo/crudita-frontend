import { NextRequest } from "next/server";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockedFunction,
  vi,
} from "vitest";

import { ApiError } from "@/lib/api-error";
import { exchangeCodeForToken } from "@/lib/auth/auth.service";
import { AUTH_COOKIE_NAME } from "@/lib/auth/cookie";
import { clearConfigCache } from "@/lib/config";
import { logger } from "@/lib/logger";

import { GET } from "./route";

// Mock the service so the route handler logic can be tested in isolation —
// the service itself is covered by auth.service.test.ts.
vi.mock("@/lib/auth/auth.service", () => ({
  exchangeCodeForToken: vi.fn(),
}));

// logger.ts never calls console.* directly (see its module doc). Mock it
// so tests don't trigger a real cloudwatch-logs.ts call (this Route
// Handler runs server-side, so a real logger.* call would go through the
// direct in-process path, not fetch).
vi.mock("@/lib/logger", () => ({
  logger: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    setDebug: vi.fn(),
  },
}));

const exchange = exchangeCodeForToken as MockedFunction<
  typeof exchangeCodeForToken
>;

function buildRequest(url: string): NextRequest {
  return new NextRequest(new URL(url));
}

function parseLocation(location: string | null): URL {
  if (!location) throw new Error("Expected a Location header on the response");
  return new URL(location);
}

beforeEach(() => {
  // Hermetic config: no agent, no REDIRECT_URI override, so absoluteUrl()
  // falls back to request.url unless a test explicitly stubs REDIRECT_URI.
  vi.stubEnv("DOCKER_URL", "");
  vi.stubEnv("REDIRECT_URI", "");
  clearConfigCache();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  clearConfigCache();
});

// ─── Code presence / format validation ───────────────────────────────────────

describe("GET /auth/callback — code validation", () => {
  it("redirects to /?error=missing_code when ?code is absent", async () => {
    const res = await GET(buildRequest("http://localhost/auth/callback"));
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.pathname).toBe("/");
    expect(loc.searchParams.get("error")).toBe("missing_code");
    expect(exchange).not.toHaveBeenCalled();
  });

  it("redirects to /?error=invalid_code when the code is too long", async () => {
    const longCode = "a".repeat(1500);
    const res = await GET(
      buildRequest(`http://localhost/auth/callback?code=${longCode}`),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.searchParams.get("error")).toBe("invalid_code");
    expect(exchange).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith("AUTH_CALLBACK_INVALID_CODE", {
      codeLength: longCode.length,
    });
  });

  it("redirects to /?error=invalid_code when the code contains forbidden characters", async () => {
    // The space character is intentionally URL-encoded so it survives URL
    // parsing but fails our character allow-list at validation time.
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=foo%20bar"),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.searchParams.get("error")).toBe("invalid_code");
    expect(exchange).not.toHaveBeenCalled();
  });

  it("accepts base64url-shaped codes (alphanumeric plus _, -, ., ~)", async () => {
    exchange.mockResolvedValue("id-token-value");
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=AbC_123-xyz.~"),
    );
    // No error redirect; should redirect to /supervisors.
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.pathname).toBe("/supervisors");
  });

  it("accepts a UUID-shaped Cognito-style code", async () => {
    exchange.mockResolvedValue("id-token-value");
    const res = await GET(
      buildRequest(
        "http://localhost/auth/callback?code=abc12345-1234-1234-1234-abcdef123456",
      ),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.pathname).toBe("/supervisors");
  });
});

// ─── Success path ────────────────────────────────────────────────────────────

describe("GET /auth/callback — success", () => {
  it("redirects to /supervisors with the auth cookie set on a 307", async () => {
    exchange.mockResolvedValue("id-token-value");
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=validcode"),
    );

    expect(res.status).toBe(307);
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.pathname).toBe("/supervisors");

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${AUTH_COOKIE_NAME}=id-token-value`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=lax");
    expect(setCookie).toContain("Path=/");
  });

  it("forwards the validated code to the service exactly once", async () => {
    exchange.mockResolvedValue("token");
    await GET(buildRequest("http://localhost/auth/callback?code=abc-123"));
    expect(exchange).toHaveBeenCalledTimes(1);
    expect(exchange).toHaveBeenCalledWith("abc-123");
  });
});

// ─── Redirect origin ─────────────────────────────────────────────────────────
//
// Regression coverage for the internal-EC2-hostname leak: request.url
// reflects whatever Host header actually reached this Next.js process. If
// a reverse proxy/load balancer in front of it doesn't forward the public
// Host, redirects built from request.url leak the internal hostname
// (e.g. ip-10-230-23-107.ec2.internal:3000) into the browser. Redirects
// must instead be rooted at the configured redirectUri when present.

describe("GET /auth/callback — redirect origin", () => {
  it("roots the success redirect at the configured redirectUri, not request.url", async () => {
    vi.stubEnv("REDIRECT_URI", "https://crudita-dev.consumer.ar.corp");
    exchange.mockResolvedValue("id-token-value");

    const res = await GET(
      buildRequest(
        "http://ip-10-230-23-107.ec2.internal:3000/auth/callback?code=validcode",
      ),
    );

    const loc = parseLocation(res.headers.get("location"));
    expect(loc.origin).toBe("https://crudita-dev.consumer.ar.corp");
    expect(loc.pathname).toBe("/supervisors");
  });

  it("roots the error redirect at the configured redirectUri, not request.url", async () => {
    vi.stubEnv("REDIRECT_URI", "https://crudita-dev.consumer.ar.corp");
    exchange.mockRejectedValue(new ApiError("bad code", 400));

    const res = await GET(
      buildRequest(
        "http://ip-10-230-23-107.ec2.internal:3000/auth/callback?code=validcode",
      ),
    );

    const loc = parseLocation(res.headers.get("location"));
    expect(loc.origin).toBe("https://crudita-dev.consumer.ar.corp");
    expect(loc.searchParams.get("error")).toBe("auth_failed");
  });

  it("falls back to request.url when redirectUri isn't configured", async () => {
    exchange.mockResolvedValue("id-token-value");

    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=validcode"),
    );

    const loc = parseLocation(res.headers.get("location"));
    expect(loc.origin).toBe("http://localhost");
  });
});

// ─── Error funneling ─────────────────────────────────────────────────────────

describe("GET /auth/callback — error funneling", () => {
  it("redirects to /?error=service_unavailable for retryable ApiError (status=0, timeout)", async () => {
    exchange.mockRejectedValue(new ApiError("timeout", 0));
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=validcode"),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.pathname).toBe("/");
    expect(loc.searchParams.get("error")).toBe("service_unavailable");
  });

  it("redirects to /?error=service_unavailable for retryable ApiError (5xx)", async () => {
    exchange.mockRejectedValue(new ApiError("upstream error", 503));
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=validcode"),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.searchParams.get("error")).toBe("service_unavailable");
  });

  it("redirects to /?error=auth_failed for non-retryable ApiError (4xx)", async () => {
    exchange.mockRejectedValue(new ApiError("bad code", 400));
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=validcode"),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.searchParams.get("error")).toBe("auth_failed");
    // 4xx is the service layer's responsibility to log; the route handler
    // does NOT double-log ApiError instances.
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("redirects to /?error=auth_failed for unexpected (non-ApiError) exceptions and logs them", async () => {
    exchange.mockRejectedValue(new Error("env var missing"));
    const res = await GET(
      buildRequest("http://localhost/auth/callback?code=validcode"),
    );
    const loc = parseLocation(res.headers.get("location"));
    expect(loc.searchParams.get("error")).toBe("auth_failed");
    expect(logger.error).toHaveBeenCalledWith(
      "AUTH_CALLBACK_UNEXPECTED_ERROR",
      {
        error: expect.any(Error),
      },
    );
  });
});
