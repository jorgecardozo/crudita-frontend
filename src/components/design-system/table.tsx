"use client";

import type * as React from "react";

import { cn } from "@/lib/utils";

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    // No overflow-x-auto here: DataTable's own flex-1 wrapper around
    // this already is the horizontal scroll container, sized to fill
    // the page's remaining height. A second overflow-x-auto on THIS
    // div -- sized only to the table's own content, a handful of rows
    // tall -- would put the native horizontal scrollbar at the bottom
    // of that short box instead, floating right under the last row
    // instead of at the bottom of the (taller) card around it.
    <div data-slot="table-container" className="relative w-full">
      <table
        data-slot="table"
        // min-w-full (not w-full): w-full forces the table to exactly
        // match the container's width even when table-layout:auto's
        // actual column content needs less -- the browser then has to
        // invent somewhere to put the leftover space, and it dumped
        // almost all of it into one arbitrary column ("Nombre y
        // apellido" ballooned to ~280px despite ~130px of real content).
        // min-w-full still fills the container when content genuinely
        // needs it (or exceeds it, triggering the wrapper's horizontal
        // scroll), it just stops forcing a stretch that isn't needed.
        className={cn("min-w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-table-header [&_tr]:border-b", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        // "group" so a pinned cell (which needs its own opaque background
        // to stay readable while sticky) can still pick up the row's hover
        // tint via group-hover, instead of its solid bg hiding it.
        "group border-b border-table-border transition-colors data-[state=selected]:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

function TableHead({
  className,
  children,
  isLast,
  ref,
  ...props
}: React.ComponentProps<"th"> & {
  isLast?: boolean;
  ref?: React.Ref<HTMLTableCellElement>;
}) {
  return (
    <th
      ref={ref}
      data-slot="table-head"
      className={cn(
        // last:pr-6 (not the plain px-2 8px): the last column's own "···"
        // menu sat right against the card's rounded border with only 8px
        // to spare, visibly tighter than the first column's 44px (see
        // TableCell below) -- this matches that same breathing room on
        // the header side.
        // first:pl-4: the SAME 8px (px-2) reads tighter here than it does
        // between two columns -- a straight pipe separator in the middle
        // doesn't compete with anything, but the card's own rounded-lg
        // corner visually eats into that left padding right where the
        // grip icon sits, so the first column needs a bit more to read as
        // evenly spaced as the rest.
        "h-10 px-2 text-left align-middle font-bold whitespace-nowrap text-lupita-blue first:pl-4 last:pr-6 [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    >
      {/* w-full (not inline-flex shrink-wrap): DraggableTableHead's own
          trailing spacer carries flex-1, so once this wrapper spans the
          whole cell, that slack lands on the spacer and pushes the "..."
          button and the pipe below out to the cell's real right edge,
          instead of both sitting right after a short label with dead
          space (e.g. "Estado") between them and the actual column
          boundary. */}
      <div
        className={cn(
          "relative flex w-full items-center",
          !isLast &&
            "pr-3 after:absolute after:right-0 after:top-1/2 after:h-6 after:w-px after:-translate-y-1/2 after:bg-lupita-blue-border after:content-['']",
        )}
      >
        {children}
      </div>
    </th>
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        // Lives on every cell (not the row) so a pinned cell's own
        // group-hover (needed to show through its opaque bg-background)
        // and a plain cell's hover are exactly one layer of tint each --
        // putting this on TableRow too stacked two translucent layers on
        // pinned cells, reading visibly darker/more saturated than the
        // rest of the row.
        //
        // pl-[44px] (not the plain p-2 left side): DraggableTableHead's
        // drag handle + pin icon push each header's own label 44px in
        // from the cell's left edge (measured directly), so a cell's
        // plain p-2 (8px) left it visibly left of the title above it --
        // this matches that same 44px so body content starts right under
        // its header's label, not under the drag handle.
        // last:pr-6: same reasoning as TableHead's -- the last column's
        // own content (a badge, an action button) otherwise sat only 8px
        // from the card's right edge, noticeably tighter than the first
        // column's 44px.
        "py-2 pr-2 pl-[44px] align-middle whitespace-nowrap group-hover:bg-lupita-blue/5 last:pr-6 [&:has([role=checkbox])]:pr-0 [&:has([role=checkbox])]:pl-2",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
