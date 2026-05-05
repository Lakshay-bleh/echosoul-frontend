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
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]";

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
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="es-btn-brand rounded-full px-4 py-2 text-xs font-semibold"
        >
          {showForm ? "Cancel" : "+ New chat"}
        </button>
      </header>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 space-y-6">

          {/* Inline new-chat form */}
          {showForm ? (
            <div className="es-card-strong rounded-2xl p-5 space-y-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
                New conversation
              </p>

              <label className="block space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                  Choose a persona
                </span>
                {personasQuery.isLoading ? (
                  <div className="h-9 animate-pulse rounded-xl bg-white/10" />
                ) : personas.length === 0 ? (
                  <p className="text-xs text-[var(--es-text-muted)]">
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

              <label className="block space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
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
                <p className="text-xs text-rose-300">
                  {create.error instanceof Error ? create.error.message : "Could not start chat."}
                </p>
              ) : null}

              <button
                type="button"
                disabled={!canStart}
                onClick={() => create.mutate()}
                className="es-btn-brand w-full rounded-xl py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                {create.isPending ? "Starting…" : "Start chat"}
              </button>
            </div>
          ) : null}

          {/* Thread list */}
          {listQuery.isLoading ? (
            <div className="space-y-3">
              <div className="h-14 animate-pulse rounded-xl bg-white/10" />
              <div className="h-14 animate-pulse rounded-xl bg-white/10" />
              <div className="h-14 animate-pulse rounded-xl bg-white/10" />
            </div>
          ) : null}

          {listQuery.isError ? (
            <p className="text-sm text-amber-200/90">
              {listQuery.error instanceof Error ? listQuery.error.message : "Could not load chats."}
            </p>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && threads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--es-border)] bg-[var(--es-surface)] px-6 py-12 text-center">
              <p className="text-sm text-[var(--es-text-muted)]">No conversations yet.</p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="es-btn-brand mt-4 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Start your first chat
              </button>
            </div>
          ) : null}

          {!listQuery.isLoading && threads.length > 0 ? (
            <ul className="space-y-2">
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
                      className="es-card flex flex-col gap-1 rounded-xl px-4 py-3 transition hover:border-[var(--es-border-accent)] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--es-text)]">{title}</span>
                        <span className="mt-0.5 block text-sm text-[var(--es-text-muted)]">
                          {c.persona?.name ?? "Persona"}
                          {c.pinned ? (
                            <span className="ml-2 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-200">
                              Pinned
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-[var(--es-text-muted)]">{when}</span>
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
