/**
 * Decodes the payload of a JWT WITHOUT verifying its signature.
 *
 * Signature verification is not our job here: the Crudita backend validates
 * the token on every request (apiClient attaches it as a Bearer header),
 * and the token itself only ever reaches this decoder after round-tripping
 * through our own httpOnly auth-token cookie. This exists solely to read
 * UI-facing display claims (name, email) — never use it to authorize an
 * action.
 *
 * @param token - The JWT (three base64url segments separated by .).
 * @returns The decoded payload, or null if the token is malformed.
 */
export function decodeJwtPayload<T>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf-8");
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}
