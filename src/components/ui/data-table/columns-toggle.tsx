"use client";

// Libraries
import type { Table } from "@tanstack/react-table";
import { Columns3 } from "lucide-react";

// Components
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Utils
import { cn } from "@/lib/utils";

interface ColumnsToggleProps<TData> {
  table: Table<TData>;
  className?: string;
}

/**
 * Same "Columnas" menu lupita-frontend's ColumnsToggle offers (checklist of
 * every hideable column, a trailing check when shown), ported onto
 * react-table's own built-in column-visibility state instead of a custom
 * useColumnVisibility hook -- the table instance already tracks it.
 * Icon-only trigger (Columns3), matching the Filtros button right next to
 * it rather than lupita's own labeled pill.
 */
export function ColumnsToggle<TData>({
  table,
  className,
}: ColumnsToggleProps<TData>) {
  const hideableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide());

  if (hideableColumns.length === 0) return null;

  const hiddenCount = hideableColumns.filter(
    (column) => !column.getIsVisible(),
  ).length;
  const visibleCount = table.getVisibleLeafColumns().length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            aria-label={
              hiddenCount > 0 ? `Columnas (${hiddenCount} ocultas)` : "Columnas"
            }
            className={cn(
              "h-9 w-9 transition-colors",
              hiddenCount > 0 && "bg-muted text-foreground",
              className,
            )}
          >
            <Columns3 className="h-5 w-5" />
          </Button>

          {hiddenCount > 0 && (
            <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-lupita-blue text-[10px] font-bold leading-none text-white">
              <span className="sr-only">{`${hiddenCount} columna${hiddenCount !== 1 ? "s" : ""} oculta${hiddenCount !== 1 ? "s" : ""}`}</span>
              <span aria-hidden="true">{hiddenCount}</span>
            </span>
          )}
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        {hideableColumns.map((column) => {
          const checked = column.getIsVisible();
          // Never let the last visible column disappear.
          const isLastVisible = checked && visibleCount === 1;
          const header = column.columnDef.meta?.label ?? column.id;
          return (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={checked}
              disabled={isLastVisible}
              onCheckedChange={() => column.toggleVisibility()}
              onSelect={(e) => e.preventDefault()}
              className={cn(
                checked ? "font-bold text-foreground" : "text-muted-foreground",
                isLastVisible && "cursor-not-allowed opacity-60",
              )}
            >
              {header}
            </DropdownMenuCheckboxItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
