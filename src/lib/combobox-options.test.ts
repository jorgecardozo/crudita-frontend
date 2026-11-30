import { describe, expect, it } from "vitest";
import { withCurrentOption } from "./combobox-options";

describe("withCurrentOption", () => {
  it("returns the same options when there is no current value", () => {
    const options = [{ label: "A", value: "1" }];
    expect(withCurrentOption(options, null, "X")).toBe(options);
  });

  it("returns the same options when the current value is already listed", () => {
    const options = [{ label: "A", value: "1" }];
    expect(withCurrentOption(options, "1", "A")).toBe(options);
  });

  it("appends the current option when it is filtered out of the list", () => {
    const options = [{ label: "A", value: "1" }];
    expect(withCurrentOption(options, "2", "B")).toEqual([
      { label: "A", value: "1" },
      { label: "B", value: "2" },
    ]);
  });

  it("does not mutate the original array", () => {
    const options = [{ label: "A", value: "1" }];
    withCurrentOption(options, "2", "B");
    expect(options).toHaveLength(1);
  });
});
