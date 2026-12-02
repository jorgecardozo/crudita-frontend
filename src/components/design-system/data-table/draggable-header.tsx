"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Header } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  GripVertical,
  MoreHorizontal,
  Pin,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/design-system/dropdown-menu";
import { TableHead } from "@/components/design-system/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/design-system/tooltip";
import { cn } from "@/lib/utils";
import { getPinningStyle } from "./column-pinning";

interface DraggableTableHeadProps<TData, TValue> {
  header: Header<TData, TValue>;
  isLast: boolean;
  /** How many leaf columns are currently visible -- the "Ocultar columna"
   * menu item disables itself rather than let the table collapse to zero
   * columns, same rule ColumnsToggle applies. */
  visibleLeafCount: number;
}

export function DraggableTableHead<TData, TValue>({
  header,
  isLast,
  visibleLeafCount,
}: DraggableTableHeadProps<TData, TValue>) {
  const column = header.column;
  const { isPinned, isLastPinned, style: pinStyle } = getPinningStyle(column);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id });

  // meta.label is the one source of truth for a column's display label now
  // (see react-table.d.ts): sort/pin/hide all moved into the "..." menu
  // below, so columns.tsx no longer needs a per-column `header` render
  // prop just to show a sortable label -- the string fallback here only
  // matters for a column that sets neither (e.g. DataTable's own tests).
  const label =
    column.columnDef.meta?.label ??
    (typeof column.columnDef.header === "string"
      ? column.columnDef.header
      : column.id);
  const sorted = column.getIsSorted();
  const canSort = column.getCanSort();
  const canHide = column.getCanHide();
  const isLastVisible = visibleLeafCount === 1;
  const hasMenu = canSort || canHide;

  return (
    <TableHead
      ref={setNodeRef}
      isLast={isLast}
      style={{
        ...pinStyle,
        transform: CSS.Translate.toString(transform),
        transition,
        // Dragged header floats above every other cell; a pinned header
        // already needs to stay above scrolling body cells (zIndex: 1 from
        // getPinningStyle), dragging needs to beat that too.
        zIndex: isDragging ? 20 : isPinned ? 1 : undefined,
        opacity: isDragging ? 0.6 : undefined,
      }}
      className={cn(
        isPinned && "bg-table-header",
        isLastPinned && "border-r-2 border-r-lupita-blue/40",
      )}
    >
      <div className="flex w-full items-center gap-1">
        <button
          type="button"
          // touch-none: without it, touch/pointer drag on mobile scrolls
          // the page instead of picking up the column (dnd-kit's own
          // recommendation for drag handles).
          className="shrink-0 cursor-grab touch-none text-muted-foreground/40 transition-colors hover:text-lupita-blue active:cursor-grabbing"
          aria-label="Mover columna"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3.5" />
        </button>
        {/* Direct shortcut, not just the "Fijar columna" item inside the
            "..." menu below: pinning is common enough to deserve a
            one-click toggle right next to the drag handle instead of
            always going through the dropdown. */}
        <button
          type="button"
          onClick={() => column.pin(isPinned ? false : "left")}
          aria-label={isPinned ? "Desfijar columna" : "Fijar columna"}
          aria-pressed={Boolean(isPinned)}
          className={cn(
            "shrink-0 cursor-pointer transition-colors hover:text-lupita-blue",
            isPinned ? "text-lupita-blue" : "text-muted-foreground/40",
          )}
        >
          <Pin className={cn("size-3.5", isPinned && "fill-current")} />
        </button>
        {/* min-w-0 + max-w-36 cap this label's own contribution to the
            column's width: under table-layout:auto, a <th>'s un-truncated
            text otherwise sets the column's MINIMUM width regardless of
            what the body rows need. 144px comfortably fits every current
            label (longest is "Nombre y apellido" at ~140px) -- it's a
            ceiling for pathologically long future labels, not a target;
            the label still shrinks below it via truncate whenever the
            column itself is narrower (e.g. a body column of short values
            with this column pinned tight against others).
            No flex-1 here (default flex: 0 1 auto instead): the label
            should grow to its own natural content width first, not share
            growth 50/50 with the trailing spacer below -- that 50/50 split
            was truncating short labels like "Estado" even with plenty of
            room, since the spacer greedily claimed half the slack before
            the label got to use any of it. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex min-w-0 max-w-36 items-center gap-1 truncate font-bold text-lupita-blue">
              <span className="min-w-0 truncate">{label}</span>
              {sorted === "asc" ? (
                <ArrowUp className="size-3 shrink-0 opacity-70" />
              ) : sorted === "desc" ? (
                <ArrowDown className="size-3 shrink-0 opacity-70" />
              ) : null}
            </span>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
        {/* Absorbs whatever width the label's own max-w-20 cap couldn't --
            a short label (e.g. "Estado") in a column widened by its own
            body content would otherwise leave the "..." button (and the
            pipe divider past it) stranded with dead space before the
            cell's real right edge instead of sitting flush against it. */}
        <span className="min-w-0 flex-1" />
        {hasMenu && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Opciones de columna"
                className="shrink-0 cursor-pointer text-muted-foreground/40 transition-colors hover:text-lupita-blue"
              >
                <MoreHorizontal className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            {/* align="start": content's LEFT edge lines up with the
                trigger's, so the panel grows rightward over the NEXT
                column(s) instead of back over this column's own header --
                align="end" did the opposite and covered the very label
                this menu configures. w-56 (matching ColumnsToggle) gives
                each item enough room to stay on one line instead of
                wrapping "Fijar columna" into two. */}
            <DropdownMenuContent align="start" className="w-56">
              {canSort && (
                <DropdownMenuItem
                  onClick={() => column.toggleSorting(sorted === "asc")}
                >
                  {sorted === "asc" ? (
                    <ArrowDown className="mr-2 size-3.5" />
                  ) : (
                    <ArrowUp className="mr-2 size-3.5" />
                  )}
                  {sorted === "asc"
                    ? "Ordenar descendente"
                    : "Ordenar ascendente"}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => column.pin(isPinned ? false : "left")}
              >
                <Pin
                  className={cn("mr-2 size-3.5", isPinned && "fill-current")}
                />
                {isPinned ? "Desfijar columna" : "Fijar columna"}
              </DropdownMenuItem>
              {canHide && (
                <DropdownMenuItem
                  disabled={isLastVisible}
                  onClick={() => column.toggleVisibility()}
                >
                  <EyeOff className="mr-2 size-3.5" />
                  Ocultar columna
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </TableHead>
  );
}
