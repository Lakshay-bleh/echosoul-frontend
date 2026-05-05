/**
 * Authenticated app chrome — uses the unified --es-* tokens. Fixed left rail (w-64) on
 * md+, sticky mobile header with quick chips on small screens. Wallpaper + decoration
 * personalization preserved.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BehaviorBinder } from "@/components/behavior-binder";
import { BugReportFab } from "@/components/bug-report-fab";
import { AppearancePatternOverlay } from "@/components/personalization/appearance-pattern-overlay";
import { ConversationSidebar } from "@/components/ops/conversation-sidebar";
import { useAuth } from "@/contexts/auth-context";
import { usePersonalization } from "@/contexts/personalization-context";


export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const isChatRoute = pathname === "/chat" || pathname.startsWith("/chat/");
  const {
    wallpaperDashboardUrl,
    wallpaperChatUrl,
    appearanceOverlay,
    appearancePattern,
  } = usePersonalization();

  const activeWallpaper =
    isChatRoute && wallpaperChatUrl
      ? wallpaperChatUrl
      : wallpaperDashboardUrl;
  const scrimOpacity = Math.min(1, Math.max(0, appearanceOverlay / 100));

  const sidebarChrome = activeWallpaper
    ? "border-r border-[var(--es-border-strong)] bg-[var(--es-overlay)]"
    : "border-r border-[var(--es-border)] bg-[var(--es-surface)]";

  const mobileHeader = activeWallpaper
    ? "border-[var(--es-border-strong)] bg-[var(--es-overlay)]"
    : "border-[var(--es-border)] bg-[var(--es-overlay)]";

  return (
    <div className="relative isolate min-h-screen text-[var(--es-text)] antialiased">
      {/* Base radial brand gradient */}
      <div
        className="fixed inset-0 z-0"
        aria-hidden
        style={{
          background:
            "radial-gradient(80% 60% at 0% 0%, rgba(168,85,247,0.14), transparent 60%), radial-gradient(70% 50% at 100% 0%, rgba(217,70,239,0.10), transparent 60%), linear-gradient(180deg, #0a0612 0%, #0a0612 60%, #120b1f 100%)",
        }}
      />
      {activeWallpaper ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- user wallpaper URL */}
          <img
            src={activeWallpaper}
            alt=""
            className="fixed inset-0 z-0 h-full w-full object-cover"
            loading="eager"
            decoding="async"
          />
          <div
            className="fixed inset-0 z-0"
            aria-hidden
            style={{
              opacity: scrimOpacity,
              background:
                "linear-gradient(180deg, rgba(10,6,18,0.95), rgba(10,6,18,0.85) 60%, rgba(76,29,149,0.45))",
            }}
          />
        </>
      ) : null}
      <AppearancePatternOverlay pattern={appearancePattern} />

      {/* Desktop rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden h-screen w-64 flex-col backdrop-blur-xl md:flex ${sidebarChrome}`}
      >
        <div className="shrink-0 border-b border-[var(--es-border)] px-4 py-5">
          <Link
            href="/dashboard"
            className="es-text-gradient text-lg font-semibold tracking-tight"
          >
            EchoSoul
          </Link>
          <p className="mt-1 text-[11px] leading-snug text-[var(--es-text-muted)]">
            AI-guided conversations in a calm, private workspace.
          </p>
        </div>
        <div className="shrink-0 border-b border-[var(--es-border)] px-3 pb-2 pt-3">
          {[
            { href: "/dashboard", label: "Home", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
            { href: "/memories", label: "Memories", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg> },
            { href: "/spotify", label: "Spotify", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4"><circle cx="12" cy="12" r="10"/><path d="M8 12.5a7.8 7.8 0 0 1 8 0"/><path d="M6.5 10a10.3 10.3 0 0 1 11 0"/><path d="M9.5 15a5.3 5.3 0 0 1 5 0"/></svg> },
            { href: "/settings", label: "Settings", icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg> },
          ].map((item) => {
            const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                  active ? "bg-white/10 text-[var(--es-text)]" : "text-[var(--es-text-soft)] hover:bg-white/5 hover:text-[var(--es-text)]"
                }`}>
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </div>
        <nav className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pb-3 pt-3">
          <ConversationSidebar />
        </nav>
        <div className="shrink-0 space-y-2 border-t border-[var(--es-border)] px-4 py-4">
          <p className="truncate text-[11px] text-[var(--es-text-muted)]">
            {user?.email ?? user?.displayName ?? "Signed in"}
          </p>
          <div className="flex gap-2">
            <Link
              href="/pricing"
              className="es-btn-ghost flex-1 rounded-lg px-2 py-2 text-center text-[11px] font-medium"
            >
              Plans
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="es-btn-ghost flex-1 rounded-lg px-2 py-2 text-center text-[11px] font-medium"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="relative z-10 flex min-h-screen min-w-0 flex-col md:pl-64">
        {/* Mobile header */}
        <header
          className={`sticky top-0 z-20 border-b backdrop-blur-md md:hidden ${mobileHeader}`}
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <Link
              href="/dashboard"
              className="es-text-gradient text-base font-semibold"
            >
              EchoSoul
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="es-btn-ghost shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium"
            >
              Sign out
            </button>
          </div>
          <div className="border-t border-[var(--es-border)] px-3 pb-3 pt-2">
            <p className="mb-2 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
              QUICK NAV
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
                      active
                        ? "es-btn-brand text-white"
                        : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)]"
                    }`}
                  >
                    {nav.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </header>

        <main className="relative z-10 min-h-0 w-full max-w-none flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-12 2xl:px-16">
          {children}
        </main>
      </div>
      <BugReportFab />
      <BehaviorBinder />
    </div>
  );
}
