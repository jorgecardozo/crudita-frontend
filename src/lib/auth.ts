import { cookies } from "next/headers";

/** Name of the httpOnly cookie that stores the JWT token. */
export const AUTH_COOKIE_NAME = "auth-token";

/**
 * Retrieves the JWT auth token from the httpOnly cookie.
 * Must be called from a server-side context (Server Components, Server Actions, Route Handlers).
 * @returns The JWT token string, or undefined if not authenticated.
 */
export async function getAuthToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value;
}
