// Libraries
import type { NextResponse } from "next/server";

/** Name of the httpOnly cookie that stores the JWT token. */
export const AUTH_COOKIE_NAME = "auth-token";

/**
 * Cookie options for the auth token.
 * Centralized so the proxy (NextResponse) and Server Actions (next/headers)
 * stay in sync.
 */
export const AUTH_COOKIE_OPTIONS = {
  /** Not accessible via document.cookie — mitigates XSS token theft. */
  httpOnly: true,
  /** Only sent over HTTPS in production; false in dev for localhost. */
  secure: process.env.NODE_ENV === "production",
  /** Allows the cookie on top-level navigations (external redirects) while blocking cross-site sub-requests (CSRF). */
  sameSite: "lax" as const,
  /** Available across all routes. */
  path: "/",
  /**
   * Aligns the cookie lifetime with Cognito's id_token expiry (1 hour by
   * default). Without this, a stale JWT can linger in the browser past its
   * exp claim and surface confusing 401s from the backend; with maxAge,
   * the browser drops the cookie on its own and the proxy redirects to
   * the home page so the user can re-authenticate via LRU.
   */
  maxAge: 60 * 60,
};

/**
 * Persists the JWT on the given NextResponse.
 * Use from *proxy* (Node.js runtime by default in Next 16) where
 * next/headers is avoided for consistency with ./cookie.
 *
 * For Server Actions / Server Components, use setAuthCookie from ./session.
 *
 * @param response - The NextResponse to attach the cookie to.
 * @param token - The JWT token to persist.
 */
export function attachAuthCookieToResponse(
  response: NextResponse,
  token: string,
): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
}

/**
 * Clears the auth cookie from the given NextResponse.
 * Edge-safe counterpart to clearAuthCookie from ./session.
 *
 * @param response - The NextResponse to clear the cookie from.
 */
export function clearAuthCookieFromResponse(response: NextResponse): void {
  response.cookies.delete(AUTH_COOKIE_NAME);
}
