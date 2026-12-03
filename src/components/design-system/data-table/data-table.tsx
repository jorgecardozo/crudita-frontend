"use client";

import {
  DndContext,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToHorizontalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import {
  type ColumnDef,
  type ColumnPinningState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/design-system/button";
import { Skeleton } from "@/components/design-system/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/design-system/table";
import { Typography } from "@/components/design-system/typography";
import { cn } from "@/lib/utils";
import { getPinningStyle } from "./column-pinning";
import { ColumnsToggle } from "./columns-toggle";
import { DraggableTableHead } from "./draggable-header";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  hidePagination?: boolean;
  rowClassName?: (row: TData) => string | undefined;
  emptyMessage?: string;
  pageCount?: number;
  currentPage?: number;
  pageSize?: number;
  pageParam?: string;
  sizeParam?: string;
  /** Lets a sibling (e.g. FilterPanel, rendered above this table, not an
   * ancestor of it) own this state too, so it can render its own
   * "Columnas" trigger -- right next to Filtros -- reading/writing the
   * exact same visibility state this table renders from. Omit both to
   * let this table manage its own (the fallback row below renders
   * ColumnsToggle itself in that case). */
  columnVisibility?: VisibilityState;
  // Matches useState's own setter shape (plain value OR updater function):
  // react-table always calls this with an updater function (e.g.
  // toggleVisibility does old => ({...old, [id]: value})), so a prop typed
  // as "just a plain value" would silently break here.
  onColumnVisibilityChange?: Dispatch<SetStateAction<VisibilityState>>;
  /** Clicking anywhere in a row (except a link, button, or menu item
   * inside it -- those already do their own thing) calls this with that
   * row's data. */
  onRowClick?: (row: TData) => void;
  /** Renders skeletonRows of pulsing placeholder cells instead of `data`,
   * under the SAME real header (from `columns`) -- a loading.tsx can render
   * the actual PageHeader/column labels immediately (they don't depend on
   * the fetch) and only this part needs to stand in for data that isn't
   * back yet. Pagination hides itself while this is on; there's nothing
   * real to page through yet. */
  loading?: boolean;
  skeletonRows?: number;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  hidePagination = false,
  rowClassName,
  emptyMessage = "Sin resultados.",
  pageCount,
  currentPage,
  pageSize: externalPageSize,
  pageParam = "page",
  sizeParam = "size",
  columnVisibility: controlledColumnVisibility,
  onColumnVisibilityChange: controlledOnColumnVisibilityChange,
  onRowClick,
  loading = false,
  skeletonRows = 5,
}: DataTableProps<TData, TValue>) {
  const isServerPaginated =
    pageCount !== undefined && currentPage !== undefined;

  // Ensure data is always an array
  const safeData = data ?? ([] as TData[]);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlPageIndex = Math.max(
    0,
    Number(searchParams.get(pageParam) ?? "0") || 0,
  );
  const urlPageSize = Number(searchParams.get(sizeParam) ?? "10") || 10;

  const [sorting, setSorting] = useState<SortingState>([]);
  // Column drag-to-reorder + pin-to-left. Local-only (not persisted, not
  // URL-synced) -- unlike sorting/pagination, these are layout tweaks, not
  // something worth sharing via a link.
  const [columnOrder, setColumnOrder] = useState<string[]>([]);
  const [columnPinning, setColumnPinning] = useState<ColumnPinningState>({});
  const [internalColumnVisibility, setInternalColumnVisibility] =
    useState<VisibilityState>({});
  // Controlled by a sibling (e.g. FilterPanel's ColumnsToggle) when given,
  // otherwise this table just manages it alone.
  const columnVisibility =
    controlledColumnVisibility ?? internalColumnVisibility;
  const setColumnVisibility =
    controlledOnColumnVisibilityChange ?? setInternalColumnVisibility;
  // Which column is being dragged right now, and how far (px, horizontal)
  // -- mirrored onto every body cell in that column so the whole column
  // visibly slides together, not just the header cell on its own.
  const [draggingColumnId, setDraggingColumnId] = useState<string | null>(null);
  const [dragDeltaX, setDragDeltaX] = useState(0);

  // DndContext's hidden a11y description div gets its id from an internal
  // useId() call; in dev-mode SSR that counter can land on a different
  // value server vs client (React 19 double-invokes some hooks), so
  // dnd-kit's own docs recommend passing a stable id explicitly instead of
  // letting it generate one.
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Pagination is fully URL-driven (page 0-based + size), so links are
  // shareable in both server- and client-paginated modes.
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;

  const updateUrlParams = (pageIndex: number, pageSize: number) => {
    const params = new URLSearchParams(searchParamsRef.current.toString());
    if (pageIndex > 0) params.set(pageParam, String(pageIndex));
    else params.delete(pageParam);
    if (pageSize !== 10) params.set(sizeParam, String(pageSize));
    else params.delete(sizeParam);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const pagination = isServerPaginated
    ? { pageIndex: currentPage, pageSize: externalPageSize ?? urlPageSize }
    : { pageIndex: urlPageIndex, pageSize: urlPageSize };

  const goToPage = (pageIndex: number) => {
    updateUrlParams(pageIndex, pagination.pageSize);
  };

  const table = useReactTable({
    data: safeData,
    columns,
    state: {
      sorting,
      pagination,
      columnOrder,
      columnPinning,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onColumnOrderChange: setColumnOrder,
    onColumnPinningChange: setColumnPinning,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(pagination) : updater;
      updateUrlParams(next.pageIndex, next.pageSize);
    },
    ...(isServerPaginated
      ? {
          manualPagination: true,
          pageCount,
        }
      : {
          getPaginationRowModel: getPaginationRowModel(),
        }),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    // Page index lives in the URL; a data refresh after navigation must not
    // reset it (react-table auto-resets pageIndex when data changes).
    autoResetPageIndex: false,
  });

  // Columns as currently displayed (pin groups already applied by
  // react-table) -- both the ids SortableContext needs and the fallback
  // "natural order" to seed columnOrder from on the very first drag.
  const headerColumnIds = table
    .getFlatHeaders()
    .map((header) => header.column.id);

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingColumnId(String(event.active.id));
  };

  const handleDragMove = (event: DragMoveEvent) => {
    setDragDeltaX(event.delta.x);
  };

  const resetDragState = () => {
    setDraggingColumnId(null);
    setDragDeltaX(0);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setColumnOrder((previousOrder) => {
        const order = previousOrder.length ? previousOrder : headerColumnIds;
        const oldIndex = order.indexOf(active.id as string);
        const newIndex = order.indexOf(over.id as string);
        if (oldIndex === -1 || newIndex === -1) return previousOrder;
        return arrayMove(order, oldIndex, newIndex);
      });
    }
    resetDragState();
  };

  const [pageSizeInput, setPageSizeInput] = useState(
    String(pagination.pageSize),
  );

  useEffect(() => {
    setPageSizeInput(String(pagination.pageSize));
  }, [pagination.pageSize]);

  const clampPageSize = (value: number) =>
    Math.min(Math.max(Math.floor(value) || 10, 1), 200);

  const applyPageSize = (size: number) => {
    // Read the latest params so an apply fired after a navigation (e.g. a
    // page change inside the debounce window) neither repeats nor reverts it.
    const params = new URLSearchParams(searchParamsRef.current.toString());
    const current = Number(params.get(sizeParam) ?? "10") || 10;
    if (size === current) {
      setPageSizeInput(String(size));
      return;
    }
    params.delete(pageParam);
    if (size !== 10) params.set(sizeParam, String(size));
    else params.delete(sizeParam);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // Debounce free-typed page sizes so the URL updates as the user types.
  // biome-ignore lint/correctness/useExhaustiveDependencies: debounce debe dispararse solo al tipear, no al aplicar el size
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (pageSizeInput.trim() !== "") {
        applyPageSize(clampPageSize(Number(pageSizeInput)));
      }
    }, 500);
    return () => clearTimeout(timeout);
  }, [pageSizeInput]);

  const applyPageSizeInput = () => {
    applyPageSize(clampPageSize(Number(pageSizeInput)));
  };

  const canPreviousPage = isServerPaginated
    ? currentPage > 0
    : table.getCanPreviousPage();
  const canNextPage = isServerPaginated
    ? currentPage < pageCount - 1
    : table.getCanNextPage();
  const displayPageIndex = isServerPaginated
    ? currentPage
    : table.getState().pagination.pageIndex;
  const displayPageCount = isServerPaginated ? pageCount : table.getPageCount();

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* Renders its own fallback row only when nobody is controlling
          columnVisibility from outside -- otherwise a sibling (FilterPanel,
          next to Filtros) renders the ColumnsToggle itself, off the same
          lifted state. */}
      {!controlledOnColumnVisibilityChange && (
        <div className="flex justify-end">
          <ColumnsToggle
            columns={columns as ColumnDef<TData, unknown>[]}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
          />
        </div>
      )}

      {/* ── Table ──
          flex-1: grows to use whatever viewport height the page has beyond
          the filters/pagination, instead of sizing to content only and
          leaving the rest of the screen blank below the pagination bar.
          overflow-y-auto (not -hidden): a flex-1 box has a real, capped
          height now, so a page with more rows than fit needs its own
          scrollbar here rather than clipping rows -- the previous -hidden
          was harmless before only because this box was never actually
          height-constrained. */}
      <div className="flex-1 overflow-x-auto overflow-y-auto rounded-lg border border-table-border">
        {/* DndContext has to wrap the whole Table, not just TableHeader: it
            injects its own accessibility markup (a hidden description div +
            live region) as siblings of its children, which landed as
            invalid direct children of <table> when it was nested one level
            too deep — a real hydration error, not just a lint nit. */}
        <DndContext
          id={dndId}
          sensors={sensors}
          modifiers={[restrictToHorizontalAxis]}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={resetDragState}
        >
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  <SortableContext
                    items={headerColumnIds}
                    strategy={horizontalListSortingStrategy}
                  >
                    {headerGroup.headers.map((header, headerIndex) => (
                      <DraggableTableHead
                        key={header.id}
                        header={header}
                        isLast={headerIndex === headerGroup.headers.length - 1}
                        visibleLeafCount={table.getVisibleLeafColumns().length}
                      />
                    ))}
                  </SortableContext>
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: skeletonRows }, (_, rowIdx) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a fixed-size placeholder list, nothing to key on but position
                  <TableRow key={rowIdx}>
                    {table.getVisibleLeafColumns().map((column, colIdx) => (
                      <TableCell key={column.id}>
                        <Skeleton
                          className="h-4 w-full max-w-32"
                          style={{
                            animationDelay: `${(rowIdx * table.getVisibleLeafColumns().length + colIdx) * 50}ms`,
                          }}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    onClick={
                      onRowClick
                        ? (e) => {
                            // Don't hijack a link, button, or menu item's
                            // own click just because it's inside the row
                            // (the "Acciones" dropdown, a detail-page
                            // link in some cell).
                            if (
                              (e.target as HTMLElement).closest(
                                "a, button, [role='menuitem']",
                              )
                            ) {
                              return;
                            }
                            onRowClick(row.original);
                          }
                        : undefined
                    }
                    className={cn(
                      onRowClick && "cursor-pointer",
                      rowClassName?.(row.original),
                    )}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const { isPinned, isLastPinned, style } = getPinningStyle(
                        cell.column,
                      );
                      // Mirrors the header's own drag transform onto every
                      // body cell in that column, so the whole column
                      // visibly slides together instead of just the
                      // header cell moving on its own.
                      const isDraggingThisColumn =
                        cell.column.id === draggingColumnId;
                      return (
                        <TableCell
                          key={cell.id}
                          style={{
                            ...style,
                            ...(isDraggingThisColumn && {
                              transform: `translateX(${dragDeltaX}px)`,
                              opacity: 0.6,
                              zIndex: 10,
                              position: style?.position ?? "relative",
                            }),
                          }}
                          className={cn(
                            isPinned && "bg-background",
                            isLastPinned &&
                              "border-r-2 border-r-lupita-blue/40",
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  {/* min-h-[50vh] lives on the inner div, not the <td>
                      itself: min-height on a table cell reports correctly
                      from getComputedStyle but Chromium doesn't actually
                      grow the row to it (a long-standing table-layout
                      quirk) -- a plain div respects it reliably, and
                      flex+items-center/justify-center centers the message
                      in that space instead of leaving it pinned to the
                      top of a tall empty box. */}
                  <TableCell colSpan={columns.length} className="p-0">
                    <div className="flex min-h-[50vh] items-center justify-center">
                      <Typography variant="subtitle2">
                        {emptyMessage}
                      </Typography>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </DndContext>
      </div>

      {/* ── Pagination ── */}
      {!hidePagination && !loading && displayPageCount > 0 && (
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <Typography variant="subtitle2" component="span">
              Página {displayPageIndex + 1} de {displayPageCount}
            </Typography>
            <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
              Filas por página
              <input
                className="h-8 w-16 rounded-md border bg-background px-2 text-sm"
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
              onClick={() =>
                isServerPaginated ? goToPage(0) : table.setPageIndex(0)
              }
              disabled={!canPreviousPage}
            >
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              aria-label="Página anterior"
              variant="secondary-outline"
              size="icon-sm"
              onClick={() =>
                isServerPaginated
                  ? goToPage(currentPage - 1)
                  : table.previousPage()
              }
              disabled={!canPreviousPage}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              aria-label="Página siguiente"
              variant="secondary-outline"
              size="icon-sm"
              onClick={() =>
                isServerPaginated ? goToPage(currentPage + 1) : table.nextPage()
              }
              disabled={!canNextPage}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              aria-label="Última página"
              variant="secondary-outline"
              size="icon-sm"
              onClick={() =>
                isServerPaginated
                  ? goToPage(pageCount - 1)
                  : table.setPageIndex(table.getPageCount() - 1)
              }
              disabled={!canNextPage}
            >
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
