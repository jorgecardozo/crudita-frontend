import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // rounded-lg, not rounded-full: every variant and size now shares this
  // ONE radius (unified app-wide with Input/Select/Combobox, which were
  // already rounded-lg). Button used to mix a pill shape here with
  // rounded-lg on outline/secondary/ghost AND yet another, smaller radius
  // on the xs/sm sizes -- three different shapes on one component. None
  // of the per-variant/per-size overrides below repeat rounded-lg anymore
  // since there's nothing left for them to override.
  // cursor-pointer: a native <button> defaults to cursor:default in every
  // browser's own UA stylesheet (only <a> gets the hand for free) -- every
  // Button in the app was showing the plain arrow on hover until now.
  // appearance-none: Tailwind's own Preflight sets button{appearance:button}
  // (not none), which keeps the OS/browser's native widget theming for
  // :disabled -- every loading button is disabled, and on some browser/OS
  // combos that native theming painted a gray wash over an outline
  // variant's own white background that no amount of authored
  // background-color could override (computed style reported the correct
  // white; the actual paint didn't match it).
  "group/button inline-flex shrink-0 cursor-pointer appearance-none items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    // Every solid color below (default/blue/secondary/destructive) has a
    // matching "-outline" sibling: same color for border+text, transparent
    // fill at rest -- and on hover, the color-specific ones (default-
    // outline/blue-outline/destructive-outline) go fully solid, same bg +
    // white text as their filled sibling, not just a light tint. That's
    // what makes it read as "this IS the blue button, just outlined right
    // now" rather than a different, weaker control. secondary-outline is
    // the one exception: it's the neutral/colorless treatment (Cancelar,
    // back-arrows, pagination), so turning solid-blue on hover would
    // wrongly suggest it's the primary action in whatever row it's in --
    // it keeps the plain light-tint hover instead. ghost/link don't get
    // an outline pair: ghost IS already the borderless, color-neutral
    // treatment, and link never had a border to begin with.
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-santander-dark [a]:hover:bg-santander-dark",
        "default-outline":
          "border-primary bg-background text-primary hover:bg-primary hover:text-primary-foreground",
        // lupita-blue is already the app's one interactive/accent color
        // everywhere else (table headers, focused inputs, links, selected
        // dropdown items) -- Button had no variant actually using it as a
        // fill, only ever as text/border/focus-ring color on the others.
        // hover:brightness-90 darkens it on hover without needing a
        // second hardcoded "lupita-blue-dark" token, the same way
        // hover:bg-santander-dark covers `default` with a token that
        // already existed for it.
        blue: "bg-lupita-blue text-white shadow-sm hover:brightness-90 focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
        "blue-outline":
          "border-lupita-blue-border bg-background text-lupita-blue hover:bg-lupita-blue hover:text-white focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        // This was simply called "outline" before -- the one treatment
        // every button reached for regardless of what color it should
        // have been paired with (Cancelar, back-arrows, pagination...).
        // Neutral border, and still the lupita-blue hover tint every
        // other interactive-but-neutral control in the app uses (table
        // headers, dropdown items, filter chips) instead of a plain gray.
        "secondary-outline":
          "border-border bg-background hover:border-lupita-blue-border hover:bg-lupita-blue/10 hover:text-lupita-blue aria-expanded:border-lupita-blue-border aria-expanded:bg-lupita-blue/10 aria-expanded:text-lupita-blue dark:border-input dark:bg-input/30",
        ghost:
          "hover:bg-lupita-blue/10 hover:text-lupita-blue aria-expanded:bg-lupita-blue/10 aria-expanded:text-lupita-blue",
        // True solid now (bg-destructive, white text), not the soft tint
        // it was -- that tint is what "destructive-outline" below is for;
        // the plain "destructive" name should be the one that actually
        // reads as the heaviest, most alarming option, matching
        // default/blue/secondary all being solid fills too.
        destructive:
          "bg-destructive text-white shadow-sm hover:bg-destructive/90 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        "destructive-outline":
          "border-destructive bg-background text-destructive hover:bg-destructive hover:text-white focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      // default/sm/lg bumped up (h-8/h-7/h-9 -> h-10/h-9/h-11): these are
      // the stand-alone, text-bearing action buttons (Guardar, Cancelar,
      // Nuevo Punto de Venta...), and sitting at only 28-36px next to a
      // h-11 form input is what read as "too short". The icon-only sizes
      // below are deliberately left alone -- they're dense-UI controls
      // (table row actions, pagination, toolbar triggers), not sized
      // against an input anywhere, and don't have the same complaint.
      size: {
        default:
          "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-6 gap-1 px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 px-3 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-8",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// Only meaningful for loadingVariant="progress". The 3 "-outline"
// variants whose hover already goes fully solid (hover:bg-X
// hover:text-X-foreground -- see buttonVariants' own comment on why
// secondary-outline is the one exception) fill with that SAME opaque
// color here too, ending up looking exactly like their filled sibling
// once the sweep completes -- not a lighter tint standing in for it.
// `text` is the foreground color revealed through the clipped overlay
// below, growing in sync with `fill` so the label's own color visibly
// "paints over" left-to-right with the background instead of flipping
// all at once. secondary-outline keeps its own hover's neutral tint
// (never goes solid, so no text swap either). Solid variants have
// nothing to turn into -- they darken their OWN already-solid color
// with a black overlay instead, which reads as "a slightly darker
// shade" without needing a second color token per variant.
const PROGRESS_FILL: Record<string, { fill: string; text?: string }> = {
  default: { fill: "bg-black/15" },
  "default-outline": { fill: "bg-primary", text: "text-primary-foreground" },
  blue: { fill: "bg-black/15" },
  "blue-outline": { fill: "bg-lupita-blue", text: "text-white" },
  secondary: { fill: "bg-black/10" },
  "secondary-outline": { fill: "bg-lupita-blue/20" },
  ghost: { fill: "bg-foreground/10" },
  destructive: { fill: "bg-black/15" },
  "destructive-outline": { fill: "bg-destructive", text: "text-white" },
  link: { fill: "bg-foreground/10" },
};

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  loadingVariant = "spinner",
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Auto-disabled either way. No effect when asChild: Slot needs
     * exactly one child element to clone onto, so there's nowhere to put
     * an extra spinner/bar alongside it (a loading nav link isn't a
     * pattern this app has anyway). */
    loading?: boolean;
    /** "spinner" (default): centered icon, label hidden but still in
     * flow so it alone sizes the button. "progress": label stays
     * visible, and PROGRESS_FILL's color for this variant grows left-to-
     * right across the WHOLE button -- clipped by overflow-hidden on the
     * button itself (see the className below) so the square-cornered
     * fill rectangle respects the button's own rounded corners -- instead
     * of a spinner.
     * Indeterminate (grows, then resets), not a determinate fill: there's
     * no real percent to report for an API call, same reasoning as every
     * spinner elsewhere in the app. MercadoPago/PersonalPay-style, for an
     * action whose label is worth keeping on screen while it runs (e.g.
     * "Guardar" on a form that's about to navigate away). Both darken the
     * button the same way a native app's pressed state does, so it reads
     * as "busy" whether or not you consciously notice the spinner/fill
     * itself. */
    loadingVariant?: "spinner" | "progress";
  }) {
  const Comp = asChild ? Slot.Root : "button";
  const progressFill =
    PROGRESS_FILL[variant ?? "default"] ?? PROGRESS_FILL.default;
  // brightness-90 only darkens a variant with its OWN solid-color
  // background (default/blue/secondary/destructive). Applied to the
  // "-outline" variants (bg-background, i.e. white) or to ghost/link
  // (transparent), it darkens THAT instead, painting a gray wash over
  // what should stay a plain white/transparent button while loading.
  const isSolidVariant =
    variant === "default" ||
    variant === "blue" ||
    variant === "secondary" ||
    variant === "destructive";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(
        buttonVariants({ variant, size, className }),
        // relative + the spinner/bar below being absolute (not an inline
        // flex sibling) is what actually keeps width stable: the content
        // alone determines the button's size, same as when not loading
        // -- an inline spinner next to it would add its own width + the
        // flex gap on top, visibly widening the button right as it's
        // clicked.
        loading && "relative",
        // disabled:opacity-50 below is overridden back to 100 whenever
        // loading: `loading` always sets `disabled`, and the generic
        // "grayed out" look stacking on top of either loading treatment
        // read as washed-out instead of legible.
        loading && "disabled:opacity-100",
        // Same darkening a native app's own pressed state uses --
        // brightness, not a color swap, so it applies identically to a
        // solid fill, an outline, or plain text with no per-variant
        // special-casing. Spinner-only: PROGRESS_FILL above already
        // darkens "progress" buttons per variant, and dimming the WHOLE
        // button here on top of that muddied the fill's own color (a
        // clearly red tint over white read as a grayish wash once
        // brightness-90 also dimmed the still-unfilled white portion).
        loading &&
          loadingVariant === "spinner" &&
          isSolidVariant &&
          "brightness-90",
        // The fill below is a plain rectangle, square corners and all --
        // relying on its own rounded-[inherit] to match the button's
        // curve fought with the scaleX transform (the radius is computed
        // against the pre-transform box and didn't visibly survive being
        // squashed, leaving a hard-edged rectangle poking past the
        // button's own rounded corners while growing). Clipping it here
        // instead, on the button itself, needs no matching math on the
        // fill at all. Safe only because `loading` always sets
        // `disabled`, and a disabled button can't receive focus to begin
        // with -- otherwise this would risk cutting off the focus-visible
        // ring too.
        loading && loadingVariant === "progress" && "overflow-hidden",
      )}
      {...props}
    >
      {loading && !asChild ? (
        loadingVariant === "progress" ? (
          <>
            <span
              aria-hidden="true"
              className={cn(
                // No scale-x-0/origin-left utilities here on purpose: those
                // compose into `transform` via Tailwind's own --tw-scale-x
                // custom property, and layering the progress-fill keyframe
                // animation (which sets the literal `transform` property
                // every frame, starting from its own 0% scaleX(0)) on top
                // of that composition rendered this at zero width in every
                // browser measurement (offsetWidth/computed width were
                // still correct -- only the actual painted/measured box
                // collapsed). A plain `[transform-origin:left]` + the
                // keyframes' own scaleX(0) starting frame is the same end
                // state with nothing for the animation to conflict with.
                "absolute inset-y-0 left-0 w-full [transform-origin:left] animate-[progress-fill_1.6s_ease-in-out_infinite]",
                progressFill.fill,
              )}
            />
            {/* The label itself "paints" left-to-right in sync with the
                fill: a normal-colored base copy, plus a second copy in
                the solid-sibling's foreground color clipped by a sibling
                whose WIDTH (not transform -- scaling would squash the
                text) grows on the same 1.6s keyframe curve as the fill
                above. grid-area:1/1 on both stacks them exactly on top of
                each other without needing to measure/position manually. */}
            <span className="relative z-10 grid">
              <span className="[grid-area:1/1]">{children}</span>
              {progressFill.text && (
                <span
                  aria-hidden="true"
                  className="[grid-area:1/1] w-0 animate-[progress-fill-width_1.6s_ease-in-out_infinite] overflow-hidden whitespace-nowrap"
                >
                  <span className={progressFill.text}>{children}</span>
                </span>
              )}
            </span>
          </>
        ) : (
          <>
            <Loader2
              className="absolute inset-0 m-auto size-4 animate-spin"
              aria-hidden="true"
            />
            <span className="opacity-0">{children}</span>
          </>
        )
      ) : (
        children
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
