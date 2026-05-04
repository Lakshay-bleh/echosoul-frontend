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
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      {/* sticky header */}
      <header className="sticky top-0 z-10 -mx-4 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">PERSONAS</p>
            <h1 className="es-text-gradient text-xl font-semibold sm:text-2xl">Voices &amp; companions</h1>
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search personas…"
            className="w-44 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)] sm:w-56"
          />
          <Link href="/personas/new" className="es-btn-brand rounded-full px-4 py-2 text-xs font-semibold">
            New persona
          </Link>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { key: "all", label: "All" },
            { key: "LOVED_ONE", label: "Loved ones" },
            { key: "COMPANION", label: "Companions" },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key as typeof filter)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                filter === f.key
                  ? "es-btn-brand text-white"
                  : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {isError ? (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
          {error instanceof Error ? error.message : "Unable to load personas."}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="es-card h-44 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : null}

      {!isLoading && personas.length === 0 ? (
        <div className="es-card rounded-2xl px-6 py-16 text-center">
          <p className="text-sm text-[var(--es-text-muted)]">
            {q.trim() || filter !== "all"
              ? "No personas match those filters."
              : "Your first persona is the doorway to every conversation here."}
          </p>
          {q.trim() === "" && filter === "all" ? (
            <>
              <Link href="/personas/new" className="es-btn-brand mt-4 inline-flex rounded-full px-5 py-2 text-xs font-semibold">
                Create your first persona
              </Link>
              <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-[var(--es-text-muted)]">
                Start with how they speak and one line they&apos;d use to greet you — refine later.
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      {!isLoading && personas.length > 0 ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {personas.map((p) => (
            <li key={p.id} className="es-card-strong group flex flex-col rounded-2xl p-4 transition hover:border-[var(--es-border-accent)]">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-sm font-semibold text-white"
                  style={{ background: avatarColor(p.id) }}
                >
                  {avatarInitials(p.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/personas/${p.id}`}
                    className="block truncate text-sm font-semibold text-[var(--es-text)] hover:text-rose-200"
                    title={p.name}
                  >
                    {p.name}
                  </Link>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                    {p.kind.replace("_", " ").toLowerCase()}
                    {p.companionStyle ? ` · ${p.companionStyle.replace(/_/g, " ").toLowerCase()}` : ""}
                  </p>
                </div>
                {p.isArchived ? (
                  <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
                    Archived
                  </span>
                ) : null}
              </div>

              <p className="mt-3 es-clamp-3 text-sm leading-relaxed text-[var(--es-text-soft)]">
                {p.description?.trim()
                  ? p.description
                  : preview(p.initialGreeting) ||
                    preview(p.promptTemplate) ||
                    "No description yet."}
              </p>

              <div className="mt-auto pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={startChatMut.isPending}
                    onClick={() => startChatMut.mutate(p.id)}
                    className="es-btn-brand rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    {startChatMut.isPending && startChatMut.variables === p.id ? "…" : "Talk"}
                  </button>
                  <Link
                    href={`/personas/${p.id}`}
                    className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium"
                  >
                    Profile
                  </Link>
                  <Link
                    href={`/memories?personaId=${encodeURIComponent(p.id)}`}
                    className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium"
                  >
                    Memories
                  </Link>
                  <Link
                    href={`/personas/${p.id}/edit`}
                    className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium"
                  >
                    Edit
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
