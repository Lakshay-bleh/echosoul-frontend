"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, apiJson } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { useAuth } from "@/contexts/auth-context";
import { useRbac } from "@/contexts/rbac-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";
import type { CompanionStyle, Persona, VoiceProfile } from "@/types/api";

const inputCls =
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]";
const labelCls =
  "block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]";

const PITCHES = ["", "very low", "low", "medium-low", "medium", "medium-high", "high", "very high"];
const PACES = ["", "very slow", "slow", "measured", "balanced", "quick", "fast", "very fast"];
const COMPANION_STYLES: Array<[string, string]> = [
  ["", "—"],
  ["WARM_MOTHER", "Warm — mother"],
  ["PROTECTIVE_FATHER", "Protective — father"],
  ["WISE_MENTOR", "Wise — mentor"],
  ["PLAYFUL_FRIEND", "Playful — friend"],
  ["SOFT_PARTNER", "Soft — partner"],
  ["MOTIVATIONAL_COACH", "Motivational — coach"],
];

const STEPS = [
  { key: "identity", label: "Identity" },
  { key: "voice", label: "Voice" },
  { key: "personality", label: "Personality" },
  { key: "topics", label: "Topics" },
  { key: "boundaries", label: "Boundaries" },
  { key: "greeting", label: "Greeting" },
  { key: "voice-provider", label: "Voice file" },
  { key: "review", label: "Review" },
] as const;

type FormState = {
  name: string;
  kind: "LOVED_ONE" | "COMPANION";
  relationship: string;
  region: string;
  description: string;
  avatarUrl: string;
  voicePitch: string;
  voicePace: string;
  voiceGender: string;
  voiceAccent: string;
  voiceLanguages: string;
  vocabularyCadence: string;
  speechPatterns: string;
  voiceSampleUrl: string;
  companionStyle: string;
  humorEmotionalTone: string;
  topicsValues: string;
  avoidBoundaries: string;
  samplePhrases: string;
  initialGreeting: string;
  promptTemplate: string;
};

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1.5">
      <span className={labelCls}>{label}</span>
      {children}
      {hint ? <span className="block text-[11px] text-[var(--es-text-faint)]">{hint}</span> : null}
    </label>
  );
}

