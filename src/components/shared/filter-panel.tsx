"use client";

import { cn } from "@/lib/utils";
import { FilterChips } from "./filter-chips";
import { type FilterField, UnifiedFilterBar } from "./unified-filter-bar";

interface FilterPanelProps {
  filters: FilterField[];
  children?: React.ReactNode;
  headerActions?: React.ReactNode;
  className?: string;
}

/**
 * Buscar (text filters) stays always visible; select-type filters (Estado,
 * etc.) live behind UnifiedFilterBar's own "Filtros" popover now, so there's
 * no separate show/hide toggle here anymore -- that used to gate the whole
 * bar, text search included.
 */
export function FilterPanel({
  filters,
  children,
  headerActions,
  className,
}: FilterPanelProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        {children}

        {headerActions}
      </div>

      {/* Chips on the left (which filter is narrowing the list, and a way
          to drop just that one) share this row with Buscar/Filtros on the
          right -- it already sits directly above the table. */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <FilterChips filters={filters} className="pt-1.5" />
        <UnifiedFilterBar filters={filters} className="ml-auto" />
      </div>
    </div>
  );
}
