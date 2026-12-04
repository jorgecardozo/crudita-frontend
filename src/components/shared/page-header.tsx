import type { ReactNode } from "react";
import { Typography } from "@/components/design-system/typography";
import { cn } from "@/lib/utils";

/**
 * Every header card's background: a soft celeste gradient with the
 * Santander flame watermarked behind the content (the before: pseudo-
 * element) instead of the "corporate 3D glass" panels this used to have.
 * public/images/santander-flame-watermark.png is the official flame mark
 * (https://www.santander.com.ar/api/images/logo_santander_share_bb0fc78bf9.png),
 * recolored to lupita-blue with the white background turned fully
 * transparent (every pixel's alpha set from its own whiteness, red ->
 * opaque, white -> transparent) so it tints cleanly over this card's own
 * gradient instead of sitting on a white patch. Shared
 * between PageHeader (list pages) and the identity card on the officer/POS
 * detail pages -- both are "the header card at the top of a screen", just
 * with different content inside.
 *
 * Two recolored copies, not one reused across themes: a flat lupita-blue
 * tint only reads right against its OWN theme's background -- the
 * light-mode asset (lupita-blue light value, #3f8eaf) would barely
 * register against the dark card, so santander-flame-watermark-dark.png
 * is the exact same mark recolored to lupita-blue's dark-mode value
 * (#79c7df) instead, swapped in via dark:before:bg-[url(...)].
 */
export const glassCardClassName = cn(
  "relative isolate overflow-hidden rounded-[18px] border border-[#D4EAF2]",
  "bg-[radial-gradient(ellipse_at_78%_0%,rgba(255,255,255,.97),transparent_48%),linear-gradient(112deg,#E2F3F9_0%,#EFF9FC_52%,#FBFDFE_100%)]",
  "shadow-[0_12px_24px_rgba(56,122,152,.10),0_3px_6px_rgba(56,122,152,.06),inset_0_2px_0_rgba(255,255,255,.98),inset_0_-3px_5px_rgba(112,174,199,.08)]",
  "before:absolute before:-top-[15%] before:right-[8%] before:-z-10 before:h-[130%] before:w-[42%] before:bg-[url('/images/santander-flame-watermark.png')] before:bg-contain before:bg-right before:bg-no-repeat before:opacity-[0.16] before:content-['']",
  "dark:border-border dark:bg-gradient-to-r dark:from-lupita-blue/5 dark:via-card dark:to-card dark:shadow-none dark:before:bg-[url('/images/santander-flame-watermark-dark.png')] dark:before:opacity-[0.14]",
);

export function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  action,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(glassCardClassName, "min-h-[140px] p-6", className)}>
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <Typography
            variant="overline"
            className="text-[#397D9D] dark:text-lupita-blue"
          >
            {eyebrow}
          </Typography>
          <Typography
            variant="h1"
            className="mt-1 text-[#172B35] dark:text-foreground"
          >
            {title}
          </Typography>
          <Typography
            variant="subtitle2"
            className="mt-1 text-[#5D7885] dark:text-muted-foreground"
          >
            {description}
          </Typography>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {action}
          <div className="flex size-14 items-center justify-center rounded-xl border border-white/80 bg-gradient-to-br from-white to-[#E2F3F9] text-lupita-blue shadow-[0_10px_20px_rgba(56,122,152,.15)] dark:border-border dark:bg-lupita-blue/10 dark:from-transparent dark:to-transparent dark:shadow-none">
            <Icon className="size-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
