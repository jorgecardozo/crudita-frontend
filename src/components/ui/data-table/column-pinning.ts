import type { Column } from "@tanstack/react-table";

/**
 * Sticky-left positioning for a pinned column, shared by the header cell
 * (DraggableTableHead) and every body cell in that column — react-table
 * only tracks which columns are pinned and their widths; the actual CSS
 * that keeps them visible while scrolling horizontally is up to us.
 */
export function getPinningStyle<TData>(column: Column<TData, unknown>) {
  const isPinned = column.getIsPinned();
  return {
    isPinned,
    style: isPinned
      ? ({
          position: "sticky",
          left: column.getStart("left"),
        } as const)
      : undefined,
  };
}
