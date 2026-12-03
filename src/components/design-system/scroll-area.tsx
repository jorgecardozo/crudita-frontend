"use client";

import { ChevronsDown } from "lucide-react";
import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/design-system/tooltip";
import { cn } from "@/lib/utils";

// Sticky-footer Sheet forms (PointOfSaleForm's Datos/Características/
// Contacto/Documentos) can scroll well past one screen with nothing
// hinting there's more below the fold -- a bouncing chevron fades in over
// the scroll area's own bottom edge whenever it isn't already scrolled to
// the end, and fades out once it is. Drop-in replacement for a plain
// `overflow-y-auto` div: `className` still styles the scrollable content
// itself (e.g. `space-y-6`), this just wraps it.
function ScrollArea({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const check = () => {
      setHasMore(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
    };
    check();

    el.addEventListener("scroll", check, { passive: true });
    const resizeObserver = new ResizeObserver(check);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener("scroll", check);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scrollRef}
        className={cn("h-full overflow-y-auto", className)}
        {...props}
      >
        {children}
      </div>
      {hasMore && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-background to-transparent pt-6 pb-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Desplazarse hasta el final"
                onClick={() =>
                  scrollRef.current?.scrollTo({
                    top: scrollRef.current.scrollHeight,
                    behavior: "smooth",
                  })
                }
                className="pointer-events-auto flex cursor-pointer items-center"
              >
                <ChevronsDown className="size-5 animate-bounce text-lupita-blue" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              Desliza hacia abajo, hay más contenido
            </TooltipContent>
          </Tooltip>
        </div>
      )}
    </div>
  );
}

export { ScrollArea };
