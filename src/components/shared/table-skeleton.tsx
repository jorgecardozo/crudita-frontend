import { cn } from "@/lib/utils";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
  /** Render the title+icon placeholder row (false when a parent skeleton already renders the header). */
  withHeader?: boolean;
}

export function TableSkeleton({
  rows = 5,
  columns = 5,
  className,
  withHeader = true,
}: TableSkeletonProps) {
  const headerKeys = Array.from({ length: columns }, (_, i) => `h${i}`);
  const rowKeys = Array.from({ length: rows }, (_, i) => `r${i}`);
  return (
    <div className={cn("space-y-4", className)}>
      {withHeader && (
        <div className="flex items-center justify-between">
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="h-9 w-9 animate-pulse rounded bg-muted" />
        </div>
      )}

      <div className="rounded-lg border">
        <div className="flex border-b bg-muted/30 px-4 py-3 gap-4">
          {headerKeys.map((key) => (
            <div
              key={key}
              className="h-4 flex-1 animate-pulse rounded bg-muted"
            />
          ))}
        </div>
        {rowKeys.map((rowKey, rowIdx) => (
          <div
            key={rowKey}
            className="flex border-b px-4 py-3 gap-4 last:border-b-0"
          >
            {headerKeys.map((cellKey, colIdx) => (
              <div
                key={cellKey}
                className="h-4 flex-1 animate-pulse rounded bg-muted/60"
                style={{
                  animationDelay: `${(rowIdx * columns + colIdx) * 50}ms`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
