"use client";

import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

// pos-form.tsx's MKP/Vivere/Kaizen flags were plain <input type="checkbox">
// with just an accent-color override -- the only checkbox in the app, and
// the one form control that never got a design-system component at all.
function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer size-4 shrink-0 cursor-pointer rounded-[4px] border border-input shadow-xs outline-none transition-shadow focus-visible:border-lupita-blue focus-visible:ring-[3px] focus-visible:ring-lupita-blue/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-lupita-blue data-[state=checked]:bg-lupita-blue data-[state=checked]:text-white aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current"
      >
        <Check className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
