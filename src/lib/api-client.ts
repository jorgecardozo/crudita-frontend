// Aliased: this file already uses headers as the local variable name for
// the outgoing fetch request's own headers in every function below.
import { headers as nextHeaders } from "next/headers";
import { ApiError } from "./api-error";
import { getAuthToken } from "./auth/session";
import { getConfig } from "./config";
import { logger } from "./logger";
import { MockNotFoundError, routeMockRequest } from "./mock-router";

// Re-exported so existing consumers (e.g. action-utils.ts) keep working
// without having to update their imports.
export { ApiError };

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
interface FetchOptions {
  method?: HttpMethod;
  body?: unknown;
  tags?: string[];
  revalidate?: number;
}

/** Timeout for regular backend requests, so a stalled backend fails fast. */
const REQUEST_TIMEOUT_MS = 15_000;
/** Longer timeout for multipart uploads, which can legitimately take longer. */
const UPLOAD_TIMEOUT_MS = 60_000;

/** Extracts a human-readable message from a backend error body (JSON or raw text). */
function extractErrorMessage(errorBody: string): string {
  try {
    const parsed = JSON.parse(errorBody);
    return (
      parsed.Message ??
      parsed.message ??
      parsed.description ??
      parsed.error ??
      errorBody
    );
  } catch {
    return errorBody;
  }
}

async function resolveToken(): Promise<string> {
  const cookieToken = await getAuthToken();
  if (cookieToken) return cookieToken;

  // Mirrors the proxy dev-bypass guard: require BOTH non-production AND
  // an explicit ENABLE_DEV_BYPASS=true so a single env misconfiguration cannot
  // promote the service token into the auth cookie path in production.
  const devBypassEnabled =
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEV_BYPASS === "true";
  if (devBypassEnabled && process.env.BACKEND_SERVICE_TOKEN) {
    logger.warn("API_CLIENT_DEV_BYPASS_USED");
    return process.env.BACKEND_SERVICE_TOKEN;
  }

  throw new Error("Authentication required: no auth token found");
}

/**
 * Resolves the backend base URL and api key from runtime config, failing loudly
 * with an {@link ApiError} when the backend URL is missing. Without this guard an
 * empty base URL would make fetch build a relative URL and throw an opaque
 * TypeError: Failed to parse URL, masking the real cause (AppConfig agent down
 * and no BACKEND_API_URL fallback).
 */
async function resolveBackend(): Promise<{
  backendApiUrl: string;
  apiKey: string;
}> {
  const { backendApiUrl, apiKey } = await getConfig();
  if (!backendApiUrl) {
    throw new ApiError(
      "Backend API URL is not configured (AppConfig agent unreachable and BACKEND_API_URL unset)",
      503,
    );
  }
  return { backendApiUrl, apiKey };
}

// ─── Structured request/response logging (LUP-2133) ────────────────────────
//
// Every outgoing backend call is logged as a single JSON line — GETs
// included — so QA and support can see method/endpoint/payload/status/
// duration/response in CloudWatch, since these calls run server-side
// (Server Actions/Components) and never show up in the browser's Network
// tab. Secrets (Authorization, X-Api-Key, tokens) are never logged; request
// and response bodies are masked for known sensitive keys and truncated.

/** Truncate logged bodies so they never exceed CloudWatch's 256KB per-event limit. */
const MAX_LOGGED_BODY_LENGTH = 200_000;
/** Object keys whose values are masked before logging, regardless of nesting. */
const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "secret",
  "apikey",
  "api_key",
  "authorization",
  "access_token",
  "refresh_token",
  "id_token",
  "cvv",
  "cardnumber",
  "card_number",
]);
const MAX_MASK_DEPTH = 6;

/** Recursively masks sensitive keys in an object/array so request/response
 * bodies can be logged without leaking secrets or PII. */
function maskSensitive(value: unknown, depth = 0): unknown {
  if (depth >= MAX_MASK_DEPTH || value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => maskSensitive(item, depth + 1));
  }
  const masked: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    masked[key] = SENSITIVE_KEYS.has(key.toLowerCase())
      ? "*"
      : maskSensitive(val, depth + 1);
  }
  return masked;
}

