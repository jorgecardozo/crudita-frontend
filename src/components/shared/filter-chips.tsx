"use client";

// Libraries
import { X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// Utils
import { setFilterPreference } from "@/lib/filter-state";
import { cn } from "@/lib/utils";
import type { FilterField } from "./unified-filter-bar";

interface FilterChipsProps {
  filters: FilterField[];
  className?: string;
}

/**
 * Same chip row lupita-frontend's FilterChips renders below its search bar:
 * one small removable pill per active filter, so the person can see (and
 * clear) exactly what's currently narrowing the list without opening the
 * Filtros popover or hunting through the search box.
 */
export function FilterChips({ filters, className }: FilterChipsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const removeFilter = (key: string) => {
    setFilterPreference(key, "");
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    params.delete("page");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const chips = filters.flatMap((filter) => {
    const raw = searchParams.get(filter.key);
    if (!raw || raw === filter.defaultValue) return [];

    const displayValue =
      filter.type === "select"
        ? (filter.options?.find((o) => o.value === raw)?.label ?? raw)
        : raw;

    return [{ key: filter.key, label: filter.label, value: displayValue }];
  });

  if (chips.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="flex items-center gap-1.5 rounded-full border border-lupita-blue-border bg-lupita-blue/5 py-1 pl-3 pr-1.5 text-xs text-lupita-blue"
        >
          <span className="whitespace-nowrap font-bold leading-none">
            {chip.label}: {chip.value}
          </span>
          <button
            type="button"
            onClick={() => removeFilter(chip.key)}
            aria-label={`Quitar filtro ${chip.label}`}
            title={`Quitar filtro ${chip.label}`}
            className="flex size-4 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-lupita-blue/15"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
    </div>
  );
}
