/**
 * Desktop sidebar — primary nav + up to 6 recent threads with persona avatar.
 * Themed via --es-* tokens.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { ConversationWithPersona } from "@/types/api";

const NAV: { href: string; label: string }[] = [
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
];

const MAX_SIDEBAR_CONVERSATIONS = 6;

function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue},70%,55%), hsl(${(hue + 35) % 360},70%,45%))`;
}
function avatarInitials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "·";
}
function relTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString();
}
function threadActive(pathname: string, id: string): boolean {
  return pathname === `/chat/${id}` || pathname.startsWith(`/chat/${id}/`);
}
function sortByRecent(list: ConversationWithPersona[]): ConversationWithPersona[] {
  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function ConversationSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const listQuery = useQuery({
    queryKey: ["conversations", uid],
    queryFn: () => apiJson<ConversationWithPersona[]>("/conversations", { method: "GET" }),
    enabled: !!uid,
    staleTime: 15_000,
  });

  const recentThreads = useMemo(() => {
    const raw = listQuery.data ?? [];
    return sortByRecent(raw).slice(0, MAX_SIDEBAR_CONVERSATIONS);
  }, [listQuery.data]);

  const totalThreads = listQuery.data?.length ?? 0;
  const moreCount = Math.max(0, totalThreads - recentThreads.length);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
      <div className="min-h-0 shrink overflow-y-auto pr-1">
        <p className="mb-2 px-1 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
          WORKSPACE
        </p>
        <ul className="space-y-0.5">
          {NAV.map(({ href, label }) => {
            const active =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[var(--es-brand-soft)] text-[var(--es-text)] ring-1 ring-[var(--es-border-accent)]"
                      : "text-[var(--es-text-soft)] hover:bg-white/5 hover:text-[var(--es-text)]"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mb-2 mt-5 flex items-baseline justify-between px-1">
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
            RECENT CHATS
          </p>
          <Link href="/chat" className="text-[10px] font-medium text-rose-300 hover:underline">
            All
          </Link>
        </div>

        {listQuery.isLoading ? (
          <div className="space-y-2 px-1">
            <div className="h-12 animate-pulse rounded-lg bg-white/5" />
            <div className="h-12 animate-pulse rounded-lg bg-white/5" />
            <div className="h-12 animate-pulse rounded-lg bg-white/5" />
          </div>
        ) : listQuery.isError ? (
          <p className="px-1 text-xs text-amber-200/90">
            {listQuery.error instanceof Error ? listQuery.error.message : "Could not load threads."}
          </p>
        ) : totalThreads === 0 ? (
          <p className="px-1 text-xs leading-relaxed text-[var(--es-text-muted)]">
            No threads yet. Start one from{" "}
            <Link href="/dashboard" className="font-medium text-rose-300 underline-offset-2 hover:underline">
              Home
            </Link>
            .
          </p>
        ) : (
          <>
            <ul className="space-y-0.5 overflow-hidden">
              {recentThreads.map((c) => {
                const active = threadActive(pathname, c.id);
                const title = c.title?.trim() || "Untitled";
                const personaName = c.persona?.name ?? "Persona";
                return (
                  <li key={c.id}>
                    <Link
                      href={`/chat/${c.id}`}
                      className={`flex items-start gap-2 rounded-lg px-2 py-2 text-left transition ${
                        active
                          ? "bg-[var(--es-brand-soft)] ring-1 ring-[var(--es-border-accent)]"
                          : "hover:bg-white/5"
                      }`}
                    >
                      <span
                        aria-hidden
                        className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white"
                        style={{ background: avatarColor(c.personaId || c.id) }}
                      >
                        {avatarInitials(personaName)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`line-clamp-1 text-[13px] font-medium ${active ? "text-[var(--es-text)]" : "text-[var(--es-text-soft)]"}`}>
                          {title}
                        </span>
                        <span className="mt-0.5 flex items-baseline justify-between gap-2 text-[10px] text-[var(--es-text-muted)]">
                          <span className="truncate">{personaName}</span>
                          <span className="shrink-0 tabular-nums">{relTime(c.updatedAt)}</span>
                        </span>
                      </span>
                      {c.pinned ? (
                        <span aria-hidden className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-brand-2)]" />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {moreCount > 0 ? (
              <Link
                href="/chat"
                className="mt-2 block px-1 text-[11px] font-medium text-rose-300/90 hover:text-rose-200 hover:underline"
              >
                {moreCount} more →
              </Link>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
