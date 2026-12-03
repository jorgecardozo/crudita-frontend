// Components
import { Avatar } from "@/components/design-system/avatar";
import { Badge } from "@/components/design-system/badge";
import { Skeleton } from "@/components/design-system/skeleton";
import { glassCardClassName } from "@/components/shared/page-header";
// Utils
import { cn } from "@/lib/utils";

interface DetailHeaderSkeletonProps {
  /** officers/[id] and points-of-sale/[id] both render a second
   * avatar+name block (Oficial/Supervisor vigente) only when that relation
   * actually exists -- shown here too since this is a *likely* shape, not
   * a guaranteed one. */
  withSecondaryAvatar?: boolean;
  className?: string;
}

/**
 * The top of every detail page (officers/[id], points-of-sale/[id]):
 * breadcrumb + title + "Volver", then the glass-card identity header
 * (avatar, name, badge, optional "vigente" chip). Was wrongly rendered as
 * PageSkeleton -- a LIST page's skeleton (filters + a wide table) -- while
 * these two routes' loading.tsx waited on a detail page instead.
 */
export function DetailHeaderSkeleton({
  withSecondaryAvatar = true,
  className,
}: DetailHeaderSkeletonProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        {/* Matches Button's own sm size (h-9) -- "Volver" is the only
            button this placeholder stands in for. */}
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>

      <header
        className={cn(
          glassCardClassName,
          "flex flex-wrap items-center gap-4 p-4",
        )}
      >
        <Avatar size="lg" skeleton />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-6 w-56" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-40" />
            <Badge skeleton className="min-w-20" />
          </div>
        </div>
        {withSecondaryAvatar && (
          <div className="flex w-full shrink-0 items-center gap-3 border-t pt-4 sm:w-auto sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
            <Avatar size="sm" skeleton />
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
