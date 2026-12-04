import { deleteCookiesByPrefix, getCookie, setCookie } from "@/lib/cookies";

/**
 * Last-selected select filter values, keyed by filter key. An in-memory
 * cache (so a value already read this session doesn't round-trip
 * through document.cookie again) backed by a small per-key cookie, so a
 * filter the user changed stays applied across a client-side
 * navigation AND survives a full page refresh -- the in-memory Map
 * alone (this file's previous implementation) only ever covered the
 * former.
 */
const COOKIE_PREFIX = "filter_";
const preferences = new Map<string, string>();

export function getFilterPreference(key: string): string | undefined {
  if (preferences.has(key)) return preferences.get(key);
  const fromCookie = getCookie(`${COOKIE_PREFIX}${key}`);
  if (fromCookie !== undefined) preferences.set(key, fromCookie);
  return fromCookie;
}

export function setFilterPreference(key: string, value: string): void {
  preferences.set(key, value);
  setCookie(`${COOKIE_PREFIX}${key}`, value);
}

export function clearFilterPreferences(): void {
  preferences.clear();
  deleteCookiesByPrefix(COOKIE_PREFIX);
}
