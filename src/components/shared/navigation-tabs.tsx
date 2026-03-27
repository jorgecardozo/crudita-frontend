
"use client";
// In Crudita, each tab is a Next.js *route* (/supervisors, /officers, etc.).
// This wrapper syncs the active tab with the URL so the
// browser's address bar is always the single source of truth.

import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface NavTab {
  label: string;
  href: string;
}

const DEFAULT_TABS: NavTab[] = [
  { label: "Supervisores", href: "/supervisors" },
  { label: "Oficiales", href: "/officers" },
  { label: "Puntos de Venta", href: "/points-of-sale" },
];

interface NavigationTabsProps {
  tabs?: NavTab[];
  className?: string;
}

export function NavigationTabs({
  tabs = DEFAULT_TABS,
  className,
}: NavigationTabsProps) {
  const pathname = usePathname();
  const router = useRouter();

  // `startsWith` handles nested routes (e.g. /supervisors/123 still highlights "Supervisores").
  const activeTab =
    tabs.find((t) => pathname.startsWith(t.href))?.href ?? tabs[0].href;

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => router.push(value)}
      className={cn("w-full", className)}
    >
      <TabsList className="w-full bg-red-50/80 p-1.5">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.href}
            value={tab.href}
            className={cn(
              "flex-1 px-6 py-3 text-sm font-medium transition-all",
              // ── Inactive tab style ──
              "bg-red-50 text-red-900/60 hover:text-red-900/60 cursor-pointer",
              // ── Active tab style ──
              // data-active: is the Tailwind v4 modifier that matches Radix's `data-active` attribute.
              "data-active:bg-linear-to-r data-active:from-red-600 data-active:to-red-400",
              "data-active:text-white data-active:hover:text-white data-active:shadow-md data-active:border-transparent",
            )}
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}