function truncateForLog(text: string): string {
  if (text.length <= MAX_LOGGED_BODY_LENGTH) return text;
  return `${text.slice(0, MAX_LOGGED_BODY_LENGTH)}…[truncated ${text.length - MAX_LOGGED_BODY_LENGTH}c]`;
}

/** Serializes a request/response body for logging: masks known sensitive
 * keys, then truncates. Never throws — falls back to a placeholder string. */
function safeLogBody(body: unknown): string | undefined {
  if (body === undefined) return undefined;
  try {
    return truncateForLog(JSON.stringify(maskSensitive(body)));
  } catch {
    return "<unserializable>";
  }
}

/** Same as {@link safeLogBody} but for a raw response text (error bodies are
 * read as text, not parsed, since backends may return plain-text errors).
 * Masks sensitive keys when the text is JSON; otherwise truncates as-is. */
function safeLogResponseText(text: string): string {
  try {
    return truncateForLog(JSON.stringify(maskSensitive(JSON.parse(text))));
  } catch {
    return truncateForLog(text);
  }
}

/** Reads a request-id-style header the backend may set, so error logs can be
 * correlated with backend-side traces. Checked in order of specificity. */
function extractTraceId(headers: Headers | undefined): string | undefined {
  return (
    headers?.get("x-amzn-requestid") ??
    headers?.get("x-amzn-trace-id") ??
    headers?.get("x-amz-apigw-id") ??
    headers?.get("x-request-id") ??
    undefined
  );
}

/**
 * Reads an optional X-Correlation-Id header from the incoming request, so
 * an external caller (e.g. a Cypress test using cy.intercept() to tag
 * every request it triggers) can later find every backend call made while
 * serving that one request in CloudWatch, by searching for this exact
 * value. This is the bridge for QA between what the browser's Network tab
 * shows (Next.js's own internal RSC navigation requests, never the real
 * backend endpoint — this is a Server Components app, backend calls happen
 * server-side and never reach the browser) and what actually happened
 * server-side. Absent outside a request context (e.g. during next build)
 * or when the caller didn't set it — never throws.
 */
async function getCorrelationId(): Promise<string | undefined> {
  try {
    const requestHeaders = await nextHeaders();
    return requestHeaders.get("x-correlation-id") ?? undefined;
  } catch {
    return undefined;
  }
}

interface LogOutcomeArgs {
  method: string;
  endpoint: string;
  durationMs: number;
  requestBody?: unknown;
  status?: number;
  traceId?: string;
  correlationId?: string;
  responseBody?: string;
  networkError?: unknown;
}

/**
 * Suppresses duplicate API_RESPONSE_* logs for a request Next.js's own
 * Data Cache serves more than once within its revalidate window (e.g. once
 * for a <Link> prefetch, once for the real navigation) — same backend
 * response replayed, not a second network round-trip, so it carries the
 * exact same traceId the backend set on the original response. Only kicks
 * in when a traceId is present; without one we can't tell a genuine
 * duplicate from a genuinely different call, so we always log in that case.
 */
const DEDUPE_WINDOW_MS = 60_000;
/** Hard cap so a long-lived server process can't grow this unboundedly. */
const MAX_TRACKED_TRACE_IDS = 500;
const recentlyLoggedTraceIds = new Map<string, number>();

function isDuplicateResponse(
  method: string,
  endpoint: string,
  traceId: string | undefined,
): boolean {
  if (!traceId) return false;

  const key = `${method} ${endpoint} ${traceId}`;
  const now = Date.now();
  const lastSeen = recentlyLoggedTraceIds.get(key);

  if (recentlyLoggedTraceIds.size >= MAX_TRACKED_TRACE_IDS) {
    for (const [k, seenAt] of recentlyLoggedTraceIds) {
      if (now - seenAt > DEDUPE_WINDOW_MS) recentlyLoggedTraceIds.delete(k);
    }
  }

  if (lastSeen !== undefined && now - lastSeen < DEDUPE_WINDOW_MS) {
    return true;
  }
  recentlyLoggedTraceIds.set(key, now);
  return false;
}

