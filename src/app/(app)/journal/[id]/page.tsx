"use client";

/**
 * Journal entry detail with full CRUD:
 *   GET    /journal/:id              read
 *   PATCH  /journal/:id              update title/content/mood/tags  (inline edit toggle)
 *   PATCH  /journal/:id/pin          pin / unpin
 *   DELETE /journal/:id              soft-delete
 *   POST   /journal/:id/analyze      AI reflection
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { JournalEntry } from "@/types/api";

const MOOD_LABELS: Record<number, string> = {
  1: "really low", 2: "low", 3: "off", 4: "meh", 5: "ok",
  6: "decent", 7: "good", 8: "bright", 9: "great", 10: "soaring",
};

function moodColor(score: number | null): string {
  if (score == null) return "var(--es-text-muted)";
  if (score <= 3) return "#fda4af";
  if (score <= 6) return "#fcd34d";
  return "#86efac";
}

const inputCls =
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]";

export default function JournalDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();

  const entryQuery = useQuery({
    queryKey: ["journal-entry", id, uid],
    queryFn: () => apiJson<JournalEntry>(`/journal/${id}`, { method: "GET" }),
    enabled: !!uid && !!id,
  });

  // Edit-mode state — hydrated from the loaded entry
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [moodOn, setMoodOn] = useState(false);
  const [mood, setMood] = useState(5);
  const [tags, setTags] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    const j = entryQuery.data;
    if (!j) return;
    setTitle(j.title ?? "");
    setContent(j.content ?? "");
    setMoodOn(j.moodScore != null);
    setMood(j.moodScore ?? 5);
    setTags((j.tags ?? []).join(", "));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryQuery.data?.id, entryQuery.data?.updatedAt]);

  const analyzeMut = useMutation({
    mutationFn: () => apiJson<JournalEntry>(`/journal/${id}/analyze`, { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["journal-entry", id, uid] }),
  });

  const pinMut = useMutation({
    mutationFn: (pinned: boolean) =>
      apiJson<JournalEntry>(`/journal/${id}/pin`, {
        method: "PATCH",
        body: JSON.stringify({ pinned }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["journal-entry", id, uid] }),
  });

  const updateMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiJson<JournalEntry>(`/journal/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: async () => {
      setEditing(false);
      setEditError(null);
      await qc.invalidateQueries({ queryKey: ["journal-entry", id, uid] });
      await qc.invalidateQueries({ queryKey: ["journal-list"] });
    },
    onError: (e) =>
      setEditError(e instanceof Error ? e.message : "Could not save changes."),
  });

  const deleteMut = useMutation({
    mutationFn: () => apiJson<void>(`/journal/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["journal-list"] });
      router.push("/journal");
    },
  });

  function onSave() {
    setEditError(null);
    const t = title.trim();
    const c = content.trim();
    if (!t || !c) {
      setEditError("Title and entry are required.");
      return;
    }
    const tagList = tags
      .split(",")
      .map((x) => x.trim().toLowerCase().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 8);
    const body: Record<string, unknown> = { title: t, content: c, tags: tagList };
    body.moodScore = moodOn ? mood : null;
    updateMut.mutate(body);
  }

  function onCancelEdit() {
    setEditError(null);
    setEditing(false);
    const j = entryQuery.data;
    if (!j) return;
    setTitle(j.title ?? "");
    setContent(j.content ?? "");
    setMoodOn(j.moodScore != null);
    setMood(j.moodScore ?? 5);
    setTags((j.tags ?? []).join(", "));
  }

  const j = entryQuery.data;
  const created = j ? new Date(j.createdAt) : null;
  const updated = j ? new Date(j.updatedAt) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-12">
      <header>
        <Link href="/journal" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
          ← Journal
        </Link>
      </header>

      {entryQuery.isLoading ? (
        <div className="es-card h-40 animate-pulse rounded-2xl" />
      ) : null}
      {entryQuery.isError ? (
        <p className="es-card rounded-2xl p-4 text-sm text-rose-300">Entry not found.</p>
      ) : null}

      {j ? (
        <>
          <article className="es-card-strong rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                  {created && !Number.isNaN(created.getTime())
                    ? created.toLocaleString(undefined, {
                        weekday: "short", day: "2-digit", month: "short",
                        year: "numeric", hour: "2-digit", minute: "2-digit",
                      })
                    : ""}
                  {updated && updated.getTime() !== created?.getTime() ? (
                    <span className="ml-2 text-[var(--es-text-faint)]">
                      · edited {updated.toLocaleDateString()}
                    </span>
                  ) : null}
                </p>
                {!editing ? (
                  <h1 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight">
                    {j.title || "Untitled entry"}
                  </h1>
                ) : null}
                {!editing ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--es-text-muted)]">
                    {j.moodScore != null ? (
                      <span
                        className="inline-grid h-6 min-w-6 place-items-center rounded-full px-2 text-[10px] font-semibold text-[var(--es-bg)]"
                        style={{ background: moodColor(j.moodScore) }}
                      >
                        mood {j.moodScore}/10
                      </span>
                    ) : null}
                    {j.pinned ? (
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-200">
                        Pinned
                      </span>
                    ) : null}
                    {(j.tags ?? []).slice(0, 6).map((t) => (
                      <span key={t} className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5">
                        #{t}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 gap-2">
                {!editing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pinMut.isPending}
                      onClick={() => void pinMut.mutateAsync(!(j.pinned ?? false))}
                      className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
                    >
                      {pinMut.isPending ? "…" : j.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      disabled={deleteMut.isPending}
                      onClick={() => {
                        if (window.confirm("Delete this entry? This cannot be undone.")) {
                          deleteMut.mutate();
                        }
                      }}
                      className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
                    >
                      {deleteMut.isPending ? "…" : "Delete"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onCancelEdit}
                      disabled={updateMut.isPending}
                      className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={onSave}
                      disabled={updateMut.isPending}
                      className="es-btn-brand rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-40"
                    >
                      {updateMut.isPending ? "Saving…" : "Save"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* BODY — view or edit */}
            {!editing ? (
              <p className="mt-5 whitespace-pre-wrap text-[15px] leading-[1.7] text-[var(--es-text-soft)]">
                {j.content}
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {editError ? (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
                    {editError}
                  </p>
                ) : null}
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                    Title
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`mt-1.5 ${inputCls}`}
                    maxLength={500}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                    Entry
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={10}
                    className={`mt-1.5 resize-y ${inputCls} text-[14.5px] leading-relaxed`}
                  />
                  <p className="mt-1 text-[11px] text-[var(--es-text-faint)]">
                    {content.trim().split(/\s+/).filter(Boolean).length} words
                  </p>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                    <input
                      type="checkbox"
                      checked={moodOn}
                      onChange={(e) => setMoodOn(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[var(--es-border)] bg-[var(--es-bg-2)] accent-[var(--es-brand-2)]"
                    />
                    Mood (1–10)
                  </label>
                  {moodOn ? (
                    <div className="mt-2 flex items-center gap-3">
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={mood}
                        onChange={(e) => setMood(Number(e.target.value))}
                        className="flex-1 accent-[var(--es-brand-2)]"
                      />
                      <span className="es-text-gradient w-24 text-right text-sm font-semibold">
                        {mood} · {MOOD_LABELS[mood]}
                      </span>
                    </div>
                  ) : null}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                    Tags (comma-separated)
                  </label>
                  <input
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="e.g. work, sleep, family"
                    className={`mt-1.5 ${inputCls}`}
                  />
                </div>
              </div>
            )}
          </article>

          {!editing && j.aiSummary ? (
            <section className="rounded-2xl border border-emerald-500/25 bg-emerald-950/25 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-200/80">
                Reflection
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-emerald-50/95">
                {j.aiSummary}
              </p>
              <p className="mt-3 text-[10px] text-emerald-200/60">
                EchoSoul does not provide therapy or medical advice. If you&apos;re in crisis, contact local emergency services.
              </p>
            </section>
          ) : null}

          {!editing ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void analyzeMut.mutateAsync()}
                disabled={analyzeMut.isPending}
                className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40"
              >
                {analyzeMut.isPending ? "Reflecting…" : j.aiSummary ? "Re-reflect" : "Ask AI to reflect"}
              </button>
              <Link href="/wellbeing?tab=progress" className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium">
                See trends
              </Link>
            </div>
          ) : null}

          {analyzeMut.isError ? (
            <p className="rounded-xl border border-amber-500/25 bg-amber-950/30 px-3 py-2 text-sm text-amber-100/95">
              {analyzeMut.error instanceof Error
                ? analyzeMut.error.message
                : "Could not generate a reflection. Try again in a moment."}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
