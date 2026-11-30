/**
 * In-memory store for the user's last-selected select filter values, keyed by
 * filter key. Module state resets on a full page load (app start → defaults),
 * but survives client-side navigation, so a filter the user changed stays
 * applied while moving through the app until they change it again.
 */

const preferences = new Map<string, string>();

export function getFilterPreference(key: string): string | undefined {
  return preferences.get(key);
}

export function setFilterPreference(key: string, value: string): void {
  preferences.set(key, value);
}

export function clearFilterPreferences(): void {
  preferences.clear();
}