/** Emits the single structured log line for a completed (or failed) request. */
function logRequestOutcome({
  method,
  endpoint,
  durationMs,
  requestBody,
  status,
  traceId,
  correlationId,
  responseBody,
  networkError,
}: LogOutcomeArgs): void {
  const payload = safeLogBody(requestBody);

  if (networkError) {
    logger.error("API_REQUEST_FAILED", {
      method,
      endpoint,
      durationMs,
      payload,
      correlationId,
      error:
        networkError instanceof Error
          ? networkError.message
          : String(networkError),
    });
    return;
  }

  if (isDuplicateResponse(method, endpoint, traceId)) return;

  const isError = status !== undefined && status >= 400;
  const event = isError ? "API_RESPONSE_ERROR" : "API_RESPONSE_SUCCESS";
  const log = isError ? logger.error : logger.info;
  log(event, {
    method,
    endpoint,
    status,
    durationMs,
    traceId,
    correlationId,
    payload,
    response: responseBody,
  });
}

/**
 * Generic HTTP client for backend API calls.
 *
 * Reads the JWT from the auth cookie and attaches it as a Bearer token.
 * Supports Next.js cache tags and revalidation.
 * Must be called from a server-side context (Server Actions, Route Handlers).
 *
 * @param endpoint - API path (e.g. "/officers").
 * @param options  - HTTP method, body, cache tags, and revalidation config.
 * @returns The parsed JSON response typed as T.
 * @throws If no auth token is found or the API responds with a non-OK status.
 */
export async function apiClient<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<T> {
  const { method = "GET", body, tags, revalidate } = options;

  if ((await getConfig()).mockMode) {
    try {
      return routeMockRequest(method, endpoint, body) as T;
    } catch (error) {
      if (error instanceof MockNotFoundError) {
        throw new ApiError("Not found (mock)", 404);
      }
      throw error;
    }
  }

  const start = Date.now();
  const correlationId = await getCorrelationId();

  // Resolving the token/backend config can itself fail (no auth cookie,
  // AppConfig agent unreachable with no env fallback) — log those failures
  // the same way as a network error, otherwise a whole class of "why isn't
  // this call logging anything" cases (LUP-2133) would silently vanish
  // before ever reaching the fetch below.
  let token: string;
  let backendApiUrl: string;
  let apiKey: string;
  try {
    token = await resolveToken();
    ({ backendApiUrl, apiKey } = await resolveBackend());
  } catch (error) {
    logRequestOutcome({
      method,
      endpoint,
      durationMs: Date.now() - start,
      requestBody: body,
      correlationId,
      networkError: error,
    });
    throw error;
  }

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    "X-Api-Key": apiKey,
  };
  const fetchOptions: RequestInit & { next?: Record<string, unknown> } = {
    method,
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  if (tags || revalidate !== undefined) {
    fetchOptions.next = {};
    if (tags) fetchOptions.next.tags = tags;
    if (revalidate !== undefined) fetchOptions.next.revalidate = revalidate;
  }

  const fullUrl = `${backendApiUrl}${endpoint}`;

  let res: Response;
  try {
    res = await fetch(fullUrl, fetchOptions);
  } catch (error) {
    logRequestOutcome({
      method,
      endpoint,
      durationMs: Date.now() - start,
      requestBody: body,
      correlationId,
      networkError: error,
    });
    throw error;
  }

  const durationMs = Date.now() - start;
  const traceId = extractTraceId(res.headers);

  if (!res.ok) {
    const errorBody = await res.text().catch(() => "Unknown error");
    logRequestOutcome({
      method,
      endpoint,
      durationMs,
      requestBody: body,
      status: res.status,
      traceId,
      correlationId,
      responseBody: safeLogResponseText(errorBody),
    });
    throw new ApiError(extractErrorMessage(errorBody), res.status);
  }

  const data = res.status === 204 ? undefined : ((await res.json()) as T);
  logRequestOutcome({
    method,
    endpoint,
    durationMs,
    requestBody: body,
    status: res.status,
    traceId,
    correlationId,
    responseBody: safeLogBody(data),
  });

  return data as T;
}

