"use client";

import { X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import type * as React from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A right-edge slide-over, not a centered Dialog: modal={false} here is
 * deliberate -- the table behind it has to stay clickable (selecting a
 * different row is how the caller swaps this panel's content without
 * closing it first), which Radix's default modal mode would block via its
 * overlay + focus trap.
 */
function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" modal={false} {...props} />;
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

const MIN_WIDTH = 420;
const MAX_WIDTH = 1100;
// Wide enough that a form's usual 3-column grid (built for a full page,
// like Puntos de Venta's) doesn't squeeze down to one narrow column --
// lupita-frontend's own Sheet defaults the same way for the same reason.
const DEFAULT_WIDTH = 820;

function SheetContent({
  className,
  children,
  showClose = true,
  defaultWidth = DEFAULT_WIDTH,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  showClose?: boolean;
  defaultWidth?: number;
}) {
  const [width, setWidth] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  // Setting the PANEL's own width on every pointermove -- even
  // mutating the DOM node directly, no React involved -- still forces
  // the browser itself to re-layout everything inside it on every
  // single move: a real form has @container queries, grids and dozens
  // of fields all potentially re-wrapping, and THAT reflow (not React)
  // is what the cursor was still outrunning. Dragging a cheap,
  // transform-only guide line instead -- no layout, no children, just
  // a compositor-level translate -- sidesteps that reflow entirely
  // during the drag; the real (expensive) resize only happens once,
  // on pointerup.
  const guideRef = useRef<HTMLDivElement>(null);
  const liveWidth = useRef(defaultWidth);

  return (
    <SheetPortal>
      {/* No SheetPrimitive.Overlay: a dimming overlay is exactly the
          "modal" feel this is meant to avoid -- the table needs to read as
          still-live, not backgrounded. */}
      <SheetPrimitive.Content
        data-slot="sheet-content"
        style={{ width: `min(${width}px, 100vw)` }}
        className={cn(
          // @container: lets content inside (e.g. a form's grid) respond
          // to the PANEL's own width via @sm:/@lg: variants, not the
          // viewport's -- dragging it narrower only does something if the
          // layout inside is actually listening to this, not to the page.
          //
          // inset-y-2 right-2 + rounded-lg (not inset-y-0 right-0 flush +
          // border-l): lupita-frontend's own Sheet floats a couple pixels
          // off every edge with rounded corners, which is what actually
          // reads as a panel sitting ON TOP of the page -- flush against
          // the viewport's top/right/bottom edges with a hard vertical
          // line instead just looked stuck to the screen. No h-full: with
          // both inset-y values set, a fixed element's height is already
          // implied (viewport height minus those two insets).
          "@container fixed inset-y-2 right-2 z-50 flex flex-col gap-0 overflow-y-auto rounded-lg bg-background shadow-2xl outline-none",
          !isResizing && "transition-[width]",
          "data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=closed]:duration-200",
          "data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=open]:duration-300",
          className,
        )}
        {...props}
      >
        {/* The drag guide: fixed, full-height, 2px wide, shown only while
            isResizing (a plain state toggle, not per-pixel -- cheap).
            left-0 + translateX is deliberate over right/left tracking the
            cursor directly: a transform never triggers layout, so moving
            this costs nothing beyond compositing the line itself, however
            often pointermove fires. */}
        <div
          ref={guideRef}
          aria-hidden
          className={cn(
            "pointer-events-none fixed inset-y-2 left-0 z-20 w-0.5 bg-lupita-blue",
            !isResizing && "hidden",
          )}
        />
        {/* Drag handle on the left edge -- the only one that makes sense
            for a right-anchored panel. Pointer events (not mouse) so this
            also works on touch; setPointerCapture keeps receiving move
            events even once the cursor leaves this 8px strip mid-drag. */}
        {/* biome-ignore lint/a11y/useSemanticElements: this is an interactive, focusable, keyboard-resizable handle -- <hr> is a decorative divider and can't carry that behavior */}
        <div
          role="separator"
          aria-label="Redimensionar panel"
          aria-orientation="vertical"
          aria-valuenow={width}
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={MAX_WIDTH}
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            if (guideRef.current) {
              guideRef.current.style.transform = `translateX(${window.innerWidth - width}px)`;
            }
            setIsResizing(true);
          }}
          onPointerMove={(e) => {
            if (!isResizing) return;
            const next = Math.min(
              MAX_WIDTH,
              Math.max(MIN_WIDTH, window.innerWidth - e.clientX),
            );
            liveWidth.current = next;
            if (guideRef.current) {
              guideRef.current.style.transform = `translateX(${window.innerWidth - next}px)`;
            }
            // aria-valuenow belongs on this handle, not the panel --
            // e.currentTarget is this same div the handler is attached
            // to, so no extra ref needed to reach it.
            e.currentTarget.setAttribute("aria-valuenow", String(next));
          }}
          onPointerUp={() => {
            setIsResizing(false);
            setWidth(liveWidth.current);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              setWidth((w) => Math.min(MAX_WIDTH, w + 24));
            }
            if (e.key === "ArrowRight") {
              setWidth((w) => Math.max(MIN_WIDTH, w - 24));
            }
          }}
          className={cn(
            "absolute inset-y-0 left-0 z-10 w-2 -translate-x-1/2 cursor-col-resize touch-none outline-none hover:bg-lupita-blue/20 focus-visible:bg-lupita-blue/20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lupita-blue",
            isResizing && "bg-lupita-blue/20",
          )}
        >
          <span className="sr-only">
            Arrastrá para agrandar o achicar el panel
          </span>
        </div>
        {children}
        {showClose && (
          <SheetPrimitive.Close className="absolute right-6 top-6 cursor-pointer rounded-sm text-muted-foreground opacity-70 outline-none transition-opacity hover:text-lupita-blue hover:opacity-100 focus-visible:ring-2 focus-visible:ring-lupita-blue/50">
            <X className="size-5" />
            <span className="sr-only">Cerrar</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 px-6 pb-5 pt-6", className)}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "text-xs font-bold uppercase tracking-wide text-lupita-blue",
        className,
      )}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
};
