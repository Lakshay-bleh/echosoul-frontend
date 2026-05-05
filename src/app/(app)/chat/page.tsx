/**
 * Chat hub — lists all conversations and lets the user start a new one inline.
 */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { ConversationWithPersona, Persona } from "@/types/api";

const inputCls =
  "w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20";

function sortByRecent(list: ConversationWithPersona[]): ConversationWithPersona[] {
  return [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export default function ChatListPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const router = useRouter();
  const qc = useQueryClient();

  const listQuery = useQuery({
    queryKey: ["conversations", uid],
    queryFn: () => apiJson<ConversationWithPersona[]>("/conversations", { method: "GET" }),
    enabled: !!uid,
    staleTime: 15_000,
  });

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 60_000,
  });

  const threads = useMemo(() => sortByRecent(listQuery.data ?? []), [listQuery.data]);
  const personas = personasQuery.data ?? [];

  const [selectedPersonaId, setSelectedPersonaId] = useState("");
  const [title, setTitle] = useState("");
  const [showForm, setShowForm] = useState(false);

  const create = useMutation({
    mutationFn: () =>
      apiJson<ConversationWithPersona>("/conversations", {
        method: "POST",
        body: JSON.stringify({
          personaId: selectedPersonaId,
          title: title.trim() || undefined,
        }),
      }),
    onSuccess: async (c) => {
      await qc.invalidateQueries({ queryKey: ["conversations", uid] });
      router.push(`/chat/${c.id}`);
    },
  });

  const canStart = !!selectedPersonaId && !create.isPending;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Sticky header */}
      <header
        className="sticky top-0 z-20 flex shrink-0 items-start justify-between gap-3 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-4 backdrop-blur-xl sm:px-6"
        style={{ minHeight: "var(--es-header-h)" }}
      >
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[var(--es-text)]">Conversations</h1>
          <p className="mt-0.5 text-sm text-[var(--es-text-soft)]">
            Your ongoing chats with personas
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90"
        >
          {showForm ? "Cancel" : "+ New chat"}
        </button>
      </header>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6">

          {/* Inline new-chat form */}
          {showForm ? (
            <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-6 space-y-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                New conversation
              </p>

              <label className="block space-y-2">
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                  Choose a persona
                </span>
                {personasQuery.isLoading ? (
                  <div className="h-12 animate-pulse rounded-full bg-white/10" />
                ) : personas.length === 0 ? (
                  <p className="text-xs text-[var(--es-text-soft)]">
                    No personas yet.{" "}
                    <Link href="/personas/new" className="text-rose-300 hover:underline">
                      Create one first →
                    </Link>
                  </p>
                ) : (
                  <select
                    value={selectedPersonaId}
                    onChange={(e) => setSelectedPersonaId(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">— select —</option>
                    {personas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <label className="block space-y-2">
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                  Title (optional)
                </span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What's this chat about?"
                  className={inputCls}
                  maxLength={500}
                  onKeyDown={(e) => { if (e.key === "Enter" && canStart) create.mutate(); }}
                />
              </label>

              {create.isError ? (
                <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
                  {create.error instanceof Error ? create.error.message : "Could not start chat."}
                </p>
              ) : null}

              <button
                type="button"
                disabled={!canStart}
                onClick={() => create.mutate()}
                className="w-full rounded-full bg-gradient-to-r from-violet-600 to-rose-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90 disabled:opacity-40"
              >
                {create.isPending ? "Starting…" : "Start chat"}
              </button>
            </div>
          ) : null}

          {/* Thread list */}
          {listQuery.isLoading ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-20 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-20 animate-pulse rounded-2xl bg-white/10" />
            </div>
          ) : null}

          {listQuery.isError ? (
            <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
              {listQuery.error instanceof Error ? listQuery.error.message : "Could not load chats."}
            </p>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && threads.length === 0 ? (
            <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-6 py-16 text-center">
              <p className="text-sm text-[var(--es-text-soft)]">No conversations yet.</p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-5 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90"
              >
                Start your first chat
              </button>
            </div>
          ) : null}

          {!listQuery.isLoading && threads.length > 0 ? (
            <ul className="space-y-3">
              {threads.map((c) => {
                const title = c.title?.trim() || "Untitled conversation";
                const updated = new Date(c.updatedAt);
                const when = Number.isNaN(updated.getTime())
                  ? "—"
                  : updated.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
                return (
                  <li key={c.id}>
                    <Link
                      href={`/chat/${c.id}`}
                      className="flex items-center gap-4 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 transition hover:border-violet-500/40"
                    >
                      {/* Avatar circle */}
                      <span
                        aria-hidden
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-rose-500 text-xs font-bold text-white"
                      >
                        {(c.persona?.name ?? "?")[0]?.toUpperCase()}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[var(--es-text)]">{title}</p>
                        <div className="mt-0.5 flex items-center gap-2">
                          <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[var(--es-text-soft)]">
                            {c.persona?.name ?? "Persona"}
                          </span>
                          {c.pinned ? (
                            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-200">
                              Pinned
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <span className="shrink-0 text-xs text-[var(--es-text-soft)]">{when}</span>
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
