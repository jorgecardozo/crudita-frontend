"use client";

import type { Column } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SortableHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  label: string;
  className?: string;
}

export function SortableHeader<TData, TValue>({
  column,
  label,
  className,
}: SortableHeaderProps<TData, TValue>) {
  const sorted = column.getIsSorted();

  return (
    <Button
      variant="ghost"
      size="sm"
      // No -ml-3 here (it used to compensate for the Button's own padding
      // when this was the first element in the header): the drag handle
      // now sits to its left in the header row, and the negative margin
      // pulled this Button's own hit area left into the handle's, so
      // hovering the handle also triggered this Button's ghost-hover.
      //
      // hover:bg-transparent/hover:text-lupita-blue override the "ghost"
      // variant's own hover:bg-muted hover:text-foreground -- the header
      // should stay the same blue whether or not it's hovered, same as a
      // plain (non-sortable) "Estado"/"Acciones" header does.
      className={cn(
        "h-8 min-w-0 font-bold text-lupita-blue hover:bg-transparent hover:text-lupita-blue",
        className,
      )}
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      <span className="truncate">{label}</span>
      {sorted === "asc" ? (
        <ArrowUp className="ml-1 size-3.5 shrink-0" />
      ) : sorted === "desc" ? (
        <ArrowDown className="ml-1 size-3.5 shrink-0" />
      ) : (
        <ArrowUpDown className="ml-1 size-3.5 shrink-0 opacity-50" />
      )}
    </Button>
  );
}
