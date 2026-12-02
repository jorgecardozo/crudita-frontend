import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * MUI's own Typography system (https://mui.com/system/typography/), ported
 * to this app's existing ad-hoc scale instead of inventing a new one: every
 * variant below is the exact className combination already copy-pasted
 * across PageHeader, Section, the officer/POS detail pages, etc. (text-2xl
 * font-bold for a page h1, text-xs text-muted-foreground for a caption...).
 * The point isn't a new look, it's one place that owns it -- change a
 * size/weight here instead of hunting every <p className="text-sm ...">
 * across the app.
 */
export type TypographyVariant =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "subtitle1"
  | "subtitle2"
  | "body1"
  | "body2"
  | "caption"
  | "overline";

const variantClassName: Record<TypographyVariant, string> = {
  // Page title (PageHeader's own <h1>, "Detalle del oficial").
  h1: "text-2xl font-bold text-foreground",
  // Card/identity title ("Acosta, Martín" in the detail header).
  h2: "text-xl font-bold text-foreground",
  h3: "text-lg font-semibold text-foreground",
  // Section card title ("Datos del oficial", "Historial de supervisores").
  h4: "text-base font-semibold text-foreground",
  h5: "text-sm font-semibold text-foreground",
  h6: "text-xs font-semibold text-foreground",
  // PageHeader/Section's own description line, one size up from subtitle2.
  subtitle1: "text-base text-muted-foreground",
  subtitle2: "text-sm text-muted-foreground",
  // Default running text (table cells, form values).
  body1: "text-sm text-foreground",
  body2: "text-xs text-foreground",
  // Section description, RecordCount, InfoRow labels -- muted and small.
  caption: "text-xs text-muted-foreground",
  // PageHeader's eyebrow label ("GESTIÓN DE PERSONAL", "RED COMERCIAL").
  overline: "text-xs font-bold uppercase tracking-wide text-muted-foreground",
};

/** Same default tag-per-variant mapping MUI itself uses. */
const variantElement: Record<TypographyVariant, ElementType> = {
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "h4",
  h5: "h5",
  h6: "h6",
  subtitle1: "h6",
  subtitle2: "h6",
  body1: "p",
  body2: "p",
  caption: "span",
  overline: "span",
};

interface TypographyProps extends Omit<ComponentPropsWithoutRef<"p">, "color"> {
  variant?: TypographyVariant;
  /** Renders a different tag than the variant's own default -- MUI's
   * "component" prop (e.g. variant="h1" component="div" for a page title
   * that shouldn't actually be an <h1> in that spot). */
  component?: ElementType;
  children: ReactNode;
}

export function Typography({
  variant = "body1",
  component,
  className,
  children,
  ...props
}: TypographyProps) {
  const Component = component ?? variantElement[variant];
  return (
    <Component className={cn(variantClassName[variant], className)} {...props}>
      {children}
    </Component>
  );
}
