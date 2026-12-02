import { Skeleton } from "@/components/design-system/skeleton";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  default: "h-10 w-28",
  xs: "h-6 w-16",
  sm: "h-9 w-24",
  lg: "h-11 w-32",
  icon: "size-8",
  "icon-xs": "size-6",
  "icon-sm": "size-7",
  "icon-lg": "size-9",
} as const;

/**
 * Matches Button's own rounded-lg + size dimensions exactly, so a page
 * that renders this in place of a real Button (e.g. while the data a
 * button's label/visibility depends on is still loading) doesn't shift
 * layout once the real one mounts.
 */
function ButtonSkeleton({
  size = "default",
  className,
}: {
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}) {
  return (
    <Skeleton className={cn("rounded-lg", SIZE_CLASSES[size], className)} />
  );
}

export { ButtonSkeleton };
