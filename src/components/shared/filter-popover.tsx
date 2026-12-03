"use client";

// Libraries
import { Check, ChevronRight, ListFilter } from "lucide-react";
import { useState } from "react";

// Components
import { Button } from "@/components/design-system/button";
import { Typography } from "@/components/design-system/typography";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Utils
import { cn } from "@/lib/utils";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterGroup {
  id: string;
  label: string;
  options: FilterOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

interface FilterPopoverProps {
  groups: FilterGroup[];
  activeCount: number;
  onClear?: () => void;
  label?: string;
  className?: string;
}

/**
 * Same master-detail pattern as lupita-frontend's Filters component: filter
 * TYPES listed in a fixed left column, the selected type's OPTIONS checked
 * off in the right-hand pane -- same shape whether there's one filter group
 * or twenty. Ported to Crudita's own primitives (shadcn Popover instead of
 * raw @radix-ui/react-popover, lupita-blue instead of lupita's --color-input).
 */
export function FilterPopover({
  groups,
  activeCount,
  onClear,
  label = "Filtros",
  className,
}: FilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const hasActive = activeCount > 0;

  const activeGroup =
    groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* Same icon-only trigger the old show/hide toggle used -- only
            what opens on click changed (this popover instead of inline
            filters), not the button itself. */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            disabled={groups.length === 0}
            aria-label={hasActive ? `${label} (${activeCount} activos)` : label}
            className={cn(
              "h-9 w-9 transition-colors",
              (open || hasActive) && "bg-muted text-foreground",
              className,
            )}
          >
            <ListFilter className="h-5 w-5" />
          </Button>

          {hasActive && (
            <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-lupita-blue text-[10px] font-bold leading-none text-white">
              <span className="sr-only">
                {`${activeCount} filtro${activeCount !== 1 ? "s" : ""} activo${activeCount !== 1 ? "s" : ""}`}
              </span>
              <span aria-hidden="true">{activeCount}</span>
            </span>
          )}
        </div>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        collisionPadding={16}
        className="z-[60] w-[min(28rem,calc(100vw-2rem))] overflow-hidden rounded-lg border p-0 shadow-2xl"
      >
        <div className="flex min-h-[12rem] max-h-[min(20rem,55vh)]">
          {/* Left: one row per filter type */}
          <div
            role="tablist"
            className="w-[44%] shrink-0 space-y-1 overflow-y-auto border-r bg-muted/30 py-2"
          >
            {groups.map((group) => {
              const isActive = activeGroup?.id === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveGroupId(group.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors duration-150",
                    isActive
                      ? "bg-background font-bold text-lupita-blue"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{group.label}</span>
                  <ChevronRight
                    className={cn(
                      "size-4 shrink-0",
                      isActive ? "text-lupita-blue" : "text-muted-foreground",
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Right: the selected filter's options */}
          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {activeGroup?.options.map((option) => {
              const isSelected = activeGroup.selectedValue === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => activeGroup.onSelect(option.value)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm transition-colors duration-150",
                    isSelected
                      ? "bg-lupita-blue/10 text-lupita-blue"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate",
                      isSelected && "font-bold",
                    )}
                  >
                    {option.label}
                  </span>
                  {isSelected && (
                    <Check className="size-4 shrink-0 text-lupita-blue" />
                  )}
                </button>
              );
            })}

            {!activeGroup && (
              <Typography
                variant="body1"
                className="px-3 py-4 text-muted-foreground"
              >
                Sin filtros disponibles
              </Typography>
            )}
          </div>
        </div>

        {onClear && (
          <div className="flex justify-end border-t px-4 py-2.5">
            <button
              type="button"
              onClick={onClear}
              disabled={!hasActive}
              className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold text-lupita-blue outline-none transition-colors hover:bg-lupita-blue/10 focus-visible:ring-2 focus-visible:ring-lupita-blue/40 disabled:cursor-not-allowed disabled:text-muted-foreground disabled:hover:bg-transparent"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
