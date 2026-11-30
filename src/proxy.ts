// Libraries
import { type NextRequest, NextResponse } from "next/server";

// Libs
//
// Proxy runtime: since Next.js 16, this file runs on the Node.js runtime by
// default (runtime is not a configurable option in Proxy files — setting it
// throws). We still import only edge-safe modules (./cookie, ./constants)
// and deliberately avoid ./session (which imports next/headers) to keep
// this file lightweight and consistent with ./cookie, not because the
// runtime requires it.
import { AUTH_CALLBACK_PATH, AUTH_CODE_PARAM } from "@/lib/auth/constants";
import {
  AUTH_COOKIE_NAME,
  attachAuthCookieToResponse,
} from "@/lib/auth/cookie";
import { logger } from "@/lib/logger";
import { ROUTES } from "@/lib/routes";

/**
 * Authentication proxy — thin gate.
 *
 * Responsibilities:
 *  1. Intercept ?code on the root path (LRU redirects back to /?code=…)
 *     and forward it to the dedicated auth callback route, which performs the
 *     code → JWT exchange. We scope this to the root path on purpose: a
 *     ?code arriving on, say, /supervisors should NOT silently replace
 *     an active session.
 *  2. Allow the callback route to pass through unauthenticated.
 *  3. No token + root path → allow (renders the "waiting for auth" page).
 *  4. No token + any other route → redirect to root.
 *
 * The actual exchange lives in app/auth/callback/route.ts to keep this
 * proxy fast and free of backend I/O (which is awkward in a hot request
 * path).
 *
 * @param request - The incoming request from Next.js.
 */
export function proxy(request: NextRequest) {
  const { searchParams, pathname } = request.nextUrl;

  // ── Intercept ?code on / → forward to the callback handler ──
  const code = searchParams.get(AUTH_CODE_PARAM);
  if (code && pathname === ROUTES.HOME) {
    const url = request.nextUrl.clone();
    url.pathname = AUTH_CALLBACK_PATH;
    return NextResponse.redirect(url);
  }

  // ── Let the callback route handle itself (no cookie required yet) ──
  if (pathname === AUTH_CALLBACK_PATH) {
    return NextResponse.next();
  }

  // ── Dev-only bypass ──
  // Defense in depth: a single NODE_ENV === "development" check is one
  // misconfigured container away from impersonating any user in prod. Require
  // BOTH (a) a non-production runtime AND (b) an explicit ENABLE_DEV_BYPASS
  // opt-in flag. Keep BACKEND_SERVICE_TOKEN unset in production deployments
  // so the bypass cannot activate even if the other guards somehow flip.
  if (isDevBypassEnabled()) {
    const devToken = process.env.BACKEND_SERVICE_TOKEN;
    const hasAuthCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;

    if (devToken && !hasAuthCookie) {
      const url = request.nextUrl.clone();
      url.pathname = pathname === ROUTES.HOME ? ROUTES.SUPERVISORS : pathname;

      const response = NextResponse.redirect(url);
      attachAuthCookieToResponse(response, devToken);
      logger.warn("PROXY_DEV_BYPASS_INJECTED", { path: pathname });
      return response;
    }
  }
  // ────────────────────────────────────────────────────────────────────

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token && pathname === ROUTES.HOME) {
    return NextResponse.next();
  }

  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = ROUTES.HOME;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

/**
 * The dev bypass requires BOTH a non-production runtime AND an explicit
 * opt-in flag. The double-gate exists so that a single misconfiguration
 * (NODE_ENV accidentally not "production", or BACKEND_SERVICE_TOKEN
 * accidentally set in a prod env) is not enough to enable cookie injection.
 */
function isDevBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEV_BYPASS === "true"
  );
}

/**
 * Exclude static assets, images, and /api/* from proxy processing.
 *
 * /api matters as much as the static-asset exclusions (LUP-2133): the
 * browser's half of logger.ts ships every log line with a bare fetch to
 * POST /api/client-logs — it never attaches the auth cookie, since it must
 * also work for anonymous/pre-login flows (e.g. logging a failed sign-in
 * attempt). Without this exclusion, every one of those calls gets caught by
 * the !token branch above and 307-redirected to / instead of reaching
 * app/api/client-logs/route.ts, so no browser log line ever reaches
 * CloudWatch, regardless of whether the session itself is authenticated.
 * Route Handlers are expected to enforce their own auth if they ever need
 * it — /api/client-logs deliberately has none.
 *
 * (Server-side/proxy.ts log calls no longer go through this route at all
 * — logger.ts's server-side half calls cloudwatch-logs.ts directly,
 * in-process, since hairpinning a fetch to this same container's own
 * 127.0.0.1 reliably failed with ECONNREFUSED in the deployed
 * environment. This exclusion predates that fix and remains necessary
 * regardless, for the browser path above.)
 */
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
