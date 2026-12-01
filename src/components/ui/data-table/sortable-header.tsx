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
      // hovering the handle also triggered this Button's ghost-hover
      // (gray bg + text-foreground, stomping the blue header color).
      className={cn("h-8 font-bold text-lupita-blue", className)}
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp className="ml-1 size-3.5" />
      ) : sorted === "desc" ? (
        <ArrowDown className="ml-1 size-3.5" />
      ) : (
        <ArrowUpDown className="ml-1 size-3.5 opacity-50" />
      )}
    </Button>
  );
}
