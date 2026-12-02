import { cn } from "@/lib/utils";

/**
 * The one shared "gray pulsing block" primitive -- TableSkeleton and
 * page-skeleton.tsx each rolled their own `animate-pulse rounded bg-muted`
 * div before this existed. Any design-system component's own loading
 * placeholder (ButtonSkeleton, an input/select skeleton, a row of these
 * for a table) should compose from this one, not repeat the same three
 * classes again.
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
