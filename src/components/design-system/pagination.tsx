"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/design-system/button";
import { Input } from "@/components/design-system/input";
import { Typography } from "@/components/design-system/typography";
import { cn } from "@/lib/utils";

interface PaginationProps {
  /** 0-based. */
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  onPageIndexChange: (pageIndex: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  canPreviousPage: boolean;
  canNextPage: boolean;
  className?: string;
}

/**
 * DataTable's own pagination bar, pulled out as its own component: "Página
 * X de Y", a debounced page-size input, and the first/previous/next/last
 * buttons. Takes plain pageIndex/pageSize numbers and callbacks -- no
 * react-table or URL-state knowledge -- so the caller (DataTable today,
 * anything else that ever needs to page through a list later) owns
 * wiring it to its own state.
 */
export function Pagination({
  pageIndex,
  pageCount,
  pageSize,
  onPageIndexChange,
  onPageSizeChange,
  canPreviousPage,
  canNextPage,
  className,
}: PaginationProps) {
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSize));

  useEffect(() => {
    setPageSizeInput(String(pageSize));
  }, [pageSize]);

  const clampPageSize = (value: number) =>
    Math.min(Math.max(Math.floor(value) || 10, 1), 200);

  const applyPageSizeInput = () => {
    onPageSizeChange(clampPageSize(Number(pageSizeInput)));
  };

  // Debounce free-typed page sizes so the caller's state updates as the
  // user types, not only on blur/Enter.
  // biome-ignore lint/correctness/useExhaustiveDependencies: debounce debe dispararse solo al tipear, no al aplicar el size
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (pageSizeInput.trim() !== "") {
        onPageSizeChange(clampPageSize(Number(pageSizeInput)));
      }
    }, 500);
    return () => clearTimeout(timeout);
  }, [pageSizeInput]);

  return (
    <div className={cn("flex items-center justify-between px-2", className)}>
      <div className="flex items-center gap-3">
        <Typography variant="subtitle2" component="span">
          Página {pageIndex + 1} de {pageCount}
        </Typography>
        {/* biome-ignore lint/a11y/noLabelWithoutControl: Input renders a real native <input>, so wrapping it IS a valid implicit label association -- Biome can't see through the component to confirm that statically. */}
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Filas por página
          <Input
            className="h-8 w-16"
            min={1}
            onChange={(event) => setPageSizeInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyPageSizeInput();
              }
            }}
            type="number"
            value={pageSizeInput}
          />
        </label>
      </div>
      <div className="flex items-center gap-1">
        <Button
          aria-label="Primera página"
          variant="secondary-outline"
          size="icon-sm"
          onClick={() => onPageIndexChange(0)}
          disabled={!canPreviousPage}
        >
          <ChevronsLeft className="size-4" />
        </Button>
        <Button
          aria-label="Página anterior"
          variant="secondary-outline"
          size="icon-sm"
          onClick={() => onPageIndexChange(pageIndex - 1)}
          disabled={!canPreviousPage}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          aria-label="Página siguiente"
          variant="secondary-outline"
          size="icon-sm"
          onClick={() => onPageIndexChange(pageIndex + 1)}
          disabled={!canNextPage}
        >
          <ChevronRight className="size-4" />
        </Button>
        <Button
          aria-label="Última página"
          variant="secondary-outline"
          size="icon-sm"
          onClick={() => onPageIndexChange(pageCount - 1)}
          disabled={!canNextPage}
        >
          <ChevronsRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
