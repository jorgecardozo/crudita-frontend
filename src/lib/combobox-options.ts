/** Helpers for combobox option lists. */

export interface LabeledOption {
  label: string;
  value: string;
}

/**
 * Returns options with the currently assigned value appended when it is
 * missing from the list (e.g. filtered out by status), so a preselected
 * combobox can still display and re-select it. Returns the same array
 * untouched when the value is absent or already present.
 */
export function withCurrentOption(
  options: LabeledOption[],
  currentValue: string | null,
  currentLabel: string,
): LabeledOption[] {
  if (!currentValue || options.some((o) => o.value === currentValue)) {
    return options;
  }
  return [...options, { label: currentLabel, value: currentValue }];
}
