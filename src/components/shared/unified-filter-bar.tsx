"use client";

// Libraries
import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

// Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Utils
import {
  clearFilterPreferences,
  getFilterPreference,
  setFilterPreference,
} from "@/lib/filter-state";
import { cn } from "@/lib/utils";

export type FilterType = "text" | "select";

export interface FilterField {
  key: string;
  label: string;
  type: FilterType;
  placeholder?: string;
  options?: { label: string; value: string }[];
  defaultValue?: string;
}

interface UnifiedFilterBarProps {
  filters: FilterField[];
  className?: string;
}

const DEBOUNCE_MS = 400;

/**
 * Controlled text field: local state keeps typing smooth while a debounce
 * commits the value to the URL; external URL changes (Limpiar, shared links,
 * back/forward) sync back into the input.
 */
function FilterTextInput({
  filter,
  value,
  onCommit,
}: {
  filter: FilterField;
  value: string;
  onCommit: (key: string, value: string) => void;
}) {
  const [text, setText] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expanded = isFocused || text.length > 0;

  // URL is the source of truth for externally-triggered changes.
  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const commit = (next: string) => {
    if (timer.current) clearTimeout(timer.current);
    if (next !== value) onCommit(filter.key, next);
  };

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={`filter-${filter.key}`}
        className="text-xs font-medium text-muted-foreground"
      >
        {filter.label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={`filter-${filter.key}`}
          placeholder={expanded ? (filter.placeholder ?? filter.label) : ""}
          value={text}
          aria-label={filter.label}
          className={cn(
            // Overrides Input's own focus-visible:border-ring/ring-ring --
            // --ring is Santander red (oklch hue ~25), fine for an error
            // state, too alarming for just focusing a search box.
            "h-8 pl-7 transition-[width] duration-300 ease-in-out focus-visible:border-lupita-blue-border focus-visible:ring-lupita-blue/30",
            expanded ? "w-80" : "w-36 cursor-pointer",
          )}
          onFocus={() => setIsFocused(true)}
          onChange={(e) => {
            const next = e.currentTarget.value;
            setText(next);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => commit(next), DEBOUNCE_MS);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            commit(e.currentTarget.value);
          }}
        />
      </div>
    </div>
  );
}

export function UnifiedFilterBar({
  filters,
  className,
}: UnifiedFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page");
      // No transition wrapper: letting the navigation suspend is what
      // triggers the view's loading.tsx skeleton during search.
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, pathname, router],
  );

  // Restore the user's last select choices after client-side navigation:
  // the URL is empty again but the in-memory preference survives, so push
  // it back into the URL to keep the server-rendered list consistent.
  useEffect(() => {
    for (const filter of filters) {
      if (filter.type !== "select") continue;
      if (searchParams.has(filter.key)) continue;
      const remembered = getFilterPreference(filter.key);
      if (remembered && remembered !== filter.defaultValue) {
        updateParam(filter.key, remembered);
      }
    }
  }, [filters, searchParams, updateParam]);

  const clearAll = useCallback(() => {
    clearFilterPreferences();
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  const hasActiveFilters = filters.some((f) => searchParams.has(f.key));

  return (
    <div
      className={cn("flex flex-wrap justify-end items-end gap-3", className)}
    >
      {filters.map((filter) => {
        const currentValue =
          searchParams.get(filter.key) ?? filter.defaultValue ?? "";

        if (filter.type === "text") {
          return (
            <FilterTextInput
              key={filter.key}
              filter={filter}
              value={currentValue}
              onCommit={updateParam}
            />
          );
        }

        if (filter.type === "select" && filter.options) {
          const selectValue =
            searchParams.get(filter.key) ??
            getFilterPreference(filter.key) ??
            filter.defaultValue ??
            "";

          return (
            <div key={filter.key} className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {filter.label}
              </span>
              <Select
                value={selectValue}
                onValueChange={(val) => {
                  setFilterPreference(filter.key, val);
                  updateParam(filter.key, val);
                }}
              >
                <SelectTrigger className="h-8 w-40">
                  <SelectValue placeholder={filter.label} />
                </SelectTrigger>
                <SelectContent position={"popper"}>
                  <SelectGroup>
                    {filter.options.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          );
        }

        return null;
      })}

      {/* Clear filters button */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1 text-muted-foreground"
          onClick={clearAll}
        >
          <X className="size-3.5" />
          Limpiar
        </Button>
      )}
    </div>
  );
}
