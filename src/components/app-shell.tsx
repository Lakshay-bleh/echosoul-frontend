/**
 * Authenticated app chrome — clean sidebar rail with icons + labels.
 * Fixed left rail (w-64) on md+, sticky mobile header with scrollable nav chips.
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
  const { wallpaperDashboardUrl, wallpaperChatUrl, appearanceOverlay, appearancePattern } =
    usePersonalization();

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
          background:
            "radial-gradient(80% 60% at 0% 0%, rgba(168,85,247,0.14), transparent 60%), radial-gradient(70% 50% at 100% 0%, rgba(217,70,239,0.10), transparent 60%), linear-gradient(180deg, #0a0612 0%, #0a0612 60%, #120b1f 100%)",
        }}
      />

      {activeWallpaper ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={activeWallpaper} alt="" className="fixed inset-0 z-0 h-full w-full object-cover" loading="eager" decoding="async" />
          <div className="fixed inset-0 z-0" aria-hidden style={{ opacity: scrimOpacity, background: "linear-gradient(180deg, rgba(10,6,18,0.95), rgba(10,6,18,0.85) 60%, rgba(76,29,149,0.45))" }} />
        </>
      ) : null}
      <AppearancePatternOverlay pattern={appearancePattern} />

      {/* ── Desktop rail ── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-64 flex-col border-r border-[var(--es-border)] bg-[var(--es-bg-2)]/80 backdrop-blur-xl md:flex">
        {/* Logo */}
        <div className="shrink-0 px-5 pb-4 pt-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-rose-500 shadow-md shadow-violet-500/25">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            <span className="text-sm font-bold tracking-wide text-[var(--es-text)]">EchoSoul</span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pb-3">
          <ConversationSidebar />
        </nav>

        {/* User section */}
        <div className="shrink-0 border-t border-[var(--es-border)] px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-rose-500 text-[11px] font-bold text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--es-text)]">{displayName}</p>
              <p className="truncate text-[10px] text-[var(--es-text-muted)]">{user?.email ?? ""}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Link
              href="/pricing"
              className="flex-1 rounded-full border border-[var(--es-border)] py-1.5 text-center text-[11px] font-medium text-[var(--es-text-muted)] transition hover:border-violet-500/40 hover:text-[var(--es-text-soft)]"
            >
              Plans
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex-1 rounded-full border border-[var(--es-border)] py-1.5 text-center text-[11px] font-medium text-[var(--es-text-muted)] transition hover:border-rose-500/40 hover:text-rose-300"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* ── Content ── */}
      <div className="relative z-10 flex min-h-screen min-w-0 flex-col md:pl-64">
        {/* Mobile header */}
        <header className="sticky top-0 z-20 border-b border-[var(--es-border)] bg-[var(--es-bg-2)]/90 backdrop-blur-md md:hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-rose-500">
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
                      ? "bg-gradient-to-r from-violet-600 to-rose-500 text-white shadow"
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

      <BugReportFab />
      <BehaviorBinder />
    </div>
  );
}
