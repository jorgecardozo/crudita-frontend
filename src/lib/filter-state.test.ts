// Libraries
import { beforeEach, describe, expect, it } from "vitest";

// Utils
import {
  clearFilterPreferences,
  getFilterPreference,
  setFilterPreference,
} from "./filter-state";

beforeEach(() => {
  clearFilterPreferences();
});

describe("filter-state", () => {
  it("returns undefined for a key never set", () => {
    expect(getFilterPreference("status")).toBeUndefined();
  });

  it("stores and returns the last selected value per key", () => {
    setFilterPreference("status", "ACTIVE");
    setFilterPreference("role", "SUPERVISOR");
    expect(getFilterPreference("status")).toBe("ACTIVE");
    expect(getFilterPreference("role")).toBe("SUPERVISOR");
  });

  it("overwrites the previous value when the user changes it", () => {
    setFilterPreference("status", "ACTIVE");
    setFilterPreference("status", "ALL");
    expect(getFilterPreference("status")).toBe("ALL");
  });

  it("clears every stored preference", () => {
    setFilterPreference("status", "INACTIVE");
    clearFilterPreferences();
    expect(getFilterPreference("status")).toBeUndefined();
  });
});
