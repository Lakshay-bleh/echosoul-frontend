"use client";

/**
 * Persona Training page — the centerpiece of the new training UX.
 *
 * Tabs:
 *   1. Memories       — add / edit / delete structured persona memory entries.
 *                       Each entry has a kind (LONG_TERM_FACT, EVENT, PREFERENCE, …),
 *                       subject, content, importance slider, pin toggle.
 *   2. Behavior       — trait-weight sliders (warmth, humor, directness, depth, …)
 *                       + emotional profile preview.
 *   3. Preview        — single-turn chat preview that calls /training/preview and
 *                       shows the assistant's reply for the current persona settings.
 *
 * The page is driven entirely by React Query. All writes invalidate the right keys
 * so the UI stays consistent.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { apiJson, friendlyApiError } from "@/lib/api";
import { ContradictionAlert } from "@/components/contradiction-alert";
import type {
  Persona,
  PersonaEmotionalProfile,
  PersonaMemoryEntry,
  PersonaMemoryKind,
  PersonaPreviewResponse,
  PersonaTraitWeights,
} from "@/types/api";

const MEMORY_KINDS: PersonaMemoryKind[] = [
  "LONG_TERM_FACT",
  "SHORT_TERM_NOTE",
  "EVENT",
  "PREFERENCE",
  "HABIT",
  "RELATIONSHIP",
  "EMOTION",
  "GOAL",
  "BOUNDARY",
];

const KIND_LABEL: Record<PersonaMemoryKind, string> = {
  LONG_TERM_FACT: "Long-term fact",
  SHORT_TERM_NOTE: "Short-term note",
  EVENT: "Event",
  PREFERENCE: "Preference",
  HABIT: "Habit",
  RELATIONSHIP: "Relationship",
  EMOTION: "Emotion",
  GOAL: "Goal",
  BOUNDARY: "Boundary",
};

const DEFAULT_TRAITS: PersonaTraitWeights = {
  warmth: 70,
  humor: 50,
  directness: 50,
  depth: 60,
  playfulness: 50,
  formality: 30,
  emotionalExpressiveness: 60,
  memoryRecallIntensity: 70,
};

const DEFAULT_EMOTIONAL: PersonaEmotionalProfile = {
  baselineMood: "warm-steady",
  empathyDepth: 70,
  reassuranceStyle: "present and attentive",
  conflictStyle: "honest and gentle",
  positivityBias: 10,
  soothingStrength: 65,
};

type Tab = "memories" | "behavior" | "preview";

export default function PersonaTrainingPage() {
  const params = useParams<{ id: string }>();
  const personaId = params?.id;
  const [tab, setTab] = useState<Tab>("memories");

  const personaQuery = useQuery({
    queryKey: ["persona", personaId],
    queryFn: () =>
      apiJson<Persona>(`/personas/${personaId}`, { method: "GET" }),
    enabled: !!personaId,
  });

  if (!personaId) {
    return (
      <p className="text-sm text-rose-200">Invalid persona id.</p>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <header className="border-b border-[var(--es-border)] pb-4">
        <Link
          href={`/personas/${personaId}`}
          className="text-xs text-[var(--es-text-soft)] hover:text-[var(--es-text)]"
        >
          ← Back to persona
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--es-text)] sm:text-3xl">
          Train {personaQuery.data?.name ?? "this persona"}
        </h1>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Add what they should remember about you, tune their behavior, and preview the
          result before you start a real conversation.
        </p>
      </header>

      <nav className="flex gap-2">
        {(
          [
            { key: "memories", label: "Memories" },
            { key: "behavior", label: "Behavior" },
            { key: "preview", label: "Preview" },
          ] as { key: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              tab === t.key
                ? "bg-[var(--es-accent)] text-white"
                : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "memories" ? <MemoriesTab personaId={personaId} /> : null}
      {tab === "behavior" ? (
        <BehaviorTab persona={personaQuery.data ?? null} personaId={personaId} />
      ) : null}
      {tab === "preview" ? <PreviewTab personaId={personaId} /> : null}
    </div>
  );
}

/* ───────────────────────── Memories tab ───────────────────────── */

