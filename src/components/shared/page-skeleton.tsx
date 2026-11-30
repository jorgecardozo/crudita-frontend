// Libs

import { TableSkeleton } from "@/components/shared/table-skeleton";
import { cn } from "@/lib/utils";

function Block({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded bg-muted", className)} />;
}

interface PageSkeletonProps {
  /** Width class of the title placeholder (matches each view's heading). */
  titleWidth?: string;
  /** Show a "Nuevo …" create-button skeleton next to the filter toggle. */
  createButton?: boolean;
  /** Filter-field placeholders shown while the bar is closed (toggle only). */
  showFilterFields?: boolean;
  filterFields?: number;
  rows?: number;
  columns?: number;
  className?: string;
}

/**
 * Per-component page skeleton: title, header actions (create button + filter
 * toggle), optional filter fields and the table each render their own
 * skeleton so the view keeps its structure while loading.
 */
export function PageSkeleton({
  titleWidth = "w-48",
  createButton = false,
  showFilterFields = false,
  filterFields = 2,
  rows = 6,
  columns = 6,
  className,
}: PageSkeletonProps) {
  return (
    <section className={cn("space-y-4", className)}>
      {/* Title + header actions (matches FilterPanel's title row) */}
      <div className="flex items-center justify-between">
        <Block className={cn("h-8", titleWidth)} />
        <div className="flex items-center gap-2">
          {createButton && <Block className="h-9 w-44" />}
          <Block className="h-9 w-9" />
        </div>
      </div>

      {/* Filter fields skeleton (only if the bar would render open) */}
      {showFilterFields && (
        <div className="flex flex-wrap justify-end items-end gap-3">
          {Array.from({ length: filterFields }, (_, i) => `f${i}`).map(
            (key) => (
              <div key={key} className="flex flex-col gap-1">
                <Block className="h-3 w-16" />
                <Block className="h-8 w-44" />
              </div>
            ),
          )}
        </div>
      )}

      <TableSkeleton rows={rows} columns={columns} withHeader={false} />
    </section>
  );
}
