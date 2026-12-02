"use client";

import { format, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/design-system/button";
import { Calendar } from "@/components/design-system/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  /** ISO date string ("yyyy-MM-dd"), the same contract every other date
   * field in the app already uses (assign-officer's startDate, etc.) --
   * same shape as Combobox's string value/onValueChange, just a date. */
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Replaces the native <input type="date"> used across the app: that control
 * renders the browser/OS's own unstyled picker (English month names, a
 * different look per browser) instead of anything matching the rest of the
 * design system. This is the Combobox trigger pattern (PopoverTrigger asChild
 * over a secondary-outline Button, so FormField's [data-slot=popover-trigger]
 * rule gives it the same h-11 height as every other field) with a Calendar
 * popover instead of a searchable list.
 */
export function DatePicker({
  value,
  onValueChange,
  placeholder = "Seleccionar fecha…",
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedDate = value
    ? parse(value, "yyyy-MM-dd", new Date())
    : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary-outline"
          disabled={disabled}
          className={cn(
            "w-full justify-between font-normal focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">
            {selectedDate ? format(selectedDate, "dd/MM/yyyy") : placeholder}
          </span>
          <CalendarIcon className="ml-2 h-4 w-4 shrink-0 text-lupita-blue" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            onValueChange?.(date ? format(date, "yyyy-MM-dd") : "");
            setOpen(false);
          }}
          autoFocus
        />
        <div className="flex items-center justify-between border-t px-3 py-2">
          <button
            type="button"
            onClick={() => {
              onValueChange?.("");
              setOpen(false);
            }}
            className="cursor-pointer text-sm text-lupita-blue hover:underline"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={() => {
              onValueChange?.(format(new Date(), "yyyy-MM-dd"));
              setOpen(false);
            }}
            className="cursor-pointer text-sm text-lupita-blue hover:underline"
          >
            Hoy
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
