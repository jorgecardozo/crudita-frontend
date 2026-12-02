"use client";

import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import { DayPicker, type DropdownProps } from "react-day-picker";

import { buttonVariants } from "@/components/design-system/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/design-system/select";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

/**
 * Swaps react-day-picker's own Dropdown (a native <select> visually
 * overlaid -- opacity-0 -- on a styled label) for this app's own Select:
 * the native <select> fixed the TRIGGER's look, but its OPEN option list is
 * still painted by the browser/OS and can't be restyled -- the exact native-
 * picker problem DatePicker exists to get away from in the first place.
 */
function MonthYearDropdown({
  options,
  value,
  onChange,
  disabled,
  "aria-label": ariaLabel,
}: DropdownProps) {
  const selected = options?.find((o) => String(o.value) === String(value));
  return (
    <Select
      value={value !== undefined ? String(value) : undefined}
      disabled={disabled}
      onValueChange={(next) => {
        onChange?.({
          target: { value: next },
        } as React.ChangeEvent<HTMLSelectElement>);
      }}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        size="sm"
        className="h-8 border-none bg-transparent px-2 font-medium capitalize shadow-none hover:bg-lupita-blue/10"
      >
        <SelectValue>{selected?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {options?.map((opt) => (
          <SelectItem
            key={opt.value}
            value={String(opt.value)}
            disabled={opt.disabled}
            className="capitalize"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * react-day-picker v9 applies selected/today/outside/disabled state as
 * data-* attributes on the day CELL (the `day` classNames key), not on the
 * nested day BUTTON -- so the lupita-blue selected/today treatment below
 * targets the button via a `[&[data-x=true]>button]` descendant selector
 * from the cell rather than a `selected`/`today` classNames key (those
 * don't exist as separate keys in v9's modifier model, just these
 * attributes on the cell itself).
 *
 * navLayout="around": renders the prev/next buttons flanking the caption
 * (PreviousButton, Caption, NextButton as plain flow siblings) instead of
 * react-day-picker's default separate <nav> rendered BEFORE the month as
 * its own row -- that default is what the first cut of this component
 * fought with absolute positioning and got wrong (arrows overflowing the
 * card). `month` is a 3-column grid (auto/1fr/auto) for that single arrow-
 * caption-arrow row, with month_grid spanning all 3 columns below it --
 * NOT the flex-wrap + basis-full version tried first: a flex-basis:100%
 * item still contributes its *own* content width (the table's, ~224px) to
 * the container's shrink-to-fit sizing in Chrome, and since w-full on the
 * <table> then resolved against that already-inflated width, the whole
 * calendar kept ballooning. Fixing month_grid to a literal pixel width
 * (7 columns × size-8) sidesteps the percentage math entirely.
 *
 * captionLayout="dropdown": month and year each become this app's own
 * Select (see MonthYearDropdown below) instead of plain caption text, so a
 * date far from "today" doesn't need N clicks on the side arrow to reach.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  navLayout = "around",
  captionLayout = "dropdown",
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={es}
      showOutsideDays={showOutsideDays}
      navLayout={navLayout}
      captionLayout={captionLayout}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col gap-2",
        month: "grid grid-cols-[auto_1fr_auto] items-center gap-y-3",
        button_previous: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
        ),
        month_caption:
          "flex items-center justify-center gap-1.5 text-sm font-medium capitalize",
        button_next: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
        ),
        month_grid: "col-span-3 w-fit border-collapse",
        dropdowns: "flex items-center gap-1.5",
        weekdays: "flex",
        weekday:
          "w-8 text-center text-[0.75rem] font-medium capitalize text-muted-foreground",
        week: "mt-1 flex",
        day: cn(
          "p-0 text-center text-sm",
          "[&[data-outside=true]]:text-muted-foreground/50",
          "[&[data-disabled=true]]:text-muted-foreground/50",
          "[&[data-today=true]>button]:border [&[data-today=true]>button]:border-lupita-blue-border",
          "[&[data-selected=true]>button]:bg-lupita-blue [&[data-selected=true]>button]:text-white [&[data-selected=true]>button]:hover:bg-lupita-blue [&[data-selected=true]>button]:hover:text-white",
        ),
        day_button: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "font-normal focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
        ),
        outside: "",
        disabled: "",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClassName }) =>
          orientation === "left" ? (
            <ChevronLeft className={cn("size-4", chevronClassName)} />
          ) : (
            <ChevronRight className={cn("size-4", chevronClassName)} />
          ),
        MonthsDropdown: MonthYearDropdown,
        YearsDropdown: MonthYearDropdown,
      }}
      {...props}
    />
  );
}

export { Calendar };
