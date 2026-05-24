/**
 * Chat hub — search, filter, pin/unpin, delete, and start new conversations.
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

type SortKey = "recent" | "oldest" | "title";
type FilterKey = "all" | "pinned";

function sortConversations(
  list: ConversationWithPersona[],
  key: SortKey,
): ConversationWithPersona[] {
  const copy = [...list];
  switch (key) {
    case "recent":
      return copy.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
    case "oldest":
      return copy.sort(
        (a, b) =>
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      );
    case "title":
      return copy.sort((a, b) =>
        (a.title ?? "").localeCompare(b.title ?? ""),
      );
  }
}

function IconSearch() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  );
}

function IconPin({ filled }: { filled?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 17v5" />
      <path d="M5 9V4h14v5l-2 4H7l-2-4z" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  );
}

export default function ChatListPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const router = useRouter();
  const qc = useQueryClient();

  const listQuery = useQuery({
    queryKey: ["conversations", uid],
    queryFn: () =>
      apiJson<ConversationWithPersona[]>("/conversations", { method: "GET" }),
    enabled: !!uid,
    staleTime: 15_000,
  });

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 60_000,
  });

  const [selectedPersonaId, setSelectedPersonaId] = useState("");
  const [title, setTitle] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // ── Search / filter / sort ────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("recent");

  const personas = personasQuery.data ?? [];

  const threads = useMemo(() => {
    const raw = listQuery.data ?? [];
    const q = search.trim().toLowerCase();
    const filtered = raw.filter((c) => {
      if (filter === "pinned" && !c.pinned) return false;
      if (!q) return true;
      const t = (c.title ?? "").toLowerCase();
      const p = (c.persona?.name ?? "").toLowerCase();
      return t.includes(q) || p.includes(q);
    });
    return sortConversations(filtered, sort);
  }, [listQuery.data, search, filter, sort]);

  const totalCount = listQuery.data?.length ?? 0;
  const pinnedCount = (listQuery.data ?? []).filter((c) => c.pinned).length;

  // ── Mutations ─────────────────────────────────────────────────────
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

  const togglePin = useMutation({
    mutationFn: async (c: ConversationWithPersona) => {
      return apiJson<ConversationWithPersona>(`/conversations/${c.id}`, {
        method: "PATCH",
        body: JSON.stringify({ pinned: !c.pinned }),
      });
    },
    onMutate: async (c) => {
      await qc.cancelQueries({ queryKey: ["conversations", uid] });
      const prev = qc.getQueryData<ConversationWithPersona[]>([
        "conversations",
        uid,
      ]);
      qc.setQueryData<ConversationWithPersona[]>(
        ["conversations", uid],
        (old) =>
          (old ?? []).map((x) =>
            x.id === c.id ? { ...x, pinned: !x.pinned } : x,
          ),
      );
      return { prev };
    },
    onError: (_err, _c, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(["conversations", uid], ctx.prev);
      }
    },
    onSettled: () =>
      qc.invalidateQueries({ queryKey: ["conversations", uid] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await apiJson<void>(`/conversations/${id}`, { method: "DELETE" });
      return id;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["conversations", uid] });
      const prev = qc.getQueryData<ConversationWithPersona[]>([
        "conversations",
        uid,
      ]);
      qc.setQueryData<ConversationWithPersona[]>(
        ["conversations", uid],
        (old) => (old ?? []).filter((x) => x.id !== id),
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) {
        qc.setQueryData(["conversations", uid], ctx.prev);
      }
    },
    onSettled: () =>
      qc.invalidateQueries({ queryKey: ["conversations", uid] }),
  });

  const canStart = !!selectedPersonaId && !create.isPending;

  async function onDelete(id: string) {
    try {
      await remove.mutateAsync(id);
    } catch {
      /* surfaced via cache rollback */
    } finally {
      setDeleteConfirmId(null);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Sticky header */}
      <header
        className="sticky top-0 z-20 flex shrink-0 items-start justify-between gap-3 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-4 backdrop-blur-xl sm:px-6"
        style={{ minHeight: "var(--es-header-h)" }}
      >
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[var(--es-text)]">
            Conversations
          </h1>
          <p className="mt-0.5 text-sm text-[var(--es-text-soft)]">
            {totalCount} {totalCount === 1 ? "thread" : "threads"} · {pinnedCount}{" "}
            pinned
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="shrink-0 rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
        >
          {showForm ? "Cancel" : "+ New chat"}
        </button>
      </header>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6">
          {/* New-chat form */}
          {showForm ? (
            <div className="space-y-5 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-6">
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
                    <Link
                      href="/personas/new"
                      className="text-[var(--es-accent-hover)] hover:underline"
                    >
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
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && canStart) create.mutate();
                  }}
                />
              </label>

              {create.isError ? (
                <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
                  {create.error instanceof Error
                    ? create.error.message
                    : "Could not start chat."}
                </p>
              ) : null}

              <button
                type="button"
                disabled={!canStart}
                onClick={() => create.mutate()}
                className="w-full rounded-full bg-[var(--es-accent)] py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
              >
                {create.isPending ? "Starting…" : "Start chat"}
              </button>
            </div>
          ) : null}

          {/* Search + filter + sort toolbar */}
          {totalCount > 0 ? (
            <div className="space-y-3">
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--es-text-faint)]">
                  <IconSearch />
                </span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title or persona…"
                  className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] py-3 pl-11 pr-12 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[var(--es-text-faint)] hover:text-[var(--es-text)]"
                  >
                    Clear
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 rounded-full border border-[var(--es-border)] bg-white/[0.03] p-1">
                  {(
                    [
                      { key: "all" as FilterKey, label: `All · ${totalCount}` },
                      {
                        key: "pinned" as FilterKey,
                        label: `Pinned · ${pinnedCount}`,
                      },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFilter(opt.key)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        filter === opt.key
                          ? "bg-[var(--es-accent)] text-white shadow-sm"
                          : "text-[var(--es-text-soft)] hover:text-[var(--es-text)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 text-xs text-[var(--es-text-soft)]">
                  Sort
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortKey)}
                    className="rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-1.5 text-xs text-[var(--es-text)] outline-none focus:border-violet-500/60"
                  >
                    <option value="recent">Most recent</option>
                    <option value="oldest">Oldest</option>
                    <option value="title">Title (A→Z)</option>
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {/* States */}
          {listQuery.isLoading ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-20 animate-pulse rounded-2xl bg-white/10" />
              <div className="h-20 animate-pulse rounded-2xl bg-white/10" />
            </div>
          ) : null}

          {listQuery.isError ? (
            <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
              {listQuery.error instanceof Error
                ? listQuery.error.message
                : "Could not load chats."}
            </p>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && totalCount === 0 ? (
            <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-6 py-16 text-center">
              <p className="text-sm text-[var(--es-text-soft)]">
                No conversations yet.
              </p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-5 inline-flex items-center justify-center rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
              >
                Start your first chat
              </button>
            </div>
          ) : null}

          {/* No-results state (filtered) */}
          {!listQuery.isLoading && totalCount > 0 && threads.length === 0 ? (
            <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-6 py-12 text-center">
              <p className="text-sm text-[var(--es-text-soft)]">
                No conversations match your filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-3 text-xs font-semibold text-[var(--es-accent-hover)] hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : null}

          {/* Thread list */}
          {!listQuery.isLoading && threads.length > 0 ? (
            <ul className="space-y-3">
              {threads.map((c) => {
                const displayTitle = c.title?.trim() || "Untitled conversation";
                const updated = new Date(c.updatedAt);
                const when = Number.isNaN(updated.getTime())
                  ? "—"
                  : updated.toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    });
                const togglingPin =
                  togglePin.isPending && togglePin.variables?.id === c.id;
                const deleting =
                  remove.isPending && remove.variables === c.id;
                return (
                  <li key={c.id}>
                    <div
                      className={`group flex items-center gap-4 rounded-2xl border bg-white/[0.03] p-5 transition hover:border-violet-500/40 ${
                        c.pinned
                          ? "border-[var(--es-accent-border)]"
                          : "border-[var(--es-border)]"
                      } ${deleting ? "opacity-50" : ""}`}
                    >
                      <Link
                        href={`/chat/${c.id}`}
                        className="flex min-w-0 flex-1 items-center gap-4"
                      >
                        <span
                          aria-hidden
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--es-accent)] text-xs font-bold text-white"
                        >
                          {(c.persona?.name ?? "?")[0]?.toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[var(--es-text)]">
                            {displayTitle}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[var(--es-text-soft)]">
                              {c.persona?.name ?? "Persona"}
                            </span>
                            {c.pinned ? (
                              <span className="rounded-full bg-[var(--es-accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--es-accent-hover)]">
                                Pinned
                              </span>
                            ) : null}
                            <span className="text-[10px] text-[var(--es-text-faint)]">
                              {when}
                            </span>
                          </div>
                        </div>
                      </Link>

                      {/* Action buttons / inline delete confirm */}
                      {deleteConfirmId === c.id ? (
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="hidden text-xs text-[var(--es-text-soft)] sm:block">Delete?</span>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="rounded-full border border-[var(--es-border)] px-3 py-1.5 text-xs text-[var(--es-text-soft)] hover:border-violet-500/40"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(c.id)}
                            disabled={deleting}
                            className="rounded-full bg-rose-600/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                          >
                            {deleting ? "…" : "Delete"}
                          </button>
                        </div>
                      ) : (
                        <div className="flex shrink-0 items-center gap-1 opacity-100 transition md:opacity-60 md:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => togglePin.mutate(c)}
                            disabled={togglingPin || deleting}
                            title={c.pinned ? "Unpin" : "Pin"}
                            aria-label={c.pinned ? "Unpin conversation" : "Pin conversation"}
                            className={`grid h-10 w-10 place-items-center rounded-full border transition ${
                              c.pinned
                                ? "border-[var(--es-accent-border)] bg-[var(--es-accent-soft)] text-[var(--es-accent-hover)]"
                                : "border-[var(--es-border)] text-[var(--es-text-soft)] hover:border-violet-500/40 hover:text-[var(--es-text)]"
                            } disabled:opacity-40`}
                          >
                            <IconPin filled={c.pinned} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(c.id)}
                            disabled={togglingPin || deleting}
                            title="Delete"
                            aria-label="Delete conversation"
                            className="grid h-10 w-10 place-items-center rounded-full border border-[var(--es-border)] text-[var(--es-text-soft)] transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                          >
                            <IconTrash />
                          </button>
                        </div>
                      )}
                    </div>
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
