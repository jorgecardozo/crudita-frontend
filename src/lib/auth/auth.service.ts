import { ApiError } from "@/lib/api-error";
import { getConfig } from "@/lib/config";
import { logger } from "@/lib/logger";

// LUPITA (Unified Login) is hosted on a different API Gateway than the Crudita
// backend. Only the token-exchange endpoint lives there — every other endpoint
// in the app goes through BACKEND_API_URL (see lib/api-client.ts).
//
// These three values are resolved through getConfig() (env var -> AppConfig
// -> default), same as every other backend call in the app. Reading them
// directly off process.env here would skip the AppConfig fallback entirely
// and make the exchange fail in any environment that provisions them only
// through the AppConfig agent.

/**
 * Max time we'll wait for LUPITA before aborting the fetch.
 *
 * Calibration: LUPITA realistically responds in <500ms. Anything slower than
 * 5s almost certainly means the service is unreachable or degraded, and the
 * user is staring at a blank "redirect-in-flight" screen the whole time. We
 * choose to fail fast and let the user re-trigger the login from the home
 * page error card rather than make them wait longer.
 */
const FETCH_TIMEOUT_MS = 5_000;

/** Truncate logged response bodies so we never spill large payloads to log sinks. */
const MAX_LOGGED_BODY_LENGTH = 200;

/**
 * Shape of the response returned by POST /auth/token/exchange.
 *
 * The backend issues two Cognito JWTs:
 *  - id_token: identifies the user (claims include name, email, application.code,
 *    permissions, roles…). This is what the Crudita backend validates on every
 *    request, so it's the one we persist in the auth cookie.
 *  - access_token: scoped for AWS APIs (aws.cognito.signin.user.admin). Not
 *    used by our backend — kept on the type for completeness/documentation.
 *
 * refresh_token is currently always null — re-authentication forces a fresh
 * LRU round-trip.
 */
interface ExchangeTokenResponse {
  application_code: string;
  access_token: string;
  id_token: string;
  refresh_token: string | null;
}

/**
 * Exchanges an authorization code (received from the Unified Login redirect)
 * for a JWT access token.
 *
 * LUPITA contract: POST {LUPITA_API_URL}/auth/token/exchange?code=<code>&applicationCode=<appCode>
 *
 * This is a public endpoint — no Authorization header is sent (the code
 * itself is the credential being presented). The X-Api-Key header is still
 * sent, matching every other backend endpoint. There is no request body — the
 * code and application identifier travel as query parameters.
 *
 * Retry policy: NONE. Single attempt only. Rationale:
 *  - LUPITA code is single-use: a 5xx may mean the code was already
 *    consumed server-side; a retry would fail with 400 "invalid code" while
 *    making the user wait longer.
 *  - On timeout, retry just multiplies the user's blank-screen wait. Better
 *    to fail fast (5s) and let the user re-trigger from the home page.
 *  - The home page error card already offers "Volver a intentar" which
 *    re-runs the entire flow from LRU — a cleaner recovery path than a
 *    silent server-side retry.
 *
 * @param code - The single-use authorization code from the LRU callback.
 * @returns The JWT access token to be stored in the httpOnly auth cookie.
 * @throws {ApiError} If the backend rejects the code (carries the HTTP status
 *   so the caller can distinguish 4xx from 5xx). Network/timeout errors are
 *   wrapped in ApiError with status: 0 so callers can branch on
 *   isRetryable without sniffing error types.
 * @throws {Error} If a required config value is missing or the response
 *   shape is malformed.
 */
export async function exchangeCodeForToken(code: string): Promise<string> {
  const {
    lupitaApi,
    apiKey: configApiKey,
    applicationCode,
  } = await getConfig();
  const lupitaUrl = requireConfig("LUPITA_API_URL", lupitaApi);
  const apiKey = requireConfig("BACKEND_API_KEY", configApiKey);
  const appCode = requireConfig("BACKEND_APPLICATION_CODE", applicationCode);

  const params = new URLSearchParams({
    code,
    applicationCode: appCode,
  });
  const url = `${lupitaUrl}/auth/token/exchange?${params.toString()}`;
  // Mask the single-use code so it never lands in log sinks.
  const safeUrl = `${lupitaUrl}/auth/token/exchange?code=${maskSecret(code)}&applicationCode=${appCode}`;
  const headers = { "X-Api-Key": apiKey };

  return performExchangeRequest({ url, safeUrl, headers });
}

