// Libs
// Unified free-text search helpers (LUP-2291/2293/2294).
// Rules: case-insensitive, accent-insensitive, and every word of the query must
// appear in at least one of the row's searchable fields — different words may
// match different fields, in any order.

export function normalizeSearchText(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function matchesUnifiedQuery(
  fields: (string | null | undefined)[],
  query: string | undefined,
): boolean {
  if (!query) return true;
  const words = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystacks = fields
    .filter((f): f is string => typeof f === "string")
    .map(normalizeSearchText);
  return words.every((word) =>
    haystacks.some((haystack) => haystack.includes(word)),
  );
}
