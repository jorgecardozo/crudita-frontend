import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { Typography } from "@/components/design-system/typography";

export interface BreadcrumbItem {
  label: string;
  /** Omitted on the last item -- that one renders as plain text, the
   * current page, not a link back to itself. */
  href?: string;
}

/**
 * Same breadcrumb row on every detail/history page (officer detail, POS
 * detail, the two global Historial pages) -- pulled out once that markup
 * had been copy-pasted into a 4th file.
 */
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 && <ChevronRight className="size-3.5" />}
          {item.href ? (
            <Link href={item.href} className="text-lupita-blue hover:underline">
              {item.label}
            </Link>
          ) : (
            <Typography variant="body2" component="span">
              {item.label}
            </Typography>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
