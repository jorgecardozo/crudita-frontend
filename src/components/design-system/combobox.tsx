"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/design-system/button";
import { Input } from "@/components/design-system/input";
import { Typography } from "@/components/design-system/typography";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface ComboboxOption {
  label: string;
  value: string;
}

interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
}

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Seleccionar…",
  searchPlaceholder = "Buscar…",
  emptyMessage = "Sin resultados.",
  disabled = false,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase()),
  );

  const selectedLabel = options.find((opt) => opt.value === value)?.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary-outline"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            // focus-visible override: same reasoning as FormInput/Select's
            // own -- Button's default ring is Santander red, and this
            // trigger is a form field as far as the user tabbing through
            // it is concerned, so it should focus the same lupita-blue
            // every other field does, not look like a validation error.
            "w-full justify-between font-normal focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">{selectedLabel ?? placeholder}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-lupita-blue" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        {/* Search input -- focus-visible override: same reasoning as
            FormInput's (Input's own default ring is Santander red,
            reserved for destructive/brand accents, not this app's
            lupita-blue interactive color). */}
        <div className="p-2 border-b">
          <Input
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 focus-visible:border-lupita-blue focus-visible:ring-lupita-blue/50"
          />
        </div>

        {/* Options list -- hover/selected both in lupita-blue, matching
            every other dropdown/menu in the app (DropdownMenuItem,
            ColumnsToggle's checkboxes): this used the generic shadcn
            hover:bg-accent gray instead, the one selector left out when
            the rest got unified. */}
        <div className="max-h-60 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <Typography variant="subtitle2" className="py-4 text-center">
              {emptyMessage}
            </Typography>
          ) : (
            filtered.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => {
                  onValueChange?.(opt.value === value ? "" : opt.value);
                  setOpen(false);
                  setSearch("");
                }}
                className={cn(
                  "relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none",
                  "hover:bg-lupita-blue/10 hover:text-lupita-blue",
                  opt.value === value &&
                    "bg-lupita-blue/10 font-medium text-lupita-blue",
                )}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    opt.value === value ? "opacity-100" : "opacity-0",
                  )}
                />
                {opt.label}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