function FileBox({
  value,
  onChange,
  accept = "image/*",
  preview = "image",
  label = "Choose file from PC",
}: {
  value: string;
  onChange: (url: string) => void;
  accept?: string;
  preview?: "image" | "audio" | "video" | "none";
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hint =
    accept.startsWith("audio") ? "audio" : accept.startsWith("video") ? "video" : "image";
  return (
    <div className="space-y-2">
      {value ? (
        preview === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="preview" className="h-28 w-full rounded-xl border border-[var(--es-border)] object-cover" />
        ) : preview === "audio" ? (
          <audio controls src={value} className="w-full" />
        ) : preview === "video" ? (
          <video controls src={value} className="w-full rounded-xl border border-[var(--es-border)]" />
        ) : null
      ) : (
        <div className="grid h-24 w-full place-items-center rounded-xl border border-dashed border-[var(--es-border)] bg-[var(--es-bg-2)] text-xs text-[var(--es-text-muted)]">
          No {hint} selected
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="es-btn-ghost flex w-auto cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium">
          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setError(null);
              setBusy(true);
              try {
                const m = await uploadFile(f, hint as "image" | "audio" | "video");
                onChange(m.url);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed");
              } finally {
                setBusy(false);
              }
            }}
          />
          {busy ? "Uploading…" : value ? `Replace ${hint}` : label}
        </label>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium">
            Clear
          </button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

function StepHeader({ index, total, title, blurb }: { index: number; total: number; title: string; blurb: string }) {
  return (
    <header className="space-y-1">
      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
        Step {index} of {total}
      </p>
      <h2 className="es-text-gradient text-xl font-semibold tracking-tight">{title}</h2>
      <p className="max-w-2xl text-sm text-[var(--es-text-soft)]">{blurb}</p>
    </header>
  );
}

function ProgressBar({ index, onJump }: { index: number; onJump: (i: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {STEPS.map((s, i) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onJump(i)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition ${
            i === index
              ? "es-btn-brand text-white"
              : i < index
                ? "border border-[var(--es-border-accent)] bg-[var(--es-brand-soft)] text-[var(--es-text-soft)]"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)]"
          }`}
        >
          <span className="tabular-nums">{i + 1}</span>
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">{label}</span>
      <span className="truncate text-[var(--es-text-soft)]">{value || "—"}</span>
    </div>
  );
}

export default function EditPersonaPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { isPaid } = useRbac();
  const { open: openUpgrade } = useUpgradeModal();
  const uid = user?.uid ?? null;

  const [step, setStep] = useState(0);
  const total = STEPS.length;

  const personaQuery = useQuery({
    queryKey: ["persona", id, uid],
    queryFn: () => apiJson<Persona>(`/personas/${id}`, { method: "GET" }),
    enabled: !!uid && !!id,
  });

  // Voice provider state
  const voiceQuery = useQuery({
    queryKey: ["voice-profile", id, uid],
    queryFn: () => apiJson<VoiceProfile | null>(`/personas/${id}/voice-profile`, { method: "GET" }),
    enabled: !!uid && !!id,
  });
  const [vpLabel, setVpLabel] = useState("");
  const [vpSampleUrl, setVpSampleUrl] = useState("");
  const [vpProvider, setVpProvider] = useState("");
  const [vpMsg, setVpMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!voiceQuery.isSuccess) return;
    const v = voiceQuery.data;
    setVpLabel(v?.name ?? personaQuery.data?.name ?? "");
    setVpSampleUrl(v?.sampleUrl ?? "");
    setVpProvider(v?.provider ?? "");
  }, [voiceQuery.data, voiceQuery.isSuccess, personaQuery.data]);

  // Form state
  const [form, setForm] = useState<FormState>({
    name: "", kind: "LOVED_ONE", relationship: "", region: "", description: "", avatarUrl: "",
    voicePitch: "", voicePace: "", voiceGender: "", voiceAccent: "", voiceLanguages: "", vocabularyCadence: "",
    speechPatterns: "", voiceSampleUrl: "", companionStyle: "", humorEmotionalTone: "",
    topicsValues: "", avoidBoundaries: "", samplePhrases: "", initialGreeting: "", promptTemplate: "",
  });
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okFlash, setOkFlash] = useState<string | null>(null);

  function patch(p: Partial<FormState>) {
    setForm((prev) => ({ ...prev, ...p }));
  }

  // Hydrate from server
  useEffect(() => {
    const p = personaQuery.data;
    if (!p) return;
    setForm({
      name: p.name,
      kind: (p.kind ?? "LOVED_ONE") as FormState["kind"],
      relationship: p.relationship ?? "",
      region: p.voiceRegion ?? "",
      description: p.description ?? "",
      avatarUrl: p.avatarUrl ?? "",
      voicePitch: p.voicePitch ?? "",
      voicePace: p.voicePace ?? "",
      voiceGender: (p as unknown as Record<string, unknown>).voiceGender as string ?? "",
      voiceAccent: p.voiceAccent ?? "",
      voiceLanguages: p.voiceLanguages ?? "",
      vocabularyCadence: p.vocabularyCadence ?? "",
      speechPatterns: p.speechPatterns ?? "",
      voiceSampleUrl: p.voiceSampleUrl ?? "",
      companionStyle: (p.companionStyle as string | null) ?? "",
      humorEmotionalTone: p.humorEmotionalTone ?? "",
      topicsValues: p.topicsValues ?? "",
      avoidBoundaries: p.avoidBoundaries ?? "",
      samplePhrases: p.samplePhrases ?? "",
      initialGreeting: p.initialGreeting ?? "",
      promptTemplate: p.promptTemplate ?? "",
    });
    setHydrated(true);
  }, [personaQuery.data]);

  const save = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        kind: form.kind,
        relationship: form.relationship.trim() || null,
        voiceRegion: form.region.trim() || null,
        description: form.description.trim() || null,
        avatarUrl: form.avatarUrl || null,
        voicePitch: form.voicePitch || null,
        voicePace: form.voicePace || null,
        voiceGender: form.voiceGender || null,
        voiceAccent: form.voiceAccent.trim() || null,
        voiceLanguages: form.voiceLanguages.trim() || null,
        voiceSampleUrl: form.voiceSampleUrl || null,
        vocabularyCadence: form.vocabularyCadence.trim() || null,
        speechPatterns: form.speechPatterns.trim() || null,
        companionStyle: form.companionStyle ? (form.companionStyle as CompanionStyle) : null,
        humorEmotionalTone: form.humorEmotionalTone.trim() || null,
        topicsValues: form.topicsValues.trim() || null,
        avoidBoundaries: form.avoidBoundaries.trim() || null,
        samplePhrases: form.samplePhrases.trim() || null,
        initialGreeting: form.initialGreeting.trim() || undefined,
        promptTemplate: form.promptTemplate.trim() || undefined,
      };
      return apiJson<Persona>(`/personas/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["persona", id, uid] });
      void qc.invalidateQueries({ queryKey: ["personas"] });
      void qc.invalidateQueries({ queryKey: ["conversation"] });
      void qc.invalidateQueries({ queryKey: ["conversations"] });
      setOkFlash("Saved.");
      setTimeout(() => setOkFlash(null), 2400);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Save failed."),
  });

  const saveVp = useMutation({
    mutationFn: () =>
      apiJson<VoiceProfile>(`/personas/${id}/voice-profile`, {
        method: "PUT",
        body: JSON.stringify({
          name: vpLabel.trim() || personaQuery.data?.name?.trim() || "",
          sampleUrl: vpSampleUrl.trim() || null,
          provider: vpProvider.trim() || null,
        }),
      }),
    onSuccess: async () => {
      setVpMsg("Saved.");
      await qc.invalidateQueries({ queryKey: ["voice-profile", id, uid] });
    },
    onError: (e) => setVpMsg(e instanceof Error ? e.message : "Save failed."),
  });

  const removeVp = useMutation({
    mutationFn: async () => {
      const res = await apiFetch(`/personas/${id}/voice-profile`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.text()).slice(0, 200) || res.statusText);
    },
    onSuccess: async () => {
      setVpSampleUrl("");
      setVpProvider("");
      setVpMsg("Voice profile removed.");
      await qc.invalidateQueries({ queryKey: ["voice-profile", id, uid] });
    },
    onError: (e) => setVpMsg(e instanceof Error ? e.message : "Remove failed."),
  });

  const archive = useMutation({
    mutationFn: (val: boolean) =>
      apiJson<Persona>(`/personas/${id}`, { method: "PATCH", body: JSON.stringify({ isArchived: val }) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["persona", id, uid] });
      void qc.invalidateQueries({ queryKey: ["personas"] });
    },
  });

  const remove = useMutation({
    mutationFn: () => apiJson<{ ok: true }>(`/personas/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["personas"] });
      router.push("/personas");
    },
  });

  if (personaQuery.isLoading || !hydrated) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 py-12">
        <div className="es-card h-12 animate-pulse rounded-2xl" />
        <div className="es-card h-10 animate-pulse rounded-2xl" />
        <div className="es-card h-64 animate-pulse rounded-2xl" />
      </div>
    );
  }
  if (personaQuery.isError) {
    return (
      <div className="es-card mx-auto max-w-2xl rounded-2xl p-6 text-sm text-rose-300">
        Could not load this persona.
      </div>
    );
  }

  const archived = personaQuery.data?.isArchived ?? false;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-12">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/personas" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
            ← Personas
          </Link>
          <p className="mt-3 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
            EDITING PERSONA
          </p>
          <h1 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">
            {form.name || "Persona"}
          </h1>
          {archived ? <p className="mt-1 text-xs text-amber-200/90">This persona is archived.</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => { setError(null); save.mutate(); }}
            className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40"
          >
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </header>

      {error ? (
        <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">{error}</p>
      ) : null}
      {okFlash ? (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-100/90">{okFlash}</p>
      ) : null}

      <ProgressBar index={step} onJump={setStep} />

      <div className="es-card-strong space-y-5 rounded-2xl p-5 sm:p-6">
        {/* Step 1 — Identity */}
        {step === 0 ? (
          <>
            <StepHeader index={1} total={total} title="Identity" blurb="The basics — their name, your relationship, and a photo if you have one." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Their name (or how you call them)">
                <input value={form.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} maxLength={200} placeholder="Dadi, Maa, Ravi-uncle…" />
              </Field>
              <Field label="Kind">
                <select value={form.kind} onChange={(e) => patch({ kind: e.target.value as FormState["kind"] })} className={inputCls}>
                  <option value="LOVED_ONE">Loved one (real person)</option>
                  <option value="COMPANION">Companion (AI persona)</option>
                </select>
              </Field>
              <Field label="Relationship to you">
                <input value={form.relationship} onChange={(e) => patch({ relationship: e.target.value })} className={inputCls} placeholder="Grandmother, best friend, mentor…" />
              </Field>
              <Field label="Region / hometown">
                <input value={form.region} onChange={(e) => patch({ region: e.target.value })} className={inputCls} placeholder="Lucknow, India · Brooklyn, NY" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="A few lines about them" hint="Tell the AI how you'd describe this person to a friend.">
                  <textarea value={form.description} onChange={(e) => patch({ description: e.target.value })} rows={4} className={`${inputCls} resize-y`} maxLength={4000} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Avatar photo">
                  <FileBox value={form.avatarUrl} onChange={(url) => patch({ avatarUrl: url })} accept="image/*" label="Choose photo from PC" />
                </Field>
              </div>
            </div>
          </>
        ) : null}

        {/* Step 2 — Voice */}
        {step === 1 ? (
          <>
            <StepHeader index={2} total={total} title="How did they sound?" blurb="Pitch, pace, accent, languages. Add a 10–30 second voice clip if you have one." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Pitch">
                <select value={form.voicePitch} onChange={(e) => patch({ voicePitch: e.target.value })} className={inputCls}>
                  {PITCHES.map((p) => <option key={p} value={p}>{p || "—"}</option>)}
                </select>
              </Field>
              <Field label="Pace">
                <select value={form.voicePace} onChange={(e) => patch({ voicePace: e.target.value })} className={inputCls}>
                  {PACES.map((p) => <option key={p} value={p}>{p || "—"}</option>)}
                </select>
              </Field>
              <Field label="Voice gender" hint="Helps EchoSoul pick the right browser voice for this persona.">
                <select value={form.voiceGender} onChange={(e) => patch({ voiceGender: e.target.value })} className={inputCls}>
                  <option value="">— Let AI infer from name</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="neutral">Gender-neutral</option>
                </select>
              </Field>
              <Field label="Accent">
                <input value={form.voiceAccent} onChange={(e) => patch({ voiceAccent: e.target.value })} className={inputCls} placeholder="Punjabi-leaning Hindi · Soft South Indian English" />
              </Field>
              <Field label="Languages they mixed in">
                <input value={form.voiceLanguages} onChange={(e) => patch({ voiceLanguages: e.target.value })} className={inputCls} placeholder="Hindi, Punjabi, English" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Vocabulary & cadence" hint="Filler words, nicknames, signature phrases, how they paused.">
                  <textarea value={form.vocabularyCadence} onChange={(e) => patch({ vocabularyCadence: e.target.value })} rows={4} className={`${inputCls} resize-y`} maxLength={16000} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Speech patterns" hint="How they spoke when happy, sad, scolding, laughing.">
                  <textarea value={form.speechPatterns} onChange={(e) => patch({ speechPatterns: e.target.value })} rows={3} className={`${inputCls} resize-y`} maxLength={16000} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Voice sample" hint="An audio file from your PC — even 10–30 seconds helps a lot.">
                  <FileBox value={form.voiceSampleUrl} onChange={(url) => patch({ voiceSampleUrl: url })} accept="audio/*" preview="audio" label="Upload voice clip" />
                </Field>
              </div>
            </div>
          </>
        ) : null}

        {/* Step 3 — Personality */}
        {step === 2 ? (
          <>
            <StepHeader index={3} total={total} title="Their personality" blurb="Sense of humor, warmth, directness, the colors of their mood." />
            <div className="grid grid-cols-1 gap-4">
              <Field label="Companion archetype (optional)">
                <select value={form.companionStyle} onChange={(e) => patch({ companionStyle: e.target.value })} className={inputCls}>
                  {COMPANION_STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Field label="Humor, warmth & emotional range" hint="Were they sarcastic, gentle, blunt, dramatic, restrained? When did they laugh?">
                <textarea value={form.humorEmotionalTone} onChange={(e) => patch({ humorEmotionalTone: e.target.value })} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
              </Field>
            </div>
          </>
        ) : null}

        {/* Step 4 — Topics */}
        {step === 3 ? (
          <>
            <StepHeader index={4} total={total} title="What did they care about?" blurb="People, places, food, music, causes — the substance of their conversations." />
            <Field label="Topics & values" hint="Comma-separated is fine. Names of people, hobbies, places, beliefs.">
              <textarea value={form.topicsValues} onChange={(e) => patch({ topicsValues: e.target.value })} rows={7} className={`${inputCls} resize-y`} maxLength={16000} />
            </Field>
          </>
        ) : null}

        {/* Step 5 — Boundaries */}
        {step === 4 ? (
          <>
            <StepHeader index={5} total={total} title="Boundaries" blurb="What should the AI never do or say? Topics they'd hate. Words they'd never use." />
            <Field label="Avoid / never say">
              <textarea value={form.avoidBoundaries} onChange={(e) => patch({ avoidBoundaries: e.target.value })} rows={7} className={`${inputCls} resize-y`} maxLength={16000} />
            </Field>
          </>
        ) : null}

        {/* Step 6 — Greeting */}
        {step === 5 ? (
          <>
            <StepHeader index={6} total={total} title="The first thing they say" blurb="A single greeting line, sample phrases, and an optional prompt template." />
            <Field label="Opening greeting" hint="One line. Like 'Arre beta, kya haal hai?'">
              <input value={form.initialGreeting} onChange={(e) => patch({ initialGreeting: e.target.value })} className={inputCls} maxLength={1000} />
            </Field>
            <Field label="Sample phrases" hint="One line per row — actual things they'd say. The AI leans on these heavily.">
              <textarea value={form.samplePhrases} onChange={(e) => patch({ samplePhrases: e.target.value })} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
            </Field>
            <Field label="Custom prompt template (advanced)" hint="Leave blank — the AI assembles one from your other answers.">
              <textarea value={form.promptTemplate} onChange={(e) => patch({ promptTemplate: e.target.value })} rows={6} className={`${inputCls} resize-y font-mono text-xs`} maxLength={32000} />
            </Field>
          </>
        ) : null}

        {/* Step 7 — Voice provider */}
        {step === 6 ? (
          <>
            <StepHeader index={7} total={total} title="Voice file storage" blurb="Optional metadata for future voice cloning or TTS. Upload a sample from your PC." />
            {!isPaid ? (
              <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
                <span className="text-lg">🔒</span>
                <div>
                  <p className="font-medium text-amber-200">Paid plan required</p>
                  <p className="text-xs text-amber-200/70">
                    Voice profiles require a Basic or Premium plan.{" "}
                    <button type="button" onClick={() => openUpgrade()} className="underline hover:text-amber-100">Upgrade →</button>
                  </p>
                </div>
              </div>
            ) : (
              <>
                <Field label="Label">
                  <input value={vpLabel} onChange={(e) => setVpLabel(e.target.value)} className={inputCls} placeholder={personaQuery.data?.name} maxLength={200} />
                </Field>
                <Field label="Audio sample (from PC)">
                  <FileBox value={vpSampleUrl} onChange={setVpSampleUrl} accept="audio/*" preview="audio" label="Upload audio sample" />
                </Field>
                <Field label="Provider tag" hint="e.g. custom, elevenlabs — wired up later when TTS goes live.">
                  <input value={vpProvider} onChange={(e) => setVpProvider(e.target.value)} className={inputCls} placeholder="custom" maxLength={120} />
                </Field>
                {vpMsg ? <p className="text-xs text-amber-200/90">{vpMsg}</p> : null}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saveVp.isPending}
                    onClick={() => { setVpMsg(null); saveVp.mutate(); }}
                    className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    {saveVp.isPending ? "Saving…" : "Save voice file"}
                  </button>
                  {voiceQuery.data ? (
                    <button
                      type="button"
                      disabled={removeVp.isPending}
                      onClick={() => {
                        if (!window.confirm("Remove stored voice file?")) return;
                        setVpMsg(null);
                        removeVp.mutate();
                      }}
                      className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40"
                    >
                      {removeVp.isPending ? "Removing…" : "Remove"}
                    </button>
                  ) : null}
                </div>
              </>
            )}
          </>
        ) : null}

        {/* Step 8 — Review */}
        {step === 7 ? (
          <>
            <StepHeader index={8} total={total} title="Looks good?" blurb="Quick check. Hit 'Save changes' when you're happy." />
            <div className="space-y-3 text-sm">
              <ReviewRow label="Name" value={form.name} />
              <ReviewRow label="Kind" value={form.kind === "LOVED_ONE" ? "Loved one" : "Companion"} />
              <ReviewRow label="Relationship" value={form.relationship} />
              <ReviewRow label="Region" value={form.region} />
              <ReviewRow label="Voice" value={[form.voiceGender, form.voicePitch, form.voicePace, form.voiceAccent].filter(Boolean).join(" · ")} />
              <ReviewRow label="Languages" value={form.voiceLanguages} />
              <ReviewRow label="Avatar" value={form.avatarUrl ? "uploaded" : "—"} />
              <ReviewRow label="Voice sample" value={form.voiceSampleUrl ? "uploaded" : "—"} />
              <ReviewRow label="Greeting" value={form.initialGreeting} />
            </div>

            {/* Danger zone inside review */}
            <div className="mt-6 rounded-xl border border-rose-500/20 bg-rose-950/20 p-4 space-y-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rose-300/70">Danger zone</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={archive.isPending}
                  onClick={() => archive.mutate(!archived)}
                  className="es-btn-ghost rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-40"
                >
                  {archive.isPending ? "…" : archived ? "Restore from archive" : "Archive persona"}
                </button>
                <button
                  type="button"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm("Delete this persona? Existing chats stay but you can no longer talk as them.")) {
                      remove.mutate();
                    }
                  }}
                  className="rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
                >
                  {remove.isPending ? "Deleting…" : "Delete persona"}
                </button>
              </div>
            </div>
          </>
        ) : null}

        {/* Footer nav */}
        <div className="flex items-center justify-between border-t border-[var(--es-border)] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((i) => Math.max(0, i - 1))}
            className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium disabled:opacity-30"
          >
            Back
          </button>
          {step < total - 1 ? (
            <button
              type="button"
              onClick={() => setStep((i) => Math.min(total - 1, i + 1))}
              className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={!form.name.trim() || save.isPending}
              onClick={() => { setError(null); save.mutate(); }}
              className="es-btn-brand rounded-full px-6 py-2 text-xs font-semibold disabled:opacity-40"
            >
              {save.isPending ? "Saving…" : "Save changes"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
