import type * as React from "react";
import { cn } from "@/lib/utils";

// The plain "rounded border box with padding" shell every one-off screen
// (the sign-in cards in app/page.tsx, each route's error.tsx boundary, the
// form page wrapper) rebuilt by hand with its own rounded-lg/rounded-xl and
// padding. No Header/Title/Footer sub-parts: Typography already covers
// title/description text, so there's nothing those would own that a plain
// div inside Card doesn't already do -- add them if a caller actually needs
// the extra structure, not preemptively.
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn("rounded-xl border bg-card p-6 shadow-sm", className)}
      {...props}
    />
  );
}

export { Card };
