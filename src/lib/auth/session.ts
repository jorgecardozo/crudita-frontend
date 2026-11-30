// Libraries
import { cookies } from "next/headers";

// Libs
import { AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS } from "./cookie";
import { decodeJwtPayload } from "./jwt";

/**
 * Retrieves the JWT auth token from the httpOnly cookie.
 * Must be called from a server-side context (Server Components, Server Actions, Route Handlers).
 *
 * Do NOT import this from the proxy — use request.cookies.get(AUTH_COOKIE_NAME) there instead.
 *
 * @returns The JWT token string, or undefined if not authenticated.
 */
export async function getAuthToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value;
}

/**
 * Persists the JWT in the httpOnly auth cookie.
 * Must be called from a *Server Action* or *Route Handler* — Server Components
 * cannot write cookies during render.
 *
 * For the proxy, use attachAuthCookieToResponse from ./cookie.
 *
 * @param token - The JWT token to persist.
 */
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
}

/**
 * Clears the auth cookie.
 * Must be called from a *Server Action* or *Route Handler* (logout flow).
 */
export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}

/** Claims read off the Cognito id_token for display purposes only. */
interface IdTokenClaims {
  /** Full name ("given_name family_name"), as issued by Cognito/EntraID. */
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
}

/** User data surfaced to the UI (navbar, etc). Derived from the id_token — never authoritative for authorization. */
export interface SessionUser {
  name: string;
  email?: string;
}

/** Shown when the token has no usable name claim (should not happen with a Cognito-issued id_token). */
const FALLBACK_USER_NAME = "Usuario";

/**
 * Resolves the logged-in user's display data from the id_token claims.
 * Must be called from a server-side context (same constraints as getAuthToken).
 *
 * Reads the name claim (already "given_name family_name", e.g. "Jorge Cardozo")
 * rather than combining given_name/family_name ourselves — falls back to that
 * combination only if name is absent, and finally to a placeholder.
 *
 * @returns The session user, or null if there is no valid token.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getAuthToken();
  if (!token) return null;

  const claims = decodeJwtPayload<IdTokenClaims>(token);
  if (!claims) return null;

  const name =
    claims.name ||
    [claims.given_name, claims.family_name].filter(Boolean).join(" ") ||
    FALLBACK_USER_NAME;

  return { name, email: claims.email };
}
