// Libraries
import { type NextRequest, NextResponse } from "next/server";

// Libs
import { ApiError } from "@/lib/api-error";
import { exchangeCodeForToken } from "@/lib/auth/auth.service";
import {
  AUTH_CODE_PARAM,
  AUTH_ERROR_CODE,
  AUTH_ERROR_PARAM,
  type AuthErrorCode,
} from "@/lib/auth/constants";
import { attachAuthCookieToResponse } from "@/lib/auth/cookie";
import { getConfig } from "@/lib/config";
import { logger } from "@/lib/logger";
import { ROUTES } from "@/lib/routes";

/**
 * Auth callback Route Handler — handles the Unified Login (LRU) redirect.
 *
 * Implemented as a Route Handler (not a Page) because cookies cannot be written
 * during a Server Component render: a "use server" function invoked imperatively
 * from a Server Component does NOT act as a real Server Action — cookies().set()
 * throws "Cookies can only be modified in a Server Action or Route Handler".
 * Route Handlers, on the other hand, control their own response and can set
 * cookies directly on it.
 *
 * Flow:
 *  1. Receives ?code=<code> (forwarded by the proxy from /).
 *  2. Validates the code shape (length + character set) before any network I/O.
 *  3. POSTs the code to LUPITA's /auth/token/exchange to obtain a JWT.
 *  4. On success, sets the httpOnly cookie on a 307 redirect to /supervisors.
 *  5. On failure, redirects to /?error=<code> where <code> differentiates
 *     user-actionable causes (see AUTH_ERROR_CODE in lib/auth/constants).
 *
 * Forced dynamic + no caching: the code is single-use and must never be
 * served from cache.
 *
 * NOTE — CSRF / session fixation: the OAuth flow currently has no state
 * parameter binding the callback to the browser session that initiated the
 * login. An attacker who obtains a code can trick a victim into using it.
 * Mitigating this requires coordination with the LRU team (the IdP must echo
 * a state value the RP supplies). Tracked as a follow-up; do not silently
 * close.
 */
export const dynamic = "force-dynamic";

/**
 * Reject codes outside the LRU/Cognito-plausible character set. Covers the
 * base64url alphabet (A-Z a-z 0-9 - _) plus . and ~ which appear in some
 * URI-safe encodings. Deliberately excludes +, /, = because URL-encoded
 * + decodes to a space and we'd accept malformed input.
 */
const VALID_CODE_PATTERN = /^[A-Za-z0-9._~-]+$/;
const MAX_CODE_LENGTH = 1000;

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get(AUTH_CODE_PARAM);

  if (!code) {
    return await redirectWithError(request, AUTH_ERROR_CODE.MISSING_CODE);
  }

  // Bound and validate the code before any network call so a malformed
  // input can't construct an oversized URL or reach LUPITA at all.
  if (code.length > MAX_CODE_LENGTH || !VALID_CODE_PATTERN.test(code)) {
    logger.warn("AUTH_CALLBACK_INVALID_CODE", { codeLength: code.length });
    return await redirectWithError(request, AUTH_ERROR_CODE.INVALID_CODE);
  }

  try {
    const token = await exchangeCodeForToken(code);
    const response = NextResponse.redirect(
      await absoluteUrl(ROUTES.SUPERVISORS, request),
    );
    attachAuthCookieToResponse(response, token);
    return response;
  } catch (error) {
    return await handleExchangeError(request, error);
  }
}

/**
 * Builds an absolute URL rooted at Crudita's own public origin
 * (FrontConfiguration.redirectUri, e.g. https://crudita-dev.consumer.ar.corp)
 * instead of request.url.
 *
 * request.url reflects whatever Host header actually reached this Next.js
 * process — if the reverse proxy/load balancer in front of it doesn't forward
 * the public Host, redirects built from request.url leak the internal
 * EC2 hostname (e.g. ip-10-230-23-107.ec2.internal:3000) into the browser.
 * Falls back to request.url if redirectUri isn't configured (local dev).
 */
async function absoluteUrl(path: string, request: NextRequest): Promise<URL> {
  const { redirectUri } = await getConfig();
  return new URL(path, redirectUri || request.url);
}

/**
 * Maps an exchange error to a user-facing error code and redirects.
 *
 * - ApiError with isRetryable (status 0 / 5xx) → service_unavailable:
 *   tell the user it's transient and they can retry.
 * - ApiError non-retryable (4xx) → auth_failed: the code itself is bad
 *   (expired, already used, malformed at LUPITA's end).
 * - Anything else (env var missing, malformed JSON, unexpected exception) →
 *   auth_failed with a log line so ops can diagnose.
 *
 * auth.service already logs HTTP-level failures with full request context
 * before throwing ApiError, so we only log here when the error did NOT come
 * from the service layer.
 */
async function handleExchangeError(
  request: NextRequest,
  error: unknown,
): Promise<NextResponse> {
  if (error instanceof ApiError) {
    if (error.isRetryable) {
      return await redirectWithError(
        request,
        AUTH_ERROR_CODE.SERVICE_UNAVAILABLE,
      );
    }
    return await redirectWithError(request, AUTH_ERROR_CODE.AUTH_FAILED);
  }
  logger.error("AUTH_CALLBACK_UNEXPECTED_ERROR", { error });
  return await redirectWithError(request, AUTH_ERROR_CODE.AUTH_FAILED);
}

async function redirectWithError(
  request: NextRequest,
  code: AuthErrorCode,
): Promise<NextResponse> {
  return NextResponse.redirect(
    await absoluteUrl(`${ROUTES.HOME}?${AUTH_ERROR_PARAM}=${code}`, request),
  );
}