interface PerformExchangeArgs {
  url: string;
  safeUrl: string;
  headers: Record<string, string>;
}

async function performExchangeRequest({
  url,
  safeUrl,
  headers,
}: PerformExchangeArgs): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      logger.error("AUTH_TOKEN_EXCHANGE_TIMEOUT", {
        url: safeUrl,
        timeoutMs: FETCH_TIMEOUT_MS,
      });
      // status=0 marks this as a network-level (retryable) failure rather than
      // an HTTP response. Lets the route handler distinguish "service unavailable"
      // from a 4xx LUPITA rejection.
      throw new ApiError(
        `Token exchange timed out after ${FETCH_TIMEOUT_MS}ms`,
        0,
      );
    }
    const message = error instanceof Error ? error.message : String(error);
    logger.error("AUTH_TOKEN_EXCHANGE_NETWORK_ERROR", {
      url: safeUrl,
      error: message,
    });
    throw new ApiError(`Token exchange network error: ${message}`, 0);
  } finally {
    clearTimeout(timeoutId);
  }

  let rawBody: string;
  try {
    rawBody = await res.text();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("AUTH_TOKEN_EXCHANGE_READ_BODY_FAILED", {
      url: safeUrl,
      error: message,
    });
    throw new ApiError(`Failed to read token exchange response: ${message}`, 0);
  }

  if (!res.ok) {
    logger.error("AUTH_TOKEN_EXCHANGE_FAILED", {
      url: safeUrl,
      status: res.status,
      statusText: res.statusText,
      response: truncateForLog(rawBody),
    });
    throw new ApiError(
      `Token exchange failed: ${res.status} ${res.statusText}`,
      res.status,
    );
  }

  // Content-Type guard: a 200 with non-JSON body (e.g., upstream maintenance
  // page, proxy error, gateway HTML) would otherwise hit JSON.parse and
  // throw a generic error that the route handler can't distinguish from a
  // real LUPITA failure.
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    logger.error("AUTH_TOKEN_EXCHANGE_INVALID_CONTENT_TYPE", {
      url: safeUrl,
      status: res.status,
      contentType,
      response: truncateForLog(rawBody),
    });
    throw new ApiError(
      `Token exchange returned non-JSON content-type: "${contentType}"`,
      0,
    );
  }

  let data: ExchangeTokenResponse;
  try {
    data = JSON.parse(rawBody) as ExchangeTokenResponse;
  } catch {
    throw new Error(
      `Token exchange response is not valid JSON: ${truncateForLog(rawBody)}`,
    );
  }

  if (!data?.id_token) {
    throw new Error(
      `Token exchange response missing 'id_token' field. Got: ${truncateForLog(rawBody)}`,
    );
  }

  // Log only metadata — never the JWT itself (it's sensitive and ~5KB).
  logger.info("AUTH_TOKEN_EXCHANGE_SUCCESS", {
    applicationCode: data.application_code ?? null,
    idTokenLength: data.id_token.length,
    hasRefreshToken: Boolean(data.refresh_token),
  });

  return data.id_token;
}

/**
 * Returns the resolved config value or throws a clear error if missing/empty.
 * Lazy (checked at call site, after getConfig() resolves) rather than at
 * module load, so this file can be imported without crashing the bundle.
 */
function requireConfig(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `[auth.service] Missing required config: ${name}. Set it via env var or the "FrontConfiguration" AppConfig profile.`,
    );
  }
  return value;
}

/**
 * Masks a secret so the first/last 4 chars are visible but the middle is hidden.
 * Lets us log enough context to verify the value is set/correct without leaking it.
 */
function maskSecret(secret: string): string {
  if (!secret) return "<empty>";
  if (secret.length <= 8) return "*";
  return `${secret.slice(0, 4)}...${secret.slice(-4)}`;
}

/**
 * Truncates a response body for safe logging so backend error payloads cannot
 * spill PII / stack traces / large blobs into log sinks.
 */
function truncateForLog(body: string): string {
  if (body.length <= MAX_LOGGED_BODY_LENGTH) return body;
  return `${body.slice(0, MAX_LOGGED_BODY_LENGTH)}…[truncated ${body.length - MAX_LOGGED_BODY_LENGTH}c]`;
}