export async function apiClientWithHeaders<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<{ data: T; headers: Headers }> {
  const { method = "GET", body, tags, revalidate } = options;

  if ((await getConfig()).mockMode) {
    try {
      return {
        data: routeMockRequest(method, endpoint, body) as T,
        headers: new Headers(),
      };
    } catch (error) {
      if (error instanceof MockNotFoundError) {
        throw new ApiError("Not found (mock)", 404);
      }
      throw error;
    }
  }

  const start = Date.now();
  const correlationId = await getCorrelationId();

  let token: string;
  let backendApiUrl: string;
  let apiKey: string;
  try {
    token = await resolveToken();
    ({ backendApiUrl, apiKey } = await resolveBackend());
  } catch (error) {
    logRequestOutcome({
      method,
      endpoint,
      durationMs: Date.now() - start,
      requestBody: body,
      correlationId,
      networkError: error,
    });
    throw error;
  }

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    "X-Api-Key": apiKey,
  };
  const fetchOptions: RequestInit & { next?: Record<string, unknown> } = {
    method,
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  if (tags || revalidate !== undefined) {
    fetchOptions.next = {};
    if (tags) fetchOptions.next.tags = tags;
    if (revalidate !== undefined) fetchOptions.next.revalidate = revalidate;
  }

  const fullUrl = `${backendApiUrl}${endpoint}`;

  let res: Response;
  try {
    res = await fetch(fullUrl, fetchOptions);
  } catch (error) {
    logRequestOutcome({
      method,
      endpoint,
      durationMs: Date.now() - start,
      requestBody: body,
      correlationId,
      networkError: error,
    });
    throw error;
  }

  const durationMs = Date.now() - start;
  const traceId = extractTraceId(res.headers);

  if (!res.ok) {
    const errorBody = await res.text().catch(() => "Unknown error");
    logRequestOutcome({
      method,
      endpoint,
      durationMs,
      requestBody: body,
      status: res.status,
      traceId,
      correlationId,
      responseBody: safeLogResponseText(errorBody),
    });
    throw new ApiError(extractErrorMessage(errorBody), res.status);
  }

  const data =
    res.status === 204 ? (undefined as T) : ((await res.json()) as T);
  logRequestOutcome({
    method,
    endpoint,
    durationMs,
    requestBody: body,
    status: res.status,
    traceId,
    correlationId,
    responseBody: safeLogBody(data),
  });

  return { data, headers: res.headers };
}

export async function apiClientMultipart<T>(
  endpoint: string,
  formData: FormData,
  method: "POST" | "PUT" = "POST",
  requestBody?: unknown,
): Promise<T> {
  if ((await getConfig()).mockMode) {
    const file = formData.get("file");
    try {
      return routeMockRequest(method, endpoint, {
        ...(typeof requestBody === "object" && requestBody ? requestBody : {}),
        filename: file instanceof File ? file.name : undefined,
      }) as T;
    } catch (error) {
      if (error instanceof MockNotFoundError) {
        throw new ApiError("Not found (mock)", 404);
      }
      throw error;
    }
  }

  const start = Date.now();
  const correlationId = await getCorrelationId();

  let token: string;
  let backendApiUrl: string;
  let apiKey: string;
  try {
    token = await resolveToken();
    ({ backendApiUrl, apiKey } = await resolveBackend());
  } catch (error) {
    logRequestOutcome({
      method,
      endpoint,
      durationMs: Date.now() - start,
      requestBody,
      correlationId,
      networkError: error,
    });
    throw error;
  }

  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    "X-Api-Key": apiKey,
  };

  const fullUrl = `${backendApiUrl}${endpoint}`;

  let res: Response;
  try {
    res = await fetch(fullUrl, {
      method,
      headers,
      body: formData,
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
  } catch (error) {
    logRequestOutcome({
      method,
      endpoint,
      durationMs: Date.now() - start,
      requestBody,
      correlationId,
      networkError: error,
    });
    throw error;
  }

  const durationMs = Date.now() - start;
  const traceId = extractTraceId(res.headers);

  if (!res.ok) {
    const errorBody = await res.text().catch(() => "Unknown error");
    logRequestOutcome({
      method,
      endpoint,
      durationMs,
      requestBody,
      status: res.status,
      traceId,
      correlationId,
      responseBody: safeLogResponseText(errorBody),
    });
    throw new ApiError(
      `API Error [${res.status}] ${method} ${endpoint}: ${errorBody}`,
      res.status,
    );
  }

  const data = res.status === 204 ? undefined : ((await res.json()) as T);
  logRequestOutcome({
    method,
    endpoint,
    durationMs,
    requestBody,
    status: res.status,
    traceId,
    correlationId,
    responseBody: safeLogBody(data),
  });

  return data as T;
}
