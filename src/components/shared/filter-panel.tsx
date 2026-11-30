"use client";

import { ListFilter } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type FilterField, UnifiedFilterBar } from "./unified-filter-bar";

interface FilterPanelProps {
  filters: FilterField[];
  children?: React.ReactNode;
  headerActions?: React.ReactNode;
  className?: string;
}

export function FilterPanel({
  filters,
  children,
  headerActions,
  className,
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const searchParams = useSearchParams();

  const activeCount = filters.filter((f) => searchParams.has(f.key)).length;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Title row */}
      <div className="flex items-center justify-between">
        {children}

        <div className="flex items-center gap-2">
          {headerActions}

          {/* Toggle button with optional active-filter badge */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label={isOpen ? "Ocultar filtros" : "Mostrar filtros"}
              className={cn(
                "h-9 w-9 transition-colors",
                isOpen && "bg-muted text-foreground",
              )}
            >
              <ListFilter className="h-5 w-5" />
            </Button>

            {activeCount > 0 && (
              <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold leading-none text-white">
                <span className="sr-only">
                  {`${activeCount} filtro${activeCount !== 1 ? "s" : ""} activo${activeCount !== 1 ? "s" : ""}`}
                </span>
                <span aria-hidden="true">{activeCount}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible filter bar */}
      {isOpen && <UnifiedFilterBar filters={filters} />}
    </div>
  );
}
