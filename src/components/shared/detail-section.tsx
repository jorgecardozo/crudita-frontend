import type { ReactNode } from "react";
import { Avatar } from "@/components/design-system/avatar";
import { Skeleton } from "@/components/design-system/skeleton";
import { Typography } from "@/components/design-system/typography";
import { cn } from "@/lib/utils";

/**
 * The card shell every detail/history page uses: icon chip + title +
 * one-line description, same shape as the officer/POS detail pages
 * (src/app/(dashboard)/officers/[id]/page.tsx and the points-of-sale
 * equivalent) -- pulled out here once those grew a 3rd and 4th usage
 * (the global Historial de Supervisores / Historial de Puntos de Venta
 * pages) instead of copy-pasting a local Section into each new page.
 */
export function Section({
  icon: Icon,
  title,
  description,
  titleExtra,
  children,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  titleExtra?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-xl border bg-card p-4 shadow-sm", className)}
    >
      <div className="mb-3 flex items-start gap-3">
        <Avatar size="sm">
          <Icon className="size-4" />
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <Typography variant="h4">{title}</Typography>
            {titleExtra}
          </div>
          <Typography variant="caption">{description}</Typography>
        </div>
      </div>
      {children}
    </section>
  );
}

/** Plain "N registros" count, right-aligned next to a Section's title. */
export function RecordCount({ count }: { count: number }) {
  return (
    <Typography variant="caption" component="span" className="shrink-0">
      {count} {count === 1 ? "registro" : "registros"}
    </Typography>
  );
}

/**
 * Section's own shell (icon chip + title + description), loading --
 * `children` takes whatever the real section holds (a <dl> of InfoRows
 * below is the fallback, matching most Sections' own content; a few pass
 * a TableSkeleton instead, same as the real Section would render a table).
 */
export function SectionSkeleton({
  rows = 5,
  children,
  className,
}: {
  rows?: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-xl border bg-card p-4 shadow-sm", className)}
    >
      <div className="mb-3 flex items-start gap-3">
        <Avatar size="sm" skeleton />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
      {children ?? (
        <dl>
          {Array.from({ length: rows }, (_, i) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-size placeholder list, nothing to key on but position
              key={i}
              className="grid grid-cols-[minmax(8rem,1fr)_minmax(0,2fr)] gap-2 border-b py-1.5 last:border-0"
            >
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
