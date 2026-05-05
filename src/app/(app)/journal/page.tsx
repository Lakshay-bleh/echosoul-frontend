/**
 * Journal home — private writing space using the unified --es-* tokens.
 * Sticky header, prompt chips, card grid of entries. No emojis.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { JournalEntry, PaginatedJournal } from "@/types/api";

const PROMPTS: { label: string; seed: string }[] = [
  { label: "Three wins today",
    seed: "Three things that went well today (even small ones):\n\n1. \n2. \n3. \n" },
  { label: "What I'm carrying",
    seed: "What's weighing on me right now — facts first, then how it feels:\n\n" },
  { label: "Tomorrow's intention",
    seed: "One intention for tomorrow that's kind and realistic:\n\n" },
  { label: "Gratitude",
    seed: "I'm grateful for:\n\n" },
  { label: "Body scan",
    seed: "Where am I holding tension right now? What might it be saying?\n\n" },
  { label: "Letter unsent",
    seed: "A letter I'll never send — to ___:\n\n" },
];

function moodColor(score: number | null): string {
  if (score == null) return "var(--es-text-muted)";
  if (score <= 3) return "#fda4af"; // rose
  if (score <= 6) return "#fcd34d"; // amber
  return "#86efac"; // green
}

function MoodDot({ score }: { score: number | null }) {
  if (score == null) {
    return <span className="inline-block h-2 w-2 rounded-full bg-[var(--es-text-faint)]" aria-hidden />;
  }
  return (
    <span
      className="inline-grid h-6 w-6 place-items-center rounded-full text-[10px] font-semibold text-[var(--es-bg)]"
      style={{ background: moodColor(score) }}
      aria-label={`Mood ${score} of 10`}
    >
      {score}
    </span>
  );
}

export default function JournalIndexPage() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [q, setQ] = useState("");

  const listQuery = useQuery({
    queryKey: ["journal-list", uid],
    queryFn: () =>
      apiJson<PaginatedJournal>("/journal?limit=80&page=1", { method: "GET" }),
    enabled: !!uid,
  });

  const items = useMemo(() => {
    const raw = listQuery.data?.items ?? [];
    const n = q.trim().toLowerCase();
    if (!n) return raw;
    return raw.filter((j: JournalEntry) =>
      [j.title, j.content, ...(j.tags ?? [])].some((x) => (x ?? "").toLowerCase().includes(n)),
    );
  }, [listQuery.data, q]);

  const pinned = items.filter((j) => j.pinned);
  const rest = items.filter((j) => !j.pinned);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Sticky header */}
      <header className="sticky top-0 z-10 -mx-4 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-[var(--es-text)] sm:text-3xl">Journal</h1>
            <p className="mt-0.5 text-sm text-[var(--es-text-soft)]">
              A private page for reflection — nothing here is shared
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search entries…"
              className="w-44 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 sm:w-56"
            />
            <Link
              href="/journal/new"
              className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90"
            >
              New entry
            </Link>
          </div>
        </div>
      </header>

      {/* Prompt chips */}
      <section aria-label="Guided prompts">
        <h2 className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
          Start from a prompt
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PROMPTS.map((p) => (
            <Link
              key={p.label}
              href={`/journal/new?prompt=${encodeURIComponent(p.seed)}`}
              className="rounded-full border border-[var(--es-border)] px-4 py-2 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40"
            >
              {p.label}
            </Link>
          ))}
        </div>
      </section>

      {listQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
        </div>
      ) : null}

      {listQuery.isError ? (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
          {listQuery.error instanceof Error ? listQuery.error.message : "Could not load journal."}
        </p>
      ) : null}

      {!listQuery.isLoading && items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-6 py-16 text-center">
          <p className="text-sm text-[var(--es-text-soft)]">
            {q.trim() ? "No entries match that search." : "No entries yet — your journal is ready when you are."}
          </p>
          {!q.trim() ? (
            <Link
              href="/journal/new"
              className="mt-5 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90"
            >
              Write your first entry
            </Link>
          ) : null}
        </div>
      ) : null}

      {pinned.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Pinned</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {pinned.map((j) => <EntryCard key={j.id} j={j} />)}
          </div>
        </section>
      ) : null}

      {rest.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">All entries</h2>
            <p className="text-[11px] text-[var(--es-text-soft)]">{items.length} shown · newest first</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {rest.map((j) => <EntryCard key={j.id} j={j} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function EntryCard({ j }: { j: JournalEntry }) {
  const created = new Date(j.createdAt);
  const when = Number.isNaN(created.getTime())
    ? ""
    : created.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
  const preview = (j.content ?? "").trim().split("\n").slice(0, 4).join(" ").slice(0, 240);
  return (
    <Link
      href={`/journal/${j.id}`}
      className="group flex flex-col gap-3 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 transition hover:border-violet-500/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">{when}</p>
          <h3 className="mt-1 truncate text-base font-bold text-[var(--es-text)]">
            {j.title?.trim() || "Untitled entry"}
          </h3>
        </div>
        <MoodDot score={j.moodScore ?? null} />
      </div>
      {preview ? (
        <p className="es-clamp-3 text-sm leading-relaxed text-[var(--es-text-soft)]">{preview}</p>
      ) : null}
      {(j.tags ?? []).length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {j.tags!.slice(0, 5).map((t) => (
            <span
              key={t}
              className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]"
            >
              #{t}
            </span>
          ))}
        </div>
      ) : null}
    </Link>
  );
}
