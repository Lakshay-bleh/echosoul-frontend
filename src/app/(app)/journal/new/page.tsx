/**
 * Create a journal entry via POST /v1/journal, then open the entry detail page.
 * Themed with --es-* tokens. No emojis. Mood is a 1–10 slider.
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TrustStrip } from "@/components/trust-strip";
import { apiJson } from "@/lib/api";
import { invalidateDashboardQueries } from "@/lib/dashboard-cache";
import type { JournalEntry } from "@/types/api";

const MOOD_LABELS: Record<number, string> = {
  1: "really low",
  2: "low",
  3: "off",
  4: "meh",
  5: "ok",
  6: "decent",
  7: "good",
  8: "bright",
  9: "great",
  10: "soaring",
};

export default function NewJournalPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [moodOn, setMoodOn] = useState(false);
  const [mood, setMood] = useState(5);
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = new URLSearchParams(window.location.search).get("prompt");
    if (!raw) return;
    try {
      const decoded = decodeURIComponent(raw.replace(/\+/g, " "));
      setContent((c) => (c.trim() ? c : decoded));
    } catch {
      setContent((c) => (c.trim() ? c : raw));
    }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const t = title.trim();
    const c = content.trim();
    if (!t || !c) {
      setError("Title and body are required.");
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { title: t, content: c };
      if (moodOn) body.moodScore = mood;
      const tagList = tags
        .split(",")
        .map((x) => x.trim().toLowerCase().replace(/^#/, ""))
        .filter(Boolean)
        .slice(0, 8);
      if (tagList.length) body.tags = tagList;
      const created = await apiJson<JournalEntry>("/journal", {
        method: "POST",
        body: JSON.stringify(body),
      });
      void qc.invalidateQueries({ queryKey: ["journal-list"] });
      invalidateDashboardQueries(qc);
      router.push(`/journal/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
      <header>
        <Link href="/journal" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
          ← Journal
        </Link>
        <p className="mt-3 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
          NEW ENTRY
        </p>
        <h1 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight">
          Put it on the page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">
          A line or a long reflection — both are valid. You can add AI reflection from the entry view.
        </p>
      </header>

      <TrustStrip className="es-card rounded-2xl px-4 py-3" />

      <form onSubmit={(e) => void onSubmit(e)} className="es-card-strong space-y-4 rounded-2xl p-5">
        {error ? (
          <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="jtitle" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
            Title
          </label>
          <input
            id="jtitle"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
            placeholder="Today, or a few words"
            maxLength={500}
          />
        </div>

        <div>
          <label htmlFor="jbody" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
            Entry
          </label>
          <textarea
            id="jbody"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            className="mt-1 w-full resize-y rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-[14.5px] leading-relaxed text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
            placeholder="Write what you need to put down…"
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
            Track mood (1–10)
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
          <label htmlFor="jtags" className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
            Tags (comma-separated)
          </label>
          <input
            id="jtags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. work, sleep, family"
            className="mt-1 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link href="/journal" className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save entry"}
          </button>
        </div>
      </form>
    </div>
  );
}
