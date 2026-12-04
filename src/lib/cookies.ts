"use client";

/**
 * Minimal client-side (non-httpOnly) cookie helpers for small UI
 * preferences that should survive a refresh -- filter selections, the
 * Sheet's last resized width, etc. Not for anything sensitive: see
 * src/lib/auth/cookie.ts for the httpOnly auth cookie, which this
 * deliberately doesn't touch or share a name prefix with.
 */
export function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export function setCookie(name: string, value: string, maxAgeDays = 365): void {
  if (typeof document === "undefined") return;
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API this rule suggests instead isn't supported in Safari/Firefox -- document.cookie is the only portable option for a plain client-side preference cookie.
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${
    maxAgeDays * 24 * 60 * 60
  }; SameSite=Lax`;
}

/** Deletes every cookie whose name starts with `prefix` -- used to clear
 * a whole family of per-key preference cookies (filter_status,
 * filter_query, ...) without having to know each key up front. */
export function deleteCookiesByPrefix(prefix: string): void {
  if (typeof document === "undefined") return;
  for (const part of document.cookie.split("; ")) {
    const eq = part.indexOf("=");
    const name = eq === -1 ? part : part.slice(0, eq);
    if (name.startsWith(prefix)) {
      // biome-ignore lint/suspicious/noDocumentCookie: same portability reason as setCookie above.
      document.cookie = `${name}=; path=/; max-age=0`;
    }
  }
}
