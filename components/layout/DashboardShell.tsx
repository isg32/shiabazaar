"use client";

import { useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, LogOut, Menu, Moon, Sun, X, type LucideIcon } from "lucide-react";
import { PANEL_THEME_COOKIE, type PanelTheme } from "@/lib/panel-theme-shared";

export type NavItem = { href: string; label: string; Icon: LucideIcon };
export type NavGroup = { label: string | null; items: NavItem[] };

type Props = {
  /** Nav groups rendered in the sidebar, in order. */
  groups: NavGroup[];
  /** Small uppercase badge under the wordmark, e.g. "Admin" or "Sales Desk". */
  badge: string;
  /** Where the brand link points. */
  homeHref?: string;
  /** The section root href — matched exactly for the "active" state; every other item uses startsWith. */
  activeBase: string;
  onSignOut: () => void | Promise<void>;
  /** Theme read from the cookie on the server, so the first paint is already right. */
  theme?: PanelTheme;
  children: React.ReactNode;
};

/**
 * The shared dashboard chrome used by `/admin`, `/desk` and `/dashboard`. Layout,
 * spacing and colours are identical across all three — only `groups` / `badge` /
 * `activeBase` differ. Light by default; the dark/light toggle is remembered in a
 * cookie. The light palette is a token remap scoped to `[data-panel-theme="light"]`
 * in globals.css, so pages keep using the same utility classes in both themes.
 */
export default function DashboardShell({
  groups,
  badge,
  homeHref = "/",
  activeBase,
  onSignOut,
  theme: initialTheme = "light",
  children,
}: Props) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<PanelTheme>(initialTheme);
  function toggleTheme() {
    const next: PanelTheme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.cookie = `${PANEL_THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }
  // The phone drawer remembers the path it was opened on, so it closes by itself
  // once a tapped link's page has arrived — keeping the pending spinner visible
  // until then instead of dropping the user back on the old page.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  const brand = (
    <Link prefetch={false} href={homeHref} onClick={close} className="flex items-center gap-2.5 text-on-dark">
      <svg viewBox="0 0 100 100" className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="25" y="25" width="50" height="50" />
        <rect x="25" y="25" width="50" height="50" transform="rotate(45 50 50)" />
        <circle cx="50" cy="50" r="8" />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="text-[15px] font-normal tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          Shia Bazaar
        </span>
        <span className="text-[7px] font-medium tracking-[0.2em] text-accent-amber uppercase mt-0.5">
          {badge}
        </span>
      </div>
    </Link>
  );

  return (
    <div
      data-panel-theme={theme}
      className={`${theme === "dark" ? "dark " : ""}min-h-screen flex flex-col md:flex-row bg-surface-dark text-on-dark`}
    >

      {/* ── Phone/tablet top bar ── */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-surface-dark border-b border-white/8" style={{ top: "env(safe-area-inset-top, 0px)" }}>
        {brand}
        <button onClick={() => setOpenOn(pathname)} aria-label="Open menu" aria-expanded={open}
          className="w-10 h-10 -mr-2 flex items-center justify-center rounded-md text-on-dark-soft hover:text-on-dark hover:bg-surface-dark-elevated">
          <Menu size={20} />
        </button>
      </header>
      {open && <div className="md:hidden fixed inset-0 z-40 bg-black/60" onClick={close} aria-hidden />}

      {/* ── Sidebar (drawer below md) ── */}
      <aside
        className={`w-64 md:w-56 shrink-0 flex flex-col bg-surface-dark border-r border-white/8 fixed inset-y-0 left-0 z-50 transition-transform duration-200 motion-reduce:transition-none md:static md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
        aria-label="Navigation"
      >

        {/* Brand */}
        <div className="px-5 py-5 border-b border-white/8 flex items-center justify-between">
          {brand}
          <button onClick={close} aria-label="Close menu" className="md:hidden w-9 h-9 -mr-2 flex items-center justify-center rounded-md text-on-dark-soft hover:text-on-dark">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-4 overflow-y-auto">
          {groups.map((group, gi) => (
            <div key={gi}>
              {group.label && (
                <p className="px-3 mb-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-on-dark-soft/50">
                  {group.label}
                </p>
              )}
              <div className="flex flex-col gap-0.5">
                {group.items.map(({ href, label, Icon }) => {
                  const active = href === activeBase ? pathname === activeBase : pathname.startsWith(href);
                  // prefetch={false} on every staff-area link: each prefetch renders the whole
                  // (dynamic, DB-heavy) page server-side, so ~20 sidebar links + filter links
                  // fired dozens of report renders at once and real clicks queued behind them.
                  // NavIcon shows a spinner on the clicked item until its page arrives.
                  return (
                    <Link prefetch={false}
                      key={href}
                      href={href}
                      onClick={() => { if (href === pathname) close(); }}
                      className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        active
                          ? "bg-primary/15 text-primary"
                          : "text-on-dark-soft hover:text-on-dark hover:bg-surface-dark-elevated"
                      }`}
                    >
                      <NavIcon Icon={Icon} />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sign out */}
        <div className="px-3 py-4 border-t border-white/8 flex flex-col gap-0.5">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-on-dark-soft hover:text-on-dark hover:bg-surface-dark-elevated transition-colors"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <button
            onClick={onSignOut}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-on-dark-soft hover:text-error hover:bg-error/10 transition-colors"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>

      </aside>

      {/* ── Main ── */}
      <main className="flex-1 min-w-0 overflow-auto bg-surface-dark-soft">
        {children}
      </main>

    </div>
  );
}

/** Sidebar icon that turns into a spinner while its link's navigation is pending. */
function NavIcon({ Icon }: { Icon: LucideIcon }) {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 size={15} className="animate-spin" aria-label="Loading" /> : <Icon size={15} />;
}
