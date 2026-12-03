"use client";

import type * as React from "react";
import { Input } from "@/components/design-system/input";
import { Typography } from "@/components/design-system/typography";
import { Label } from "@/components/ui/label";
import { REQUIRED_FIELD_MARK } from "@/lib/ui-labels";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  name: string;
  error?: string;
  required?: boolean;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Select/Combobox always show either a selected value or their own
 * "Seleccionar…" placeholder text inside the control itself, so -- unlike
 * FormInput -- there's nothing to animate: the label just sits
 * permanently in the same notch-on-the-border spot FormInput's label
 * floats UP TO once focused or filled. That's deliberate, not a missed
 * animation: it's what keeps every field's box starting at the same y
 * position in a grid row regardless of control type. A plain label-above
 * (the old approach) pushed Select's own box down by the label's height,
 * while FormInput's floating label lives inside its box -- same row,
 * different box tops.
 */
export function FormField({
  label,
  name,
  error,
  required = false,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("relative", className)}>
      {/* Select's own trigger defaults to h-8/w-fit (right for a compact
          toolbar dropdown, its other context) and Combobox's trigger
          Button defaults to h-8 too -- neither matches FormInput's h-11,
          which is why a Select/Combobox field looked shorter than a plain
          text field right next to it. Forcing both here, once, keeps the
          primitives' own neutral defaults untouched for their other uses
          (there are none in a form today, but this is the only place that
          should own form-field sizing, not Select/Combobox themselves).
          data-slot=popover-trigger, not =button: Combobox's PopoverTrigger
          wraps its Button with asChild, and Radix's own data-slot on the
          wrapper wins over the Button's -- targeting =button alone silently
          missed every Combobox (Grupo, Alianza, Provincia, Localidad), which
          is why only those looked shorter than the Selects next to them. */}
      <div className="[&_[data-slot=button]]:h-11 [&_[data-slot=button]]:w-full [&_[data-slot=popover-trigger]]:h-11 [&_[data-slot=popover-trigger]]:w-full [&_[data-slot=select-trigger]]:h-11 [&_[data-slot=select-trigger]]:w-full">
        {children}
      </div>
      <Label
        htmlFor={name}
        className="pointer-events-none absolute -top-2 start-3 z-10 scale-75 bg-background px-1 text-sm text-lupita-blue"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-destructive">
            {REQUIRED_FIELD_MARK}
          </span>
        )}
      </Label>
      {error && (
        <Typography variant="caption" className="mt-1 text-destructive">
          {error}
        </Typography>
      )}
    </div>
  );
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
  containerClassName?: string;
  /** Pulsing h-11 placeholder in place of the whole field -- label and
   * floating-label mechanics included, since there's no real value to
   * animate the label around yet. */
  skeleton?: boolean;
}

/**
 * Floating label, not the plain label-above FormField uses for its other
 * children (Select, Combobox already show a value or placeholder text in
 * the same spot a floated label would occupy, so there's nothing to
 * animate there) -- CSS-only via the peer-placeholder-shown trick, no
 * focus/value state tracked in JS:
 *   - The label's OWN classes are its floated resting state (small, up,
 *     blue) -- that's what's visible whenever the input ISN'T both empty
 *     and unfocused.
 *   - peer-placeholder-shown overrides it back down to placeholder size
 *     exactly when the input is empty (:placeholder-shown only matches
 *     when the placeholder text is actually showing, i.e. no value) --
 *     this is also why placeholder defaults to a single space below: an
 *     input with no placeholder attribute never matches
 *     :placeholder-shown, so the label would never rest in that position.
 *   - peer-focus re-floats it even while still empty (Material's usual
 *     "floats on focus, not just on typing" behavior), winning over
 *     peer-placeholder-shown since focus + placeholder-shown can both be
 *     true at once and this comes later in Tailwind's own variant order.
 */
export function FormInput({
  label,
  name,
  error,
  containerClassName,
  className,
  required = false,
  placeholder,
  skeleton = false,
  ...inputProps
}: FormInputProps) {
  if (skeleton) {
    return (
      <div className={containerClassName}>
        <Input skeleton className={cn("h-11", className)} />
      </div>
    );
  }
  return (
    <div className={containerClassName}>
      {/* relative wraps ONLY the input: the label's top-1/2 below is
          "50% of this wrapper's height", so the error message underneath
          -- normal-flow text, not absolutely positioned -- can't be part
          of this box. It was, briefly: sharing one wrapper meant an empty,
          erroring field (one with both the label AND the error message
          rendered) had a taller box than a field with no error, which
          shifted that 50% mark down past the input's own true center --
          exactly the "placeholder sits too low, not centered" look. */}
      <div className="relative">
        <Input
          id={name}
          name={name}
          aria-invalid={!!error}
          // Always a single space, never the caller's example text: the
          // label IS the placeholder here, and showing both at once is
          // what put "Código Prescriptor" and "Ej: 12345" on top of each
          // other when the field was empty. Only exists so
          // :placeholder-shown has something non-empty to match -- an
          // input with no placeholder attribute never matches it, so the
          // label would never rest in its "empty" position at all.
          placeholder=" "
          className={cn(
            // focus-visible override: Input's own default ring is
            // Santander red, reserved elsewhere for destructive/brand
            // accents -- every other interactive bit of this app (tables,
            // dropdowns, filters, tooltips) focuses in lupita-blue
            // instead, and this should match.
            "peer h-11 focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
            error && "border-destructive",
            className,
          )}
          {...inputProps}
        />
        {/* Resting (peer-placeholder-shown, i.e. empty): centered on the
            input's own vertical center, same spot the space-only
            placeholder sits -- scale-100, no background, reads exactly
            like a normal placeholder. Floated (default, and peer-focus
            even while still empty): sits on the input's top border
            instead (-top-2, no translate), scale-75, with bg-background
            to cut through the border line like lupita's notch. */}
        <label
          htmlFor={name}
          className={cn(
            "pointer-events-none absolute start-3 -top-2 z-10 scale-75 bg-background px-1 text-sm text-lupita-blue transition-all duration-200",
            "peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:scale-100 peer-placeholder-shown:bg-transparent peer-placeholder-shown:text-muted-foreground",
            "peer-focus:-top-2 peer-focus:translate-y-0 peer-focus:scale-75 peer-focus:bg-background peer-focus:text-lupita-blue",
          )}
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-destructive">
              {REQUIRED_FIELD_MARK}
            </span>
          )}
        </label>
      </div>
      {error && (
        <Typography variant="caption" className="mt-1 text-destructive">
          {error}
        </Typography>
      )}
    </div>
  );
}
