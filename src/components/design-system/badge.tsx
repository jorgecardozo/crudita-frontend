import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/utils";

// This file (and the rest of design-system/) started as shadcn/ui's own
// generated component and gets reworked in place -- not forked into a
// parallel implementation -- every time the app's own styling needs to
// diverge from the shadcn default (radius, height, color, a new variant).
// shadcn gives every component its own copy of the source rather than an
// installed package specifically so this is the expected way to make a
// component "ours"; the result is still a drop-in Badge/Button/etc for
// whoever eventually pulls these into a Storybook.
const badgeVariants = cva(
  // rounded-md + h-7, not rounded-lg/h-6: rounded-lg (Button/Input's own
  // radius) reads disproportionately round on a badge's much smaller box,
  // and h-6 still came out a touch short next to the table's own h-11-ish
  // row rhythm.
  "group/badge inline-flex h-7 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border border-transparent px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm [a]:hover:bg-santander-dark",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        success: "bg-emerald-600 text-white shadow-sm [a]:hover:bg-emerald-700",
        // Solid slate, not the pale secondary tint: secondary (bg-secondary,
        // a light gray) barely registered next to success's solid emerald
        // for an Estado cell, which needs to read at a glance just as
        // readily as Activo does -- this is specifically for "Inactivo"-
        // type states, not a general neutral/secondary replacement (e.g.
        // version-badge.tsx still wants the quieter secondary look).
        neutral: "bg-slate-500 text-white shadow-sm [a]:hover:bg-slate-600",
        // lupita-blue, the app's one accent/interactive color everywhere
        // else (links, focus rings, selected rows) -- for a badge that's
        // identifying WHAT record a panel/sheet is showing (the officer,
        // the point of sale) rather than a status like Activo/Inactivo, so
        // it reads as "this record" at a glance instead of blending into
        // neutral/outline chrome.
        blue: "bg-lupita-blue text-white shadow-sm [a]:hover:brightness-90",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  asChild = false,
  skeleton = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
    /** Pulsing placeholder in place of this badge's color + text -- e.g.
     * the "Estado" cell/chip while its row's real data hasn't loaded yet.
     * No effect when asChild (same reasoning as Button's loading prop). */
    skeleton?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "span";

  if (skeleton && !asChild) {
    return (
      <span
        data-slot="badge"
        aria-hidden="true"
        className={cn(
          badgeVariants({ variant }),
          "w-16 animate-pulse bg-muted text-transparent shadow-none",
          className,
        )}
      />
    );
  }

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
