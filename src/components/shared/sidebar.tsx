"use client";

// Libraries
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronsLeft,
  LogOut,
  Menu,
  Moon,
  Search,
  Store,
  Sun,
  UserCog,
  Users as UsersIcon,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

// Libs
import BySantander from "@/assets/icons/bySantander.svg";
import CruditaLogo from "@/assets/icons/crudita.svg";
import { Avatar } from "@/components/design-system/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/design-system/tooltip";
import { Typography } from "@/components/design-system/typography";
import { signOutAction } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface NavSubLink {
  label: string;
  href: string;
  /** A per-record detail page (e.g. /officers/106) inlines this exact same
   * "historial" section, so it should highlight this sub-item too, not
   * just the global route itself. */
  matchDetail?: RegExp;
}

interface NavLink {
  label: string;
  href: string;
  icon: typeof UsersIcon;
  /** Global history views — e.g. "Historial de Supervisores" under
   * Oficiales — nested one level deeper, not full sibling nav items. */
  children?: NavSubLink[];
}

interface NavSection {
  title: string;
  items: NavLink[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: "Gestión de personal",
    items: [
      { label: "Supervisores", href: ROUTES.SUPERVISORS, icon: UsersIcon },
      {
        label: "Oficiales",
        href: ROUTES.OFFICERS,
        icon: UserCog,
        children: [
          // Same destination as the parent link above — an explicit way
          // back to the list once you're a level deeper (on the history
          // sub-page), rather than relying on people remembering the
          // parent row itself is also clickable.
          { label: "Inicio", href: ROUTES.OFFICERS },
          {
            label: "Historial de Supervisores",
            href: ROUTES.SUPERVISOR_ASSIGNMENT_HISTORY,
            matchDetail: /^\/officers\/\d+$/,
          },
        ],
      },
    ],
  },
  {
    title: "Red comercial",
    items: [
      {
        label: "Puntos de Venta",
        href: ROUTES.POINTS_OF_SALE,
        icon: Store,
        children: [
          { label: "Inicio", href: ROUTES.POINTS_OF_SALE },
          {
            label: "Historial de Puntos de Venta",
            href: ROUTES.POS_ASSIGNMENT_HISTORY,
            matchDetail: /^\/points-of-sale\/\d+$/,
          },
        ],
      },
    ],
  },
];

/**
 * Left nav rail, modeled on lupita-frontend's Sidebar: collapsed to an icon
 * rail by default on desktop, expands on hover (pure CSS, no toggle state)
 * so the content area keeps a fixed rail-width padding regardless of
 * whether the rail is expanded. Replaces the old top Navbar + red tab bar
 * (the plain top-bar version was unused dead code and got deleted, not
 * kept around).
 */
