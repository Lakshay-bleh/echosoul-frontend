/**
 * Chat hub — lists all conversations so /chat is a chooser, not an auto-redirect to one thread.
 * Lives inside the chat shell (full-bleed). Single scrollable column.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { ConversationWithPersona } from "@/types/api";

function sortByRecent(list: ConversationWithPersona[]): ConversationWithPersona[] {
  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export default function ChatListPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const listQuery = useQuery({
    queryKey: ["conversations", uid],
    queryFn: () =>
      apiJson<ConversationWithPersona[]>("/conversations", { method: "GET" }),
    enabled: !!uid,
    staleTime: 15_000,
  });

  const threads = useMemo(
    () => sortByRecent(listQuery.data ?? []),
    [listQuery.data],
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Sticky header in the chat shell */}
      <header
        className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-3 backdrop-blur-xl sm:px-6"
        style={{ minHeight: "var(--es-header-h)" }}
      >
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
            CHAT
          </p>
          <h1 className="es-text-gradient text-base font-semibold sm:text-lg">
            Conversations
          </h1>
        </div>
        <Link
          href="/dashboard"
          className="es-btn-brand rounded-full px-4 py-2 text-xs font-semibold"
        >
          New chat on Home
        </Link>
      </header>

      {/* Scrollable list */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
          <p className="text-sm text-[var(--es-text-muted)]">
            Pick a thread below — each chat is tied to a persona.
          </p>

          {listQuery.isLoading ? (
            <div className="mt-6 space-y-3">
              <div className="h-14 animate-pulse rounded-xl bg-white/10" />
              <div className="h-14 animate-pulse rounded-xl bg-white/10" />
              <div className="h-14 animate-pulse rounded-xl bg-white/10" />
            </div>
          ) : null}

          {listQuery.isError ? (
            <p className="mt-6 text-sm text-amber-200/90">
              {listQuery.error instanceof Error
                ? listQuery.error.message
                : "Could not load chats."}
            </p>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && threads.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-[var(--es-border)] bg-[var(--es-surface)] px-6 py-12 text-center">
              <p className="text-sm text-[var(--es-text-muted)]">
                No conversations yet.
              </p>
              <Link
                href="/dashboard"
                className="es-btn-brand mt-4 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Go to Home to start a chat
              </Link>
            </div>
          ) : null}

          {!listQuery.isLoading && threads.length > 0 ? (
            <ul className="mt-6 space-y-2">
              {threads.map((c) => {
                const title = c.title?.trim() || "Untitled conversation";
                const updated = new Date(c.updatedAt);
                const when = Number.isNaN(updated.getTime())
                  ? "—"
                  : updated.toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    });
                return (
                  <li key={c.id}>
                    <Link
                      href={`/chat/${c.id}`}
                      className="es-card flex flex-col gap-1 rounded-xl px-4 py-3 transition hover:border-[var(--es-border-accent)] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--es-text)]">
                          {title}
                        </span>
                        <span className="mt-0.5 block text-sm text-[var(--es-text-muted)]">
                          {c.persona?.name ?? "Persona"}
                          {c.pinned ? (
                            <span className="ml-2 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-200">
                              Pinned
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-[var(--es-text-muted)]">
                        {when}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
