
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent, SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";

// ──────────────────────────────────────
// UnifiedFilterBar — Shared filter component for all ABMs
// ──────────────────────────────────────
// Renders filter inputs and syncs their values with URL Search Params so that:
//   - Server Components can read them via `searchParams`
//   - Links are shareable
//   - Browser back/forward works
//
// Two visual modes:
//   "inline" — All filters displayed in a single row (Supervisors, Officers)
//   "sheet"  — TODO: Extend to open a Sheet panel for many filters (Points of Sale)

// ── Filter field definition ──

export type FilterType = "text" | "select";

export interface FilterField {
  /** Key used as the URL search param (e.g. "lastName", "status") */
  key: string;
  /** Human-readable label */
  label: string;
  /** Input type */
  type: FilterType;
  /** Placeholder text for text inputs */
  placeholder?: string;
  /** Options for select filters */
  options?: { label: string; value: string }[];
  /** Default value (applied when the page first loads) */
  defaultValue?: string;
}

interface UnifiedFilterBarProps {
  filters: FilterField[];
  className?: string;
}

export function UnifiedFilterBar({ filters, className }: UnifiedFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Build a new query string and push it to the URL
  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [searchParams, pathname, router],
  );

  const clearAll = useCallback(() => {
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  }, [pathname, router]);

  const hasActiveFilters = filters.some((f) => searchParams.has(f.key));

  return (
    <div
      className={cn(
        "flex flex-wrap justify-end items-end gap-3",
        isPending && "opacity-70",
        className,
      )}
    >
      {filters.map((filter) => {
        const currentValue =
          searchParams.get(filter.key) ?? filter.defaultValue ?? "";

        if (filter.type === "text") {
          return (
            <div key={filter.key} className="flex flex-col gap-1">
              <label
                htmlFor={`filter-${filter.key}`}
                className="text-xs font-medium text-muted-foreground"
              >
                {filter.label}
              </label>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id={`filter-${filter.key}`}
                  placeholder={filter.placeholder ?? filter.label}
                  defaultValue={currentValue}
                  className="h-8 w-44 pl-7"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      updateParam(filter.key, e.currentTarget.value);
                    }
                  }}
                  onBlur={(e) => {
                    if (e.currentTarget.value !== currentValue) {
                      updateParam(filter.key, e.currentTarget.value);
                    }
                  }}
                />
              </div>
            </div>
          );
        }

        if (filter.type === "select" && filter.options) {
          const selectValue = searchParams.get(filter.key) || "all";

          return (
            <div key={filter.key} className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">
                {filter.label}
              </label>
              <Select
                value={selectValue}
                onValueChange={(val) => updateParam(filter.key, val)}
              >
                <SelectTrigger className="h-8 w-40">
                  <SelectValue placeholder={filter.label} />
                </SelectTrigger>
                <SelectContent position={"popper"}>
                  <SelectGroup>
                    <SelectItem value="all">Todos</SelectItem>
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



