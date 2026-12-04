import type * as React from "react";

import { cn } from "@/lib/utils";

// lupita-blue by default, not Radix's plain ring: every call site (the
// search box in Combobox/DatePicker/FilterPopover, FormInput's own field)
// was overriding focus-visible:border-lupita-blue/ring-lupita-blue one by
// one, since Input's own default was still the stock gray ring -- baked in
// here once instead of repeated at every usage.
function Input({
  className,
  type,
  skeleton = false,
  ...props
}: React.ComponentProps<"input"> & {
  /** Pulsing placeholder with this same h-8 box instead of a real input
   * -- the field holds its spot in the layout while its value isn't
   * loaded yet, same technique as Avatar/Badge's own skeleton prop. */
  skeleton?: boolean;
}) {
  if (skeleton) {
    return (
      <div
        data-slot="input"
        aria-hidden="true"
        className={cn(
          "h-8 w-full animate-pulse rounded-lg bg-muted",
          className,
        )}
      />
    );
  }
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-lupita-blue focus-visible:ring-3 focus-visible:ring-lupita-blue/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
