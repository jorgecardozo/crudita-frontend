"use client";

// Libraries
import { LogOut, Store, UserCog, Users as UsersIcon } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "next/link";

// Components
// (none — this file is the primitive the dashboard layout consumes)

// Libs
import BySantander from "@/assets/icons/bySantander.svg";
import CruditaLogo from "@/assets/icons/crudita.svg";
import { signOutAction } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: typeof UsersIcon;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Supervisores", href: ROUTES.SUPERVISORS, icon: UsersIcon },
  { label: "Oficiales", href: ROUTES.OFFICERS, icon: UserCog },
  { label: "Puntos de Venta", href: ROUTES.POINTS_OF_SALE, icon: Store },
];

/**
 * Left nav rail, modeled on lupita-frontend's Sidebar: collapsed to an icon
 * rail by default on desktop, expands on hover (pure CSS, no toggle state)
 * so the content area keeps a fixed rail-width padding regardless of
 * whether the rail is expanded. Replaces the old top Navbar + red tab bar
 * (components/shared/navbar.tsx + navigation-tabs.tsx — no longer rendered
 * by the dashboard layout, kept on disk in case any other layout still
 * wants the plain top-bar version).
 */
export function Sidebar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();

  const handleSignOut = () => {
    void signOutAction();
  };

  return (
    <aside
      className={cn(
        "group/sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-sidebar-border bg-sidebar shadow-sm transition-[width] duration-200 ease-out",
        "lg:w-20 lg:hover:w-72",
      )}
    >
      <div className="flex h-full w-72 flex-col overflow-hidden">
        {/* ── Brand ──
            crudita.svg is a wordmark (94x31, the word "Crudita" already
            drawn as SVG text), not a square mark — squeezing it into the
            collapsed rail's icon slot distorted it. Collapsed state gets a
            plain square badge instead (same pattern as lupita-frontend's
            "L" badge); the real wordmark + bySantander.svg only render once
            expanded, where there's room for their actual aspect ratio. */}
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-xl font-bold text-primary-foreground shadow-sm">
            C
          </span>
          <div className="min-w-0 opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100">
            <Image src={CruditaLogo} alt="Crudita" className="h-6 w-auto" />
            <Image
              src={BySantander}
              alt="by Santander Consumer"
              className="mt-1 h-4 w-auto"
            />
          </div>
        </div>

        {/* ── Nav items ── */}
        <nav className="flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-5 shrink-0" />
                <span className="truncate opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* ── User + sign out ── */}
        <div className="border-t border-sidebar-border px-3 py-4">
          {user && (
            <div className="mb-2 flex items-center gap-3 px-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
              <div className="min-w-0 opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100">
                <p className="truncate text-sm font-semibold text-sidebar-foreground">
                  {user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="size-5 shrink-0" />
            <span className="truncate opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100">
              Cerrar sesión
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
