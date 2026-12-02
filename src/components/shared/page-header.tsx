import type { ReactNode } from "react";
import { Typography } from "@/components/design-system/typography";
import { cn } from "@/lib/utils";

/**
 * The "corporate 3D glass" background every header card uses: a soft
 * celeste gradient with two translucent rotated glass panels tucked behind
 * the content (the before:/after: pseudo-elements). Shared between
 * PageHeader (list pages) and the identity card on the officer/POS detail
 * pages -- both are "the header card at the top of a screen", just with
 * different content inside.
 *
 * Light-mode-specific hex (the glass look only reads right against pale
 * celeste, not against a dark background) -- dark mode falls back to a
 * plain lupita-blue gradient, and the glass panels hide entirely rather
 * than render wrong colors.
 */
export const glassCardClassName = cn(
  "relative isolate overflow-hidden rounded-[18px] border border-[#D4EAF2]",
  "bg-[radial-gradient(ellipse_at_78%_0%,rgba(255,255,255,.97),transparent_48%),linear-gradient(112deg,#E2F3F9_0%,#EFF9FC_52%,#FBFDFE_100%)]",
  "shadow-[0_12px_24px_rgba(56,122,152,.10),0_3px_6px_rgba(56,122,152,.06),inset_0_2px_0_rgba(255,255,255,.98),inset_0_-3px_5px_rgba(112,174,199,.08)]",
  "before:absolute before:top-[-45px] before:right-[75px] before:-z-10 before:h-[155px] before:w-[235px] before:-rotate-[13deg] before:rounded-[25px] before:border before:border-white/95 before:bg-gradient-to-br before:from-white/90 before:to-[rgba(201,234,245,.46)] before:opacity-70 before:shadow-[inset_0_2px_4px_#fff,0_15px_28px_rgba(51,123,154,.18)] before:content-['']",
  "after:absolute after:bottom-[-67px] after:right-[220px] after:-z-10 after:h-[130px] after:w-[190px] after:-rotate-[13deg] after:rounded-[25px] after:border after:border-white/95 after:bg-gradient-to-br after:from-white/90 after:to-[rgba(201,234,245,.46)] after:opacity-70 after:shadow-[inset_0_2px_4px_#fff,0_15px_28px_rgba(51,123,154,.18)] after:content-['']",
  "dark:border-border dark:bg-gradient-to-r dark:from-lupita-blue/5 dark:via-card dark:to-card dark:shadow-none dark:before:hidden dark:after:hidden",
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
