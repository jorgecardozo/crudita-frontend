/**
 * Static constants for the auth flow.
 *
 * Lives outside auth.service / cookie / session so that the proxy can
 * import these without dragging the rest of the auth module — cookie.ts is
 * edge-safe, session.ts is NOT (it imports next/headers). Keeping the
 * constants here makes the import graph explicit.
 *
 * Named constants.ts (rather than routes.ts) to avoid colliding with
 * src/lib/routes.ts (the app-wide route dictionary).
 */

/** Internal callback path where the LRU code is exchanged for a JWT. */
export const AUTH_CALLBACK_PATH = "/auth/callback";

/** Query param name used by the Unified Login when redirecting back. */
export const AUTH_CODE_PARAM = "code";

/** Query param name used to surface auth errors on the home page. */
export const AUTH_ERROR_PARAM = "error";

/**
 * Error codes surfaced on /?error=<code> after a failed callback.
 *
 * Single source of truth shared by:
 *  - src/app/auth/callback/route.ts — sets the value
 *  - src/app/page.tsx — maps to a user-facing Spanish message
 *
 * Adding a code here without updating both consumers is a TypeScript error,
 * which prevents the silent-drift class of bug.
 */
export const AUTH_ERROR_CODE = {
  MISSING_CODE: "missing_code",
  INVALID_CODE: "invalid_code",
  SERVICE_UNAVAILABLE: "service_unavailable",
  AUTH_FAILED: "auth_failed",
} as const;

export type AuthErrorCode =
  (typeof AUTH_ERROR_CODE)[keyof typeof AUTH_ERROR_CODE];
