"use client";

/**
 * Personas — card gallery using --es-* tokens. Avatar = deterministic gradient
 * (consistent per persona id), prompt-template preview, "Talk", "Memories", "Edit".
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { ConversationWithPersona, Persona } from "@/types/api";

function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue},70%,55%), hsl(${(hue + 35) % 360},70%,45%))`;
}
function avatarInitials(name: string): string {
  return (
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "·"
  );
}

function preview(text: string | null | undefined, n = 220): string {
  const s = (text ?? "").trim().replace(/\s+/g, " ");
  if (s.length <= n) return s;
  return s.slice(0, n - 1) + "…";
}

export default function PersonasPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const router = useRouter();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "LOVED_ONE" | "COMPANION">("all");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
  });

  const startChatMut = useMutation({
    mutationFn: (personaId: string) =>
      apiJson<ConversationWithPersona>("/conversations", {
        method: "POST",
        body: JSON.stringify({ personaId }),
      }),
    onSuccess: (conv) => {
      void qc.invalidateQueries({ queryKey: ["conversations", uid] });
      router.push(`/chat/${conv.id}`);
    },
  });

  const personas = useMemo(() => {
    const all = data ?? [];
    const needle = q.trim().toLowerCase();
    return all.filter((p) => {
      if (filter !== "all" && p.kind !== filter) return false;
      if (!needle) return true;
      return (
        p.name.toLowerCase().includes(needle) ||
        (p.description ?? "").toLowerCase().includes(needle) ||
        (p.promptTemplate ?? "").toLowerCase().includes(needle)
      );
    });
  }, [data, filter, q]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Sticky header */}
      <header className="sticky top-0 z-10 -mx-4 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-[var(--es-text)] sm:text-3xl">Personas</h1>
            <p className="mt-0.5 text-sm text-[var(--es-text-soft)]">
              Voices and companions you&apos;ve created
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search personas…"
              className="w-44 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 sm:w-56"
            />
            <Link
              href="/personas/templates"
              className="shrink-0 rounded-full border border-violet-500/40 px-5 py-2.5 text-sm font-semibold text-violet-200 hover:bg-violet-950/30"
            >
              Pick a template
            </Link>
            <Link
              href="/personas/new"
              className="shrink-0 rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
            >
              Custom
            </Link>
          </div>
        </div>

        {/* Filter chips */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { key: "all", label: "All" },
            { key: "LOVED_ONE", label: "Loved ones" },
            { key: "COMPANION", label: "Companions" },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key as typeof filter)}
              className={`shrink-0 px-4 py-2 text-sm font-medium transition ${
                filter === f.key
                  ? "rounded-full bg-[var(--es-accent)] text-white"
                  : "rounded-full border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {isError ? (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
          {error instanceof Error ? error.message : "Unable to load personas."}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
          ))}
        </div>
      ) : null}

      {!isLoading && personas.length === 0 ? (
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-6 py-20 text-center">
          <p className="text-sm text-[var(--es-text-soft)]">
            {q.trim() || filter !== "all"
              ? "No personas match those filters."
              : "Your first persona is the doorway to every conversation here."}
          </p>
          {q.trim() === "" && filter === "all" ? (
            <>
              <Link
                href="/personas/new"
                className="mt-5 inline-flex rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
              >
                Create your first persona
              </Link>
              <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-[var(--es-text-soft)]">
                Start with how they speak and one line they&apos;d use to greet you — refine later.
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      {!isLoading && personas.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {personas.map((p) => (
            <li
              key={p.id}
              className="group flex flex-col rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-6 transition hover:border-violet-500/40"
            >
              <div className="flex items-start gap-4">
                {/* Avatar */}
                {p.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.avatarUrl}
                    alt=""
                    aria-hidden
                    className="h-14 w-14 shrink-0 rounded-full object-cover shadow-lg"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-sm font-bold text-white shadow-lg"
                    style={{ background: avatarColor(p.id) }}
                  >
                    {avatarInitials(p.name)}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/personas/${p.id}`}
                    className="block truncate font-semibold text-[var(--es-text)] hover:text-[var(--es-text)]"
                    title={p.name}
                  >
                    {p.name}
                  </Link>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                    {p.kind.replace("_", " ").toLowerCase()}
                    {p.companionStyle ? ` · ${p.companionStyle.replace(/_/g, " ").toLowerCase()}` : ""}
                  </p>
                </div>

                {p.isArchived ? (
                  <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">
                    Archived
                  </span>
                ) : null}
              </div>

              <p className="mt-4 es-clamp-3 text-sm leading-relaxed text-[var(--es-text-soft)]">
                {p.description?.trim()
                  ? p.description
                  : preview(p.initialGreeting) ||
                    preview(p.promptTemplate) ||
                    "No description yet."}
              </p>

              <div className="mt-auto pt-4">
                <div className="flex items-center gap-2">
                  {/* Primary CTA */}
                  <button
                    type="button"
                    disabled={startChatMut.isPending}
                    onClick={() => startChatMut.mutate(p.id)}
                    className="flex-1 rounded-full bg-[var(--es-accent)] px-4 py-2 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
                  >
                    {startChatMut.isPending && startChatMut.variables === p.id ? "…" : "Talk"}
                  </button>
                  {/* Secondary icon-only buttons */}
                  <Link
                    href={`/memories?personaId=${encodeURIComponent(p.id)}`}
                    title="Memories"
                    aria-label="Memories"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--es-border)] text-[var(--es-text-muted)] transition hover:border-violet-500/40 hover:text-[var(--es-text)]"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <path d="M3 9h18" />
                      <path d="M9 21V9" />
                    </svg>
                  </Link>
                  <Link
                    href={`/personas/${p.id}/edit`}
                    title="Edit persona"
                    aria-label="Edit persona"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--es-border)] text-[var(--es-text-muted)] transition hover:border-violet-500/40 hover:text-[var(--es-text)]"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </Link>
                  <Link
                    href={`/personas/${p.id}`}
                    title="View profile"
                    aria-label="View profile"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--es-border)] text-[var(--es-text-muted)] transition hover:border-violet-500/40 hover:text-[var(--es-text)]"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <circle cx="12" cy="7" r="4" />
                      <path d="M4 21v-1a8 8 0 0116 0v1" />
                    </svg>
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
