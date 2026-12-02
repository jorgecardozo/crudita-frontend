"use client";

// Libraries
import type { ColumnDef, VisibilityState } from "@tanstack/react-table";
import { Columns3 } from "lucide-react";

// Components
import { Button } from "@/components/design-system/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/design-system/dropdown-menu";

// Utils
import { cn } from "@/lib/utils";

interface ColumnsToggleProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  columnVisibility: VisibilityState;
  onColumnVisibilityChange: (next: VisibilityState) => void;
  className?: string;
}

// react-table falls back to accessorKey when a column doesn't set its own
// id -- same resolution, done here directly off the ColumnDef so this
// doesn't need a live table instance at all (see the doc comment below).
function getColumnId<TData>(column: ColumnDef<TData, unknown>): string {
  if (column.id) return column.id;
  if ("accessorKey" in column && typeof column.accessorKey === "string") {
    return column.accessorKey;
  }
  throw new Error("DataTable column is missing both id and accessorKey");
}

/**
 * Same "Columnas" menu lupita-frontend's ColumnsToggle offers (checklist of
 * every hideable column, a trailing check when shown). Takes the column
 * defs + columnVisibility state directly -- not the live react-table
 * instance -- so its caller (FilterPanel, a sibling of the table rather
 * than a descendant of it) can own that state itself and pass the SAME
 * value to both DataTable and this menu. An earlier version threaded the
 * table instance itself across that sibling boundary (via a DOM portal,
 * then via an onTableReady callback + forced re-render) and both hit real
 * synchronization bugs -- react-table hands back the same mutated object
 * every time, so neither approach reliably noticed a later toggle. Plain
 * lifted state has no such race: both sides just read the same prop.
 */
export function ColumnsToggle<TData>({
  columns,
  columnVisibility,
  onColumnVisibilityChange,
  className,
}: ColumnsToggleProps<TData>) {
  const hideableColumns = columns.filter(
    (column) => column.enableHiding !== false,
  );

  if (hideableColumns.length === 0) return null;

  const isVisible = (id: string) => columnVisibility[id] !== false;
  const hiddenCount = hideableColumns.filter(
    (column) => !isVisible(getColumnId(column)),
  ).length;
  const visibleCount = columns.filter((column) =>
    isVisible(getColumnId(column)),
  ).length;

  const toggleColumn = (id: string) => {
    onColumnVisibilityChange({
      ...columnVisibility,
      [id]: !isVisible(id),
    });
  };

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
          const id = getColumnId(column);
          const checked = isVisible(id);
          // Never let the last visible column disappear.
          const isLastVisible = checked && visibleCount === 1;
          const label = column.meta?.label ?? id;
          return (
            <DropdownMenuCheckboxItem
              key={id}
              checked={checked}
              disabled={isLastVisible}
              onCheckedChange={() => toggleColumn(id)}
              onSelect={(e) => e.preventDefault()}
              className={cn(
                // No more focus:bg-lupita-blue/10 override here --
                // DropdownMenuCheckboxItem defaults to it now.
                checked
                  ? "font-bold text-lupita-blue"
                  : "text-muted-foreground",
                isLastVisible && "cursor-not-allowed opacity-60",
              )}
            >
              {label}
            </DropdownMenuCheckboxItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
