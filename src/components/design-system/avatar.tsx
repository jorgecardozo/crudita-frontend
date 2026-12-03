import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

// MUI's Avatar, minus the img-src case (nothing in this app has profile
// pictures) -- every "circle/square with initials or an icon" the app
// built by hand (the sidebar's brand badge and user avatar, the officer/POS
// detail identity badges, the small "Oficial/Supervisor vigente" icon
// chips) was its own one-off div, each with a slightly different size and
// color that had to match its specific spot by eye.
const avatarVariants = cva(
  "flex shrink-0 items-center justify-center font-bold",
  {
    variants: {
      size: {
        sm: "size-9 rounded-lg text-sm",
        md: "size-10 rounded-lg text-xl",
        lg: "size-14 rounded-lg text-lg",
      },
      shape: {
        square: "",
        circle: "rounded-full",
      },
      color: {
        // The app's one accent color for "this is a record's identity"
        // (the officer/POS detail header, the small vigente chips) --
        // same lupita-blue/10 + text-lupita-blue pairing used everywhere
        // else an icon needs to read as "informational accent", not brand.
        default: "bg-lupita-blue/10 text-lupita-blue",
        // Santander red -- reserved for the sidebar's own brand mark, the
        // one spot that should read as the app's own identity rather than
        // a record's.
        primary: "bg-primary text-primary-foreground",
        // Sidebar's signed-in user -- neutral chrome, not an accent color,
        // since it's chip inside the sidebar rather than content on a page.
        muted: "bg-sidebar-accent text-sidebar-accent-foreground",
      },
    },
    defaultVariants: {
      size: "md",
      shape: "square",
      color: "default",
    },
  },
);

interface AvatarProps
  extends Omit<React.ComponentProps<"div">, "color">,
    VariantProps<typeof avatarVariants> {
  /** Renders this same size/shape box as a pulsing placeholder instead of
   * its color + children -- while an officer/POS detail header's identity
   * is still loading, the avatar should hold its spot, not just vanish. */
  skeleton?: boolean;
}

function Avatar({
  size,
  shape,
  color,
  skeleton = false,
  className,
  children,
  ...props
}: AvatarProps) {
  if (skeleton) {
    return (
      <div
        data-slot="avatar"
        aria-hidden="true"
        className={cn(
          avatarVariants({ size, shape, color }),
          "animate-pulse bg-muted",
          className,
        )}
      />
    );
  }
  return (
    <div
      data-slot="avatar"
      className={cn(avatarVariants({ size, shape, color }), className)}
      {...props}
    >
      {children}
    </div>
  );
}

export { Avatar, avatarVariants };