export function Sidebar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});
  const [collapsedItems, setCollapsedItems] = useState<Record<string, boolean>>(
    {},
  );
  // The rail's width is pure CSS (group-hover), so this is the one place
  // that mirrors it into JS: closing a section unmounts its items, and the
  // collapsed icon rail reuses those same elements (no separate markup for
  // "icon only" vs "expanded"), so a closed section lost its icons there
  // too — the rail has no label/chevron to close a section with anyway, so
  // it should always show every icon regardless of collapsedSections.
  const [isHovering, setIsHovering] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mql.matches);
    const onChange = () => setIsDesktop(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  const isRailCollapsed = isDesktop && !isHovering;

  // Below lg there's no hover to expand the rail with, so the whole
  // icon-rail/hover-to-expand pattern above doesn't apply at all: the
  // sidebar instead starts off-screen (-translate-x-full) and slides in
  // as a full-width drawer over a backdrop, toggled by a hamburger button
  // the dashboard layout doesn't otherwise have room for. Every
  // lg:group-hover/sidebar:X class got a matching
  // group-data-[mobile-open=true]/sidebar:X twin so the drawer reuses the
  // exact same "expanded" styles instead of a separate mobile layout.
  const [mobileOpen, setMobileOpen] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is only here to RE-RUN this on navigation, not read -- closes the drawer after tapping a nav link.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // mounted guard: resolvedTheme is undefined on the server (next-themes
  // reads localStorage client-side only), so rendering off it before mount
  // would render one icon in SSR markup and possibly flip to the other on
  // hydration -- show the light-mode icon (the app's own default) until
  // mount, then the real one.
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";

  const handleSignOut = () => {
    void signOutAction();
  };

  const toggleSection = (title: string) =>
    setCollapsedSections((prev) => ({ ...prev, [title]: !prev[title] }));

  const toggleItem = (href: string) =>
    setCollapsedItems((prev) => ({ ...prev, [href]: !prev[href] }));

  const query = searchQuery.trim().toLowerCase();
  const matchesQuery = (item: NavLink) =>
    item.label.toLowerCase().includes(query) ||
    (item.children?.some((child) =>
      child.label.toLowerCase().includes(query),
    ) ??
      false);
  const visibleSections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: query ? section.items.filter(matchesQuery) : section.items,
  })).filter((section) => section.items.length > 0);

  return (
    <>
      {/* Mobile-only hamburger: there's no rail to hover-expand below lg,
          so this is the one way to open the drawer. Fixed, not inside the
          dashboard layout's own header, since that layout has no header
          at all today. */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Abrir menú"
        className="fixed top-4 left-4 z-30 flex size-10 cursor-pointer items-center justify-center rounded-lg border border-sidebar-border bg-sidebar text-sidebar-foreground shadow-sm lg:hidden"
      >
        <Menu className="size-5" />
      </button>
      {/* Backdrop: mobile only, dismisses the drawer on tap outside it. */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 cursor-default bg-black/50 lg:hidden"
        />
      )}
      <aside
        data-mobile-open={mobileOpen}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        className={cn(
          "group/sidebar fixed inset-y-0 left-0 z-50 flex w-72 -translate-x-full flex-col border-r border-sidebar-border bg-sidebar shadow-sm transition-transform duration-200 ease-out",
          "data-[mobile-open=true]:translate-x-0",
          "lg:w-20 lg:translate-x-0 lg:transition-[width] lg:hover:w-72",
        )}
      >
        {/* Mobile-only close button -- the desktop rail-state indicator
            below isn't a control and wouldn't make sense as one here
            (there's no hover to point back toward). */}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
          className="absolute top-4 right-4 z-50 flex size-8 cursor-pointer items-center justify-center rounded-full text-sidebar-foreground hover:bg-lupita-blue/10 lg:hidden"
        >
          <X className="size-4" />
        </button>
        {/* Purely an INDICATOR of the rail's state — not a control. It sits
          outside the clipped content so it stays visible in the rail, and
          points right while collapsed / left once hover expands it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-4 top-7 z-50 hidden size-8 items-center justify-center rounded-full border-2 border-primary bg-primary text-primary-foreground shadow-md lg:flex"
        >
          <ChevronsLeft className="size-4 rotate-180 transition-transform duration-300 lg:group-hover/sidebar:rotate-0 group-data-[mobile-open=true]/sidebar:rotate-0" />
        </div>

        {/* Clips the fixed-width (w-72) content column down to the aside's
          CURRENT width (80px collapsed, 288px on hover) — this wrapper
          tracks that width (w-full) and is the one with overflow-hidden,
          not the content column itself. Without this middle layer the
          content column just overflows the collapsed rail instead of
          being clipped by it (the bug the "C" badge fix didn't catch). */}
        <div className="flex h-full w-full flex-col overflow-hidden">
          <div className="flex h-full w-72 flex-col">
            {/* ── Brand ──
            crudita.svg is a wordmark (94x31, the word "Crudita" already
            drawn as SVG text), not a square mark — squeezing it into the
            collapsed rail's icon slot distorted it. Collapsed state gets a
            plain square badge instead (same pattern as lupita-frontend's
            "L" badge); the real wordmark + bySantander.svg only render once
            expanded, where there's room for their actual aspect ratio. */}
            <div className="flex items-center gap-3 px-5 pb-5 pt-6">
              <Avatar size="md" color="primary" className="shadow-sm">
                C
              </Avatar>
              <div className="min-w-0 opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                <Image src={CruditaLogo} alt="Crudita" className="h-6 w-auto" />
                <Image
                  src={BySantander}
                  alt="by Santander Consumer"
                  className="mt-1 h-4 w-auto"
                />
              </div>
            </div>

            {/* ── Search ──
            Hidden (not just its label) until expanded: unlike the nav
            labels, this box has its own border/background, so leaving it
            always-rendered just got clipped mid-box by the rail's
            overflow-hidden — a stray rounded corner poking out instead of
            a clean collapsed icon. lupita-frontend hides the whole search
            box the same way when collapsed. */}
            <div className="px-3 pb-3 opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar menú..."
                  className="w-full rounded-lg border border-lupita-blue-border bg-background py-2 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>

            {/* ── Nav sections ──
            The divider between sections stays visible even collapsed (same
            as lupita-frontend) — it's what tells you there ARE separate
            groups before you ever hover to read their names.
            px-[18px] collapsed, not px-3: this column is ALWAYS 288px wide
            (clipped to the rail's real 80px by the overflow-hidden wrapper
            two levels up), so mx-auto on the w-11 items centered them
            against the wrong width (288px, not the visible 80px) and they
            landed outside the clipped area — invisible. 18px padding each
            side is what actually centers a 44px (w-11) box in 80px. */}
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 lg:px-[18px] lg:group-hover/sidebar:px-3 group-data-[mobile-open=true]/sidebar:px-3">
              {visibleSections.map((section, index) => {
                const open = query
                  ? true
                  : isRailCollapsed || !collapsedSections[section.title];
                return (
                  <div
                    key={section.title}
                    className={cn(
                      index > 0 && "mt-3 border-t border-sidebar-border pt-3",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSection(section.title)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-lg py-1.5 text-xs font-bold uppercase tracking-wide text-lupita-blue transition-all hover:bg-lupita-blue/10",
                        "w-full px-3",
                        "lg:w-11 lg:px-0",
                        "lg:group-hover/sidebar:w-full group-data-[mobile-open=true]/sidebar:w-full lg:group-hover/sidebar:px-3 group-data-[mobile-open=true]/sidebar:px-3",
                      )}
                    >
                      <span className="truncate opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                        {section.title}
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 opacity-0 transition-[opacity,transform] duration-200 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100",
                          !open && "-rotate-90",
                        )}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-1 space-y-1">
                            {section.items.map((item, itemIndex) => {
                              const hasChildren = Boolean(
                                item.children?.length,
                              );
                              const active = pathname.startsWith(item.href);
                              const itemOpen = !collapsedItems[item.href];
                              const Icon = item.icon;
                              const rowClassName = cn(
                                // The label span below keeps its layout width
                                // even at opacity-0, so without fixing the
                                // row's OWN width too, the active pill stayed
                                // wider than the rail and got hard-clipped by
                                // its parent's overflow-hidden — a square edge
                                // instead of the pill's own rounded corner.
                                // Same w-11-collapsed / w-full-expanded dance
                                // lupita-frontend uses for this exact reason.
                                "flex cursor-pointer items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition-all",
                                "w-full justify-start px-3",
                                "lg:w-11 lg:justify-center lg:gap-0 lg:px-0",
                                "lg:group-hover/sidebar:w-full group-data-[mobile-open=true]/sidebar:w-full lg:group-hover/sidebar:justify-start group-data-[mobile-open=true]/sidebar:justify-start lg:group-hover/sidebar:gap-3 group-data-[mobile-open=true]/sidebar:gap-3 lg:group-hover/sidebar:px-3 group-data-[mobile-open=true]/sidebar:px-3 lg:group-hover/sidebar:hover:translate-x-1",
                                active
                                  ? "bg-primary text-primary-foreground"
                                  : "text-sidebar-foreground hover:bg-lupita-blue/10 hover:text-sidebar-foreground",
                              );
                              const rowContent = (
                                <>
                                  <Icon className="size-5 shrink-0" />
                                  {/* w-0 collapsed, not just opacity-0: this span's
                              text still occupies layout width at
                              opacity-0, so justify-center was centering the
                              icon+ghost-label PAIR, not the icon alone —
                              the icon itself sat off-center inside its own
                              pill. Collapsing the width to 0 too means
                              there's nothing beside the icon to center
                              against while collapsed. */}
                                  <span className="w-0 overflow-hidden truncate whitespace-nowrap opacity-0 transition-[opacity,width] duration-200 lg:group-hover/sidebar:w-auto group-data-[mobile-open=true]/sidebar:w-auto lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                                    {item.label}
                                  </span>
                                  {hasChildren && (
                                    // ml-auto only once expanded: margin:auto wins
                                    // over justify-center even at width-0, so
                                    // applying it unconditionally ate all the free
                                    // space in the collapsed 44px box and shoved
                                    // the icon+label group against the left edge
                                    // instead of leaving it centered.
                                    <ChevronDown
                                      className={cn(
                                        "h-4 w-0 shrink-0 overflow-hidden opacity-0 transition-[opacity,transform,width] duration-200 lg:group-hover/sidebar:ml-auto group-data-[mobile-open=true]/sidebar:ml-auto lg:group-hover/sidebar:w-4 group-data-[mobile-open=true]/sidebar:w-4 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100",
                                        !itemOpen && "-rotate-90",
                                      )}
                                    />
                                  )}
                                </>
                              );
                              return (
                                <motion.div
                                  key={item.href}
                                  initial={{ x: -20, opacity: 0 }}
                                  animate={{ x: 0, opacity: 1 }}
                                  exit={{ x: -20, opacity: 0 }}
                                  transition={{
                                    delay: itemIndex * 0.05,
                                    type: "spring",
                                    stiffness: 300,
                                  }}
                                >
                                  {hasChildren ? (
                                    // Oficiales/Puntos de Venta already have an
                                    // "Inicio" child pointing at this same href, so
                                    // once there are children this row stops
                                    // navigating and becomes a pure expand/collapse
                                    // toggle — same role as the section header button
                                    // above it, and it sidesteps nesting a <button>
                                    // (the chevron) inside an <a>.
                                    <button
                                      type="button"
                                      onClick={() => toggleItem(item.href)}
                                      className={rowClassName}
                                    >
                                      {rowContent}
                                    </button>
                                  ) : (
                                    <Link
                                      href={item.href}
                                      className={rowClassName}
                                    >
                                      {rowContent}
                                    </Link>
                                  )}
                                  {hasChildren && (
                                    // Pure text, no icon to keep centered while
                                    // collapsed — a plain opacity fade is enough
                                    // here, unlike the icon links above. This outer
                                    // div's opacity is CSS-only (rail collapsed vs.
                                    // expanded) — kept separate from the open/close
                                    // animation below so framer-motion's own inline
                                    // opacity style (set on the inner motion.div)
                                    // doesn't fight with it and win via specificity.
                                    <div className="opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                                      <AnimatePresence initial={false}>
                                        {itemOpen && (
                                          <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{
                                              opacity: 1,
                                              height: "auto",
                                            }}
                                            exit={{ opacity: 0, height: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="overflow-hidden"
                                          >
                                            <div className="mt-1 space-y-1">
                                              {item.children?.map(
                                                (child, childIndex) => {
                                                  const childActive =
                                                    pathname === child.href ||
                                                    Boolean(
                                                      child.matchDetail?.test(
                                                        pathname,
                                                      ),
                                                    );
                                                  return (
                                                    <motion.div
                                                      key={child.href}
                                                      initial={{
                                                        x: -20,
                                                        opacity: 0,
                                                      }}
                                                      animate={{
                                                        x: 0,
                                                        opacity: 1,
                                                      }}
                                                      exit={{
                                                        x: -20,
                                                        opacity: 0,
                                                      }}
                                                      transition={{
                                                        delay:
                                                          childIndex * 0.05,
                                                        type: "spring",
                                                        stiffness: 300,
                                                      }}
                                                    >
                                                      <Link
                                                        href={child.href}
                                                        className={cn(
                                                          // No hover:translate-x-1 here
                                                          // (unlike the icon rows above):
                                                          // this pill's right edge sits
                                                          // right at its overflow-hidden
                                                          // ancestor's boundary, so a 4px
                                                          // nudge pushed its border past
                                                          // it — clipping the rounded
                                                          // corner into a visible "cut".
                                                          "ml-8 block truncate rounded-lg border px-3 py-2 text-sm transition-all",
                                                          childActive
                                                            ? "border-lupita-blue-border bg-background font-bold text-lupita-blue"
                                                            : "border-transparent text-muted-foreground hover:bg-lupita-blue/10 hover:text-sidebar-foreground",
                                                        )}
                                                      >
                                                        {child.label}
                                                      </Link>
                                                    </motion.div>
                                                  );
                                                },
                                              )}
                                            </div>
                                          </motion.div>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  )}
                                </motion.div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </nav>

            {/* ── User + sign out ── */}
            <div className="border-t border-sidebar-border px-3 py-4 lg:px-[18px] lg:group-hover/sidebar:px-3 group-data-[mobile-open=true]/sidebar:px-3">
              {user && (
                // No horizontal padding of its own — relies on the wrapper
                // above, which now has the same collapsed/expanded padding
                // dance as nav. A second px-3 here used to stack on top of it,
                // squeezing the avatar into less room than the wrapper's own
                // padding math assumed.
                <div className="mb-2 flex items-center gap-3">
                  <Avatar size="sm" shape="circle" color="muted">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </Avatar>
                  <div className="min-w-0 opacity-0 transition-opacity duration-200 lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                    <Typography
                      variant="body1"
                      className="truncate font-semibold text-sidebar-foreground"
                    >
                      {user.name}
                    </Typography>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        {/* Plain span, not Typography, as the asChild target:
                          Typography doesn't forward its ref, which Radix
                          needs here to measure and position the tooltip. */}
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top">{user.email}</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg py-2.5 text-sm font-medium text-sidebar-foreground transition-all hover:bg-lupita-blue/10 hover:text-sidebar-foreground",
                  "w-full justify-start px-3",
                  "lg:w-11 lg:justify-center lg:gap-0 lg:px-0",
                  "lg:group-hover/sidebar:w-full group-data-[mobile-open=true]/sidebar:w-full lg:group-hover/sidebar:justify-start group-data-[mobile-open=true]/sidebar:justify-start lg:group-hover/sidebar:gap-3 group-data-[mobile-open=true]/sidebar:gap-3 lg:group-hover/sidebar:px-3 group-data-[mobile-open=true]/sidebar:px-3 lg:group-hover/sidebar:hover:translate-x-1",
                )}
              >
                {isDark ? (
                  <Sun className="size-5 shrink-0" />
                ) : (
                  <Moon className="size-5 shrink-0" />
                )}
                <span className="w-0 overflow-hidden truncate whitespace-nowrap opacity-0 transition-[opacity,width] duration-200 lg:group-hover/sidebar:w-auto group-data-[mobile-open=true]/sidebar:w-auto lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                  {isDark ? "Modo claro" : "Modo oscuro"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg py-2.5 text-sm font-medium text-sidebar-foreground transition-all hover:bg-lupita-blue/10 hover:text-sidebar-foreground",
                  "w-full justify-start px-3",
                  "lg:w-11 lg:justify-center lg:gap-0 lg:px-0",
                  "lg:group-hover/sidebar:w-full group-data-[mobile-open=true]/sidebar:w-full lg:group-hover/sidebar:justify-start group-data-[mobile-open=true]/sidebar:justify-start lg:group-hover/sidebar:gap-3 group-data-[mobile-open=true]/sidebar:gap-3 lg:group-hover/sidebar:px-3 group-data-[mobile-open=true]/sidebar:px-3 lg:group-hover/sidebar:hover:translate-x-1",
                )}
              >
                <LogOut className="size-5 shrink-0" />
                <span className="w-0 overflow-hidden truncate whitespace-nowrap opacity-0 transition-[opacity,width] duration-200 lg:group-hover/sidebar:w-auto group-data-[mobile-open=true]/sidebar:w-auto lg:group-hover/sidebar:opacity-100 group-data-[mobile-open=true]/sidebar:opacity-100">
                  Cerrar sesión
                </span>
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
