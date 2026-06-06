/**
 * Authenticated app chrome — collapsible sidebar rail (w-64 ↔ w-[60px]).
 * Collapse state persisted to localStorage. Fixed left rail on md+.
 * Mobile: sticky header with hamburger → full-height overlay drawer.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BehaviorBinder } from "@/components/behavior-binder";
import { AppearancePatternOverlay } from "@/components/personalization/appearance-pattern-overlay";
import { ConversationSidebar } from "@/components/ops/conversation-sidebar";
import { useAuth } from "@/contexts/auth-context";
import { usePersonalization } from "@/contexts/personalization-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const isChatRoute = pathname === "/chat" || pathname.startsWith("/chat/");
  const { wallpaperDashboardUrl, wallpaperChatUrl, appearanceOverlay, appearancePattern } =
    usePersonalization();

  const { open: openUpgrade } = useUpgradeModal();

  const [mobileOpen, setMobileOpen] = useState(false);

  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("sidebar-collapsed") === "1";
  });

  // Expose sidebar width as CSS custom property on :root so fixed-positioned
  // children (like the memories batch bar) can align correctly.
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-w",
      collapsed ? "60px" : "256px",
    );
  }, [collapsed]);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem("sidebar-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
  }

  const activeWallpaper =
    isChatRoute && wallpaperChatUrl ? wallpaperChatUrl : wallpaperDashboardUrl;
  const scrimOpacity = Math.min(1, Math.max(0, appearanceOverlay / 100));

  const displayName =
    user?.displayName?.split(" ")[0] ??
    user?.email?.split("@")[0] ??
    "You";

  const initials = (user?.displayName ?? user?.email ?? "U")
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <div className="relative isolate min-h-screen text-[var(--es-text)] antialiased">
      {/* Base gradient */}
      <div
        className="fixed inset-0 z-0"
        aria-hidden
        style={{
          background: "linear-gradient(160deg, #131118 0%, #0f0e13 50%, #111019 100%)",
        }}
      />

      {activeWallpaper ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={activeWallpaper} alt="" className="fixed inset-0 z-0 h-full w-full object-cover" loading="eager" decoding="async" />
          <div className="fixed inset-0 z-0" aria-hidden style={{ opacity: scrimOpacity, background: "linear-gradient(180deg, rgba(15,14,19,0.92), rgba(15,14,19,0.80) 60%, rgba(15,14,19,0.70))" }} />
        </>
      ) : null}
      <AppearancePatternOverlay pattern={appearancePattern} />

      {/* ── Mobile drawer backdrop ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Sidebar (desktop rail + mobile drawer) ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r border-[var(--es-border)] bg-[var(--es-bg-2)]/80 backdrop-blur-xl transition-[width,transform] duration-300 ease-in-out
          md:translate-x-0 md:z-30
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${collapsed ? "w-[60px]" : "w-64"}
        `}
      >
        {/* Collapse toggle button */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-[72px] z-40 hidden md:flex h-6 w-6 items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] text-[var(--es-text-muted)] shadow-sm transition hover:bg-[var(--es-bg-3)] hover:text-[var(--es-text)]"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className={`transition-transform duration-300 ${collapsed ? "rotate-180" : "rotate-0"}`}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        {/* Logo */}
        <div className={`shrink-0 pb-4 pt-6 ${collapsed ? "px-[14px]" : "px-5"}`}>
          <Link href="/dashboard" className={`flex items-center ${collapsed ? "justify-center" : "gap-2.5"}`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--es-accent)] shadow-md shadow-[var(--es-accent)]/20">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            {!collapsed && (
              <span className="whitespace-nowrap text-sm font-bold tracking-wide text-[var(--es-text)]">EchoSoul</span>
            )}
          </Link>
        </div>

        {/* Nav */}
        <nav className={`flex min-h-0 flex-1 flex-col overflow-hidden pb-3 ${collapsed ? "px-1.5" : "px-3"}`}>
          {collapsed ? (
            // Icon-only collapsed nav
            <div className="flex flex-col items-center gap-1 pt-1">
              {[
                { href: "/dashboard", title: "Home", d: "M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" },
                { href: "/chat", title: "Chat", d: "M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" },
                { href: "/personas", title: "Personas", d: "M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
                { href: "/memories", title: "Memories", d: "M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5z" },
                { href: "/journal", title: "Journal", d: "M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" },
                { href: "/settings", title: "Settings", d: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" },
              ].map(({ href, title, d }) => {
                const active = href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    title={title}
                    onClick={() => setMobileOpen(false)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                      active
                        ? "bg-[var(--es-accent-soft)] text-[var(--es-accent-hover)]"
                        : "text-[var(--es-text-muted)] hover:bg-white/5 hover:text-[var(--es-text-soft)]"
                    }`}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
                    </svg>
                  </Link>
                );
              })}
            </div>
          ) : (
            <ConversationSidebar />
          )}
        </nav>

        {/* User section */}
        <div className={`shrink-0 border-t border-[var(--es-border)] py-4 ${collapsed ? "px-[14px]" : "px-4"}`}>
          {collapsed ? (
            // Collapsed: just avatar centered
            <div className="flex justify-center">
              <div
                title={displayName}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--es-accent)] text-[11px] font-bold text-white shadow-sm"
              >
                {initials}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--es-accent)] text-[11px] font-bold text-white shadow-sm">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--es-text)]">{displayName}</p>
                  <p className="truncate text-[10px] text-[var(--es-text-muted)]">{user?.email ?? ""}</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openUpgrade()}
                  className="flex-1 rounded-full border border-[var(--es-border)] py-1.5 text-center text-[11px] font-medium text-[var(--es-text-muted)] transition hover:border-[var(--es-accent-border)] hover:text-[var(--es-accent)]"
                >
                  Upgrade
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="flex-1 rounded-full border border-[var(--es-border)] py-1.5 text-center text-[11px] font-medium text-[var(--es-text-muted)] transition hover:border-rose-500/40 hover:text-rose-300"
                >
                  Sign out
                </button>
              </div>
              {/* Legal micro-footer */}
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                {[
                  { href: "/privacy", label: "Privacy" },
                  { href: "/terms", label: "Terms" },
                  { href: "/ai-ethics", label: "AI Ethics" },
                  { href: "/security", label: "Security" },
                ].map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-[var(--es-text-faint)] transition hover:text-[var(--es-text-muted)]"
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </aside>

      {/* ── Content ── */}
      <div
        className={`relative z-10 flex min-h-screen min-w-0 flex-col transition-[padding] duration-300 ease-in-out ${
          collapsed ? "md:pl-[60px]" : "md:pl-64"
        }`}
      >
        {/* Mobile header */}
        <header className="sticky top-0 z-20 border-b border-[var(--es-border)] bg-[var(--es-bg-2)]/90 backdrop-blur-md md:hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            {/* Hamburger — opens mobile sidebar drawer */}
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--es-text-muted)] transition hover:bg-white/5 hover:text-[var(--es-text)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--es-accent)]">
                <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              </div>
              <span className="text-sm font-bold text-[var(--es-text)]">EchoSoul</span>
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-full border border-[var(--es-border)] px-3 py-1.5 text-[11px] font-medium text-[var(--es-text-muted)] transition hover:text-rose-300"
            >
              Sign out
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto px-3 pb-3 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { href: "/dashboard", label: "Home" },
              { href: "/chat", label: "Chat" },
              { href: "/personas", label: "Personas" },
              { href: "/memories", label: "Memories" },
              { href: "/journal", label: "Journal" },
              { href: "/spotify", label: "Spotify" },
              { href: "/wellbeing", label: "Wellbeing" },
              { href: "/communities", label: "Circles" },
              { href: "/resources", label: "Resources" },
              { href: "/settings", label: "Settings" },
            ].map((nav) => {
              const active =
                nav.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname === nav.href || pathname.startsWith(`${nav.href}/`);
              return (
                <Link
                  key={nav.href}
                  href={nav.href}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[var(--es-accent)] text-white shadow-sm"
                      : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)]"
                  }`}
                >
                  {nav.label}
                </Link>
              );
            })}
          </div>
        </header>

        <main className="relative z-10 min-h-0 w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
          {children}
        </main>
      </div>

      <BehaviorBinder />
    </div>
  );
}
