import { cn } from "@/lib/utils";

/**
 * The one shared "gray pulsing block" primitive -- TableSkeleton and
 * page-skeleton.tsx each rolled their own `animate-pulse rounded bg-muted`
 * div before this existed. Any other loading placeholder should compose
 * from this one (a sized <Skeleton className="h-9 w-24 rounded-lg" />
 * standing in for a button, a row of these for a table, ...) instead of
 * repeating the same three classes again.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };
