import { cva, type VariantProps } from "class-variance-authority";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  type LucideIcon,
  ShieldX,
} from "lucide-react";
import type * as React from "react";
import { Typography } from "@/components/design-system/typography";
import { cn } from "@/lib/utils";

// MUI's Alert (severity: success/info/warning/error), built the same way
// badge.tsx/button.tsx already are: one color per severity (the --success/
// --warning/--info tokens in globals.css, --destructive for "error"),
// tinted via the SAME bg-x/10 + text-x + border-x/20 convention the
// destructive badge variant already used, not a new one. This is what
// ApiErrorBanner's 3 hand-rolled color blocks and VersionBadge's 2 inline
// banners both were, one-off each, before being pulled into one component.
const alertVariants = cva("flex items-start gap-3 rounded-lg border p-4", {
  variants: {
    severity: {
      success: "border-success/20 bg-success/10 text-success",
      warning: "border-warning/20 bg-warning/10 text-warning",
      info: "border-info/20 bg-info/10 text-info",
      error: "border-destructive/20 bg-destructive/10 text-destructive",
    },
  },
  defaultVariants: {
    severity: "info",
  },
});

const SEVERITY_ICON: Record<
  NonNullable<VariantProps<typeof alertVariants>["severity"]>,
  LucideIcon
> = {
  success: CheckCircle2,
  warning: ShieldX,
  info: Info,
  error: AlertTriangle,
};

interface AlertProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof alertVariants> {
  title?: string;
  /** Overrides the severity's own default icon. */
  icon?: LucideIcon;
}

function Alert({
  severity = "info",
  title,
  icon,
  className,
  children,
  ...props
}: AlertProps) {
  const Icon = icon ?? SEVERITY_ICON[severity ?? "info"];

  return (
    <div
      data-slot="alert"
      data-severity={severity}
      className={cn(alertVariants({ severity }), className)}
      {...props}
    >
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 space-y-1">
        {title && (
          <Typography variant="body1" className="font-semibold text-inherit">
            {title}
          </Typography>
        )}
        {typeof children === "string" ? (
          <Typography variant="body1" className="text-inherit">
            {children}
          </Typography>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

export { Alert, alertVariants };
