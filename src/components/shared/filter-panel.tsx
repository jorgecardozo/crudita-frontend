"use client";

import { cn } from "@/lib/utils";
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

      <UnifiedFilterBar filters={filters} />
    </div>
  );
}
