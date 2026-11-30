// Libraries
import { describe, expect, it } from "vitest";

// Libs
import { matchesUnifiedQuery, normalizeSearchText } from "@/lib/search-utils";

const ROW = {
  lastName: "Muñoz",
  firstName: "Juan",
  legajo: "A12345",
  supervisorName: "Pérez, María",
};

const fields = () => [
  ROW.lastName,
  ROW.firstName,
  ROW.legajo,
  ROW.supervisorName,
];

describe("normalizeSearchText", () => {
  it("lowercases and strips accents", () => {
    expect(normalizeSearchText("MuÑóz")).toBe("munoz");
  });
});

describe("matchesUnifiedQuery", () => {
  it("returns everything on empty/undefined query", () => {
    expect(matchesUnifiedQuery(fields(), undefined)).toBe(true);
    expect(matchesUnifiedQuery(fields(), "   ")).toBe(true);
  });

  it("matches ignoring accents and case", () => {
    expect(matchesUnifiedQuery(fields(), "munoz")).toBe(true);
    expect(matchesUnifiedQuery(fields(), "PEREZ")).toBe(true);
  });

  it("matches partial legajo", () => {
    expect(matchesUnifiedQuery(fields(), "1234")).toBe(true);
  });

  it("matches words across different fields in any order", () => {
    expect(matchesUnifiedQuery(fields(), "juan perez")).toBe(true);
    expect(matchesUnifiedQuery(fields(), "perez juan")).toBe(true);
    expect(matchesUnifiedQuery(fields(), "maria munoz")).toBe(true);
  });

  it("requires every word to match some field", () => {
    expect(matchesUnifiedQuery(fields(), "juan gomez")).toBe(false);
    expect(matchesUnifiedQuery(fields(), "xyz")).toBe(false);
  });

  it("handles null/undefined fields", () => {
    expect(matchesUnifiedQuery([null, "Juan", undefined], "juan")).toBe(true);
  });
});
