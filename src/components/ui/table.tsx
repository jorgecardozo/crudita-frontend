"use client";

import type * as React from "react";

import { cn } from "@/lib/utils";

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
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
        "h-10 px-2 text-left align-middle font-bold whitespace-nowrap text-lupita-blue [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    >
      {/* The pipe sits right after the rendered label (same as
          lupita-frontend's own header wrapper), not at the cell's own
          right edge: <table>'s auto layout can stretch a short column
          (e.g. "DNI") well past its content width to fill 100%, which
          left a big gap between the text and an edge-anchored divider. */}
      <div
        className={cn(
          "relative inline-flex items-center",
          !isLast &&
            "pr-3 after:absolute after:right-0 after:top-1/2 after:h-1/2 after:w-px after:-translate-y-1/2 after:bg-lupita-blue-border after:content-['']",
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
        "p-2 align-middle whitespace-nowrap group-hover:bg-lupita-blue/5 [&:has([role=checkbox])]:pr-0",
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
