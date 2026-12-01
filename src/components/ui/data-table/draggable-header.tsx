"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { flexRender, type Header } from "@tanstack/react-table";
import { GripVertical, Pin } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { getPinningStyle } from "./column-pinning";

interface DraggableTableHeadProps<TData, TValue> {
  header: Header<TData, TValue>;
  isLast: boolean;
}

export function DraggableTableHead<TData, TValue>({
  header,
  isLast,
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
      <div className="flex items-center gap-1">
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
        {/* min-w-0 + max-w-20 cap this label's own contribution to the
            column's width: under table-layout:auto, a <th>'s un-truncated
            text otherwise sets the column's MINIMUM width regardless of
            what the body rows need, which is how "Nombre y apellido" (an
            unusually long label) ballooned its whole column -- most
            visible once it landed pinned next to other such columns.
            Measured directly: capping just the label at 80px brought that
            column from 223px down to 130px, matching its siblings; a
            looser cap (192px) didn't bite since the full label already
            fit under it. Truncation only kicks in past the cap -- nothing
            in the body's own data is this long, so the column still
            grows to fit that normally. */}
        <span className="inline-flex min-w-0 max-w-20 flex-1 items-center truncate">
          {header.isPlaceholder
            ? null
            : flexRender(header.column.columnDef.header, header.getContext())}
        </span>
        <button
          type="button"
          onClick={() => column.pin(isPinned ? false : "left")}
          aria-label={isPinned ? "Desfijar columna" : "Fijar columna"}
          aria-pressed={Boolean(isPinned)}
          className={cn(
            "shrink-0 transition-colors hover:text-lupita-blue",
            isPinned ? "text-lupita-blue" : "text-muted-foreground/40",
          )}
        >
          <Pin className={cn("size-3.5", isPinned && "fill-current")} />
        </button>
      </div>
    </TableHead>
  );
}