function MemoriesTab({ personaId }: { personaId: string }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | PersonaMemoryKind>("all");
  const [draft, setDraft] = useState({
    kind: "LONG_TERM_FACT" as PersonaMemoryKind,
    subject: "",
    content: "",
    importance: 60,
    isPinned: false,
  });

  const memoriesQuery = useQuery({
    queryKey: ["persona-memories", personaId],
    queryFn: () =>
      apiJson<PersonaMemoryEntry[]>(
        `/personas/${personaId}/training/memories`,
        { method: "GET" },
      ),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiJson<PersonaMemoryEntry>(`/personas/${personaId}/training/memories`, {
        method: "POST",
        body: JSON.stringify(draft),
      }),
    onSuccess: () => {
      setDraft({
        kind: draft.kind,
        subject: "",
        content: "",
        importance: 60,
        isPinned: false,
      });
      void qc.invalidateQueries({ queryKey: ["persona-memories", personaId] });
    },
    onError: (err) => setError(friendlyApiError(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      apiJson<void>(`/personas/${personaId}/training/memories/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["persona-memories", personaId] });
    },
  });

  const togglePinMut = useMutation({
    mutationFn: (m: PersonaMemoryEntry) =>
      apiJson<PersonaMemoryEntry>(
        `/personas/${personaId}/training/memories/${m.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isPinned: !m.isPinned }),
        },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["persona-memories", personaId] });
    },
  });

  const filtered = useMemo(() => {
    const list = memoriesQuery.data ?? [];
    if (filter === "all") return list;
    return list.filter((m) => m.kind === filter);
  }, [memoriesQuery.data, filter]);

  return (
    <section className="space-y-6">
      {/* Add form */}
      <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5">
        <h2 className="text-sm font-semibold text-[var(--es-text)]">Add a memory</h2>
        <p className="mt-1 text-xs text-[var(--es-text-soft)]">
          Anything they should know, remember, or carry — a habit, a relationship, a
          recent event, a hard line, a small preference.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-xs text-[var(--es-text-soft)]">
            Kind
            <select
              value={draft.kind}
              onChange={(e) =>
                setDraft({ ...draft, kind: e.target.value as PersonaMemoryKind })
              }
              className="mt-1 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)]"
            >
              {MEMORY_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-[var(--es-text-soft)] sm:col-span-2">
            Subject (optional)
            <input
              value={draft.subject}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
              placeholder={`e.g. "trip to Lisbon", "user's sister Riya"`}
              className="mt-1 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none"
            />
          </label>
        </div>
        <label className="mt-3 block text-xs text-[var(--es-text-soft)]">
          Content
          <textarea
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            rows={3}
            placeholder={`e.g. "User's mom passed in 2022. Anniversary is October 3rd."`}
            className="mt-1 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none"
          />
        </label>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-xs text-[var(--es-text-soft)] sm:col-span-2">
            Importance: {draft.importance}
            <input
              type="range"
              min={0}
              max={100}
              value={draft.importance}
              onChange={(e) =>
                setDraft({ ...draft, importance: Number(e.target.value) })
              }
              className="mt-2 w-full accent-violet-500"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--es-text-soft)]">
            <input
              type="checkbox"
              checked={draft.isPinned}
              onChange={(e) =>
                setDraft({ ...draft, isPinned: e.target.checked })
              }
              className="accent-violet-500"
            />
            Pin (always in prompt)
          </label>
        </div>
        {error ? (
          <p className="mt-2 text-xs text-rose-300">{error}</p>
        ) : null}
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={createMut.isPending || draft.content.trim().length === 0}
            onClick={() => createMut.mutate()}
            className="rounded-full bg-[var(--es-accent)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {createMut.isPending ? "Adding…" : "Add memory"}
          </button>
        </div>
      </div>

      <ContradictionAlert personaId={personaId} />

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full px-3 py-1.5 text-xs ${
            filter === "all"
              ? "bg-violet-600/30 text-violet-100"
              : "border border-[var(--es-border)] text-[var(--es-text-muted)]"
          }`}
        >
          All ({memoriesQuery.data?.length ?? 0})
        </button>
        {MEMORY_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`rounded-full px-3 py-1.5 text-xs ${
              filter === k
                ? "bg-violet-600/30 text-violet-100"
                : "border border-[var(--es-border)] text-[var(--es-text-muted)]"
            }`}
          >
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>

      {/* List */}
      {memoriesQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-[var(--es-border)] bg-white/[0.03]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-[var(--es-border)] bg-white/[0.03] px-4 py-6 text-center text-sm text-[var(--es-text-soft)]">
          No memories yet. Add a few — even small ones make a big difference.
        </p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((m) => (
            <li
              key={m.id}
              className="rounded-xl border border-[var(--es-border)] bg-white/[0.03] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-wider text-[var(--es-text-soft)]">
                    {KIND_LABEL[m.kind]}
                    {m.subject ? <span> · {m.subject}</span> : null}
                    {m.isPinned ? <span> · 📌</span> : null}
                  </p>
                  <p className="mt-1 text-sm text-[var(--es-text)]">{m.content}</p>
                  <p className="mt-2 text-[10px] text-[var(--es-text-soft)]">
                    Importance {m.importance}
                    {m.useCount > 0 ? ` · used ${m.useCount}×` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => togglePinMut.mutate(m)}
                    className="rounded-full border border-[var(--es-border)] px-2 py-1 text-[10px] text-[var(--es-text-muted)] hover:border-violet-500/40"
                  >
                    {m.isPinned ? "Unpin" : "Pin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMut.mutate(m.id)}
                    className="rounded-full border border-rose-500/30 px-2 py-1 text-[10px] text-rose-200 hover:bg-rose-950/30"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────────────────────── Behavior tab ───────────────────────── */

function BehaviorTab({
  personaId,
  persona,
}: {
  personaId: string;
  persona: Persona | null;
}) {
  const qc = useQueryClient();
  const [traits, setTraits] = useState<PersonaTraitWeights>({
    ...DEFAULT_TRAITS,
    ...(persona?.traitWeights ?? {}),
  });
  const [emotional, setEmotional] = useState<PersonaEmotionalProfile>({
    ...DEFAULT_EMOTIONAL,
    ...(persona?.emotionalProfile ?? {}),
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveMut = useMutation({
    mutationFn: () =>
      apiJson<Persona>(`/personas/${personaId}/training/behavior`, {
        method: "PUT",
        body: JSON.stringify({
          traitWeights: traits,
          emotionalProfile: emotional,
        }),
      }),
    onSuccess: () => {
      setSaved(true);
      setError(null);
      setTimeout(() => setSaved(false), 2000);
      void qc.invalidateQueries({ queryKey: ["persona", personaId] });
    },
    onError: (err) => setError(friendlyApiError(err)),
  });

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5">
        <h2 className="text-sm font-semibold text-[var(--es-text)]">Trait weights</h2>
        <p className="mt-1 text-xs text-[var(--es-text-soft)]">
          Each slider is 0..100. These shape the persona&apos;s tone, length, and recall behavior.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(Object.keys(traits) as (keyof PersonaTraitWeights)[]).map((k) => (
            <label key={k} className="block text-xs text-[var(--es-text-soft)]">
              <span className="flex items-center justify-between">
                <span className="capitalize">
                  {k.replace(/([A-Z])/g, " $1").trim()}
                </span>
                <span className="text-[var(--es-text)]">{traits[k]}</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={traits[k]}
                onChange={(e) =>
                  setTraits({ ...traits, [k]: Number(e.target.value) })
                }
                className="mt-2 w-full accent-violet-500"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5">
        <h2 className="text-sm font-semibold text-[var(--es-text)]">Emotional profile</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs text-[var(--es-text-soft)]">
            Baseline mood
            <input
              value={emotional.baselineMood}
              onChange={(e) =>
                setEmotional({ ...emotional, baselineMood: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)]"
            />
          </label>
          <label className="block text-xs text-[var(--es-text-soft)]">
            Empathy depth: {emotional.empathyDepth}
            <input
              type="range"
              min={0}
              max={100}
              value={emotional.empathyDepth}
              onChange={(e) =>
                setEmotional({
                  ...emotional,
                  empathyDepth: Number(e.target.value),
                })
              }
              className="mt-2 w-full accent-violet-500"
            />
          </label>
          <label className="block text-xs text-[var(--es-text-soft)]">
            Reassurance style
            <input
              value={emotional.reassuranceStyle}
              onChange={(e) =>
                setEmotional({ ...emotional, reassuranceStyle: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)]"
            />
          </label>
          <label className="block text-xs text-[var(--es-text-soft)]">
            Conflict style
            <input
              value={emotional.conflictStyle}
              onChange={(e) =>
                setEmotional({ ...emotional, conflictStyle: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)]"
            />
          </label>
          <label className="block text-xs text-[var(--es-text-soft)]">
            Positivity bias: {emotional.positivityBias}
            <input
              type="range"
              min={-50}
              max={50}
              value={emotional.positivityBias}
              onChange={(e) =>
                setEmotional({
                  ...emotional,
                  positivityBias: Number(e.target.value),
                })
              }
              className="mt-2 w-full accent-violet-500"
            />
          </label>
          <label className="block text-xs text-[var(--es-text-soft)]">
            Soothing strength: {emotional.soothingStrength}
            <input
              type="range"
              min={0}
              max={100}
              value={emotional.soothingStrength}
              onChange={(e) =>
                setEmotional({
                  ...emotional,
                  soothingStrength: Number(e.target.value),
                })
              }
              className="mt-2 w-full accent-violet-500"
            />
          </label>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-3">
        {saved ? (
          <span className="text-xs text-emerald-200">Saved.</span>
        ) : null}
        <button
          type="button"
          disabled={saveMut.isPending}
          onClick={() => saveMut.mutate()}
          className="rounded-full bg-[var(--es-accent)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saveMut.isPending ? "Saving…" : "Save behavior"}
        </button>
      </div>
    </section>
  );
}

/* ───────────────────────── Preview tab ───────────────────────── */

function PreviewTab({ personaId }: { personaId: string }) {
  const [userMessage, setUserMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  const previewMut = useMutation({
    mutationFn: () =>
      apiJson<PersonaPreviewResponse>(
        `/personas/${personaId}/training/preview`,
        {
          method: "POST",
          body: JSON.stringify({ userMessage }),
        },
      ),
    onError: (err) => setError(friendlyApiError(err)),
  });

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5">
        <h2 className="text-sm font-semibold text-[var(--es-text)]">
          Preview a single turn
        </h2>
        <p className="mt-1 text-xs text-[var(--es-text-soft)]">
          Type a line and see how this persona would respond — using all your current
          memories, weights, and emotional profile. Nothing is saved to a conversation.
        </p>
        <textarea
          value={userMessage}
          onChange={(e) => setUserMessage(e.target.value)}
          rows={3}
          placeholder='Try: "Hi — I had a long day, can we just talk for a bit?"'
          className="mt-3 w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)]"
        />
        <div className="mt-3 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={previewMut.isPending || userMessage.trim().length === 0}
            onClick={() => {
              setError(null);
              previewMut.mutate();
            }}
            className="rounded-full bg-[var(--es-accent)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {previewMut.isPending ? "Generating…" : "Preview reply"}
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {previewMut.data ? (
        <div className="space-y-3">
          <div className="rounded-2xl border border-violet-500/30 bg-violet-950/20 p-4">
            <p className="text-xs uppercase tracking-wider text-violet-200">
              Persona reply
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--es-text)]">
              {previewMut.data.reply}
            </p>
            <p className="mt-3 text-[10px] text-[var(--es-text-soft)]">
              temperature {previewMut.data.sampling.temperature.toFixed(2)} · max_tokens{" "}
              {previewMut.data.sampling.max_tokens}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPrompt((s) => !s)}
            className="text-xs text-violet-300 underline"
          >
            {showPrompt ? "Hide" : "Show"} assembled system prompt
          </button>
          {showPrompt ? (
            <pre className="max-h-[400px] overflow-auto rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] p-3 text-[10px] leading-relaxed text-[var(--es-text-muted)]">
              {previewMut.data.systemPromptPreview}
            </pre>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
