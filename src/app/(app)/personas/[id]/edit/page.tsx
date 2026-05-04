"use client";

/**
 * Edit Persona — same field set as the Studio wizard, but in a single
 * sectioned form. Uses PATCH /v1/personas/:id. File uploads only (no URLs).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, apiJson } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { useAuth } from "@/contexts/auth-context";
import type { CompanionStyle, Persona, VoiceProfile } from "@/types/api";

const inputCls =
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]";
const eyebrow =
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

function Section({
  id,
  title,
  hint,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="es-card-strong scroll-mt-24 rounded-2xl p-5 sm:p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
        {title}
      </p>
      {hint ? <p className="mt-1 max-w-2xl text-xs text-[var(--es-text-muted)]">{hint}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className={eyebrow}>{label}</span>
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

const SECTIONS = [
  { id: "identity", label: "Identity" },
  { id: "voice", label: "Voice" },
  { id: "personality", label: "Personality" },
  { id: "topics", label: "Topics" },
  { id: "boundaries", label: "Boundaries" },
  { id: "samples", label: "Samples" },
  { id: "prompt", label: "Prompt" },
  { id: "voice-storage", label: "Voice provider" },
  { id: "danger", label: "Danger" },
];

export default function EditPersonaPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const personaQuery = useQuery({
    queryKey: ["persona", id, uid],
    queryFn: () => apiJson<Persona>(`/personas/${id}`, { method: "GET" }),
    enabled: !!uid && !!id,
  });

  // ---- Voice provider (storage) — label + uploaded sample + provider tag ----
  const voiceQuery = useQuery({
    queryKey: ["voice-profile", id, uid],
    queryFn: () =>
      apiJson<VoiceProfile | null>(`/personas/${id}/voice-profile`, { method: "GET" }),
    enabled: !!uid && !!id,
  });
  const [vpLabel, setVpLabel] = useState("");
  const [vpSampleUrl, setVpSampleUrl] = useState("");
  const [vpProvider, setVpProvider] = useState("");
  const [vpMsg, setVpMsg] = useState<string | null>(null);

  useEffect(() => {
    const v = voiceQuery.data;
    if (!voiceQuery.isSuccess) return;
    setVpLabel(v?.name ?? personaQuery.data?.name ?? "");
    setVpSampleUrl(v?.sampleUrl ?? "");
    setVpProvider(v?.provider ?? "");
  }, [voiceQuery.data, voiceQuery.isSuccess, personaQuery.data]);

  const saveVp = useMutation({
    mutationFn: () =>
      apiJson<VoiceProfile>(`/personas/${id}/voice-profile`, {
        method: "PUT",
        body: JSON.stringify({
          name: (vpLabel.trim() || personaQuery.data?.name?.trim() || ""),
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

  // Form state — matches every wizard field
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"LOVED_ONE" | "COMPANION">("LOVED_ONE");
  const [relationship, setRelationship] = useState("");
  const [region, setRegion] = useState("");
  const [description, setDescription] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [voicePitch, setVoicePitch] = useState("");
  const [voicePace, setVoicePace] = useState("");
  const [voiceAccent, setVoiceAccent] = useState("");
  const [voiceLanguages, setVoiceLanguages] = useState("");
  const [voiceSampleUrl, setVoiceSampleUrl] = useState("");
  const [vocabularyCadence, setVocabularyCadence] = useState("");
  const [speechPatterns, setSpeechPatterns] = useState("");

  const [companionStyle, setCompanionStyle] = useState<string>("");
  const [humorEmotionalTone, setHumorEmotionalTone] = useState("");

  const [topicsValues, setTopicsValues] = useState("");
  const [avoidBoundaries, setAvoidBoundaries] = useState("");
  const [samplePhrases, setSamplePhrases] = useState("");

  const [initialGreeting, setInitialGreeting] = useState("");
  const [promptTemplate, setPromptTemplate] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [okFlash, setOkFlash] = useState<string | null>(null);
  const [savedOnce, setSavedOnce] = useState(false);

  // Dirty check — compare current form state to the last-loaded server data.
  const isDirty = (() => {
    const p = personaQuery.data;
    if (!p || !savedOnce) return false; // Don't warn before first hydration.
    return (
      name !== p.name ||
      kind !== (p.kind ?? "LOVED_ONE") ||
      relationship !== (p.relationship ?? "") ||
      region !== (p.voiceRegion ?? "") ||
      description !== (p.description ?? "") ||
      voicePitch !== (p.voicePitch ?? "") ||
      voicePace !== (p.voicePace ?? "") ||
      voiceAccent !== (p.voiceAccent ?? "") ||
      voiceLanguages !== (p.voiceLanguages ?? "") ||
      vocabularyCadence !== (p.vocabularyCadence ?? "") ||
      speechPatterns !== (p.speechPatterns ?? "") ||
      humorEmotionalTone !== (p.humorEmotionalTone ?? "") ||
      topicsValues !== (p.topicsValues ?? "") ||
      avoidBoundaries !== (p.avoidBoundaries ?? "") ||
      samplePhrases !== (p.samplePhrases ?? "") ||
      initialGreeting !== (p.initialGreeting ?? "") ||
      promptTemplate !== (p.promptTemplate ?? "")
    );
  })();

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  // Hydrate from server
  useEffect(() => {
    const p = personaQuery.data;
    if (!p) return;
    setName(p.name);
    setKind((p.kind ?? "LOVED_ONE") as typeof kind);
    setRelationship(p.relationship ?? "");
    setRegion(p.voiceRegion ?? "");
    setDescription(p.description ?? "");
    setAvatarUrl(p.avatarUrl ?? "");
    setVoicePitch(p.voicePitch ?? "");
    setVoicePace(p.voicePace ?? "");
    setVoiceAccent(p.voiceAccent ?? "");
    setVoiceLanguages(p.voiceLanguages ?? "");
    setVoiceSampleUrl(p.voiceSampleUrl ?? "");
    setVocabularyCadence(p.vocabularyCadence ?? "");
    setSpeechPatterns(p.speechPatterns ?? "");
    setCompanionStyle((p.companionStyle as string | null) ?? "");
    setHumorEmotionalTone(p.humorEmotionalTone ?? "");
    setTopicsValues(p.topicsValues ?? "");
    setAvoidBoundaries(p.avoidBoundaries ?? "");
    setSamplePhrases(p.samplePhrases ?? "");
    setInitialGreeting(p.initialGreeting ?? "");
    setPromptTemplate(p.promptTemplate ?? "");
    setSavedOnce(true);
  }, [personaQuery.data]);

  const save = useMutation({
    mutationFn: async () => {
      const fullBody: Record<string, unknown> = {
        name: name.trim(),
        kind,
        relationship: relationship.trim() || null,
        voiceRegion: region.trim() || null,
        description: description.trim() || null,
        avatarUrl: avatarUrl || null,
        voicePitch: voicePitch || null,
        voicePace: voicePace || null,
        voiceAccent: voiceAccent.trim() || null,
        voiceLanguages: voiceLanguages.trim() || null,
        voiceSampleUrl: voiceSampleUrl || null,
        vocabularyCadence: vocabularyCadence.trim() || null,
        speechPatterns: speechPatterns.trim() || null,
        companionStyle: companionStyle ? (companionStyle as CompanionStyle) : null,
        humorEmotionalTone: humorEmotionalTone.trim() || null,
        topicsValues: topicsValues.trim() || null,
        avoidBoundaries: avoidBoundaries.trim() || null,
        samplePhrases: samplePhrases.trim() || null,
        initialGreeting: initialGreeting.trim() || undefined,
        promptTemplate: promptTemplate.trim() || undefined,
      };
      const NEW_KEYS = [
        "relationship","voiceRegion","avatarUrl","voicePitch","voicePace",
        "voiceAccent","voiceLanguages","voiceSampleUrl","companionStyle",
      ];
      try {
        return await apiJson<Persona>(`/personas/${id}`, {
          method: "PATCH",
          body: JSON.stringify(fullBody),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/should not exist|forbidNonWhitelisted|HTTP 400/i.test(msg)) {
          // Backend hasn't been rebuilt yet — strip new keys and retry so the user's edit still saves.
          const legacy: Record<string, unknown> = { ...fullBody };
          for (const k of NEW_KEYS) delete legacy[k];
          const out = await apiJson<Persona>(`/personas/${id}`, {
            method: "PATCH",
            body: JSON.stringify(legacy),
          });
          setOkFlash("Saved (some new fields skipped — rebuild API to persist them).");
          return out;
        }
        throw err;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["persona", id, uid] });
      void qc.invalidateQueries({ queryKey: ["personas"] });
      setOkFlash((cur) => cur ?? "Saved.");
      setTimeout(() => setOkFlash(null), 2400);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Save failed."),
  });

  const archive = useMutation({
    mutationFn: (val: boolean) =>
      apiJson<Persona>(`/personas/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived: val }),
      }),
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

  if (personaQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 py-12">
        <div className="es-card h-12 animate-pulse rounded-2xl" />
        <div className="es-card h-32 animate-pulse rounded-2xl" />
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
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
          Edit persona
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="block rounded-lg px-3 py-1.5 text-[var(--es-text-soft)] hover:bg-white/5 hover:text-[var(--es-text)]"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-6 space-y-2 text-xs">
          <Link href={`/personas/${id}`} className="es-btn-ghost block rounded-full px-3 py-1.5 text-center font-medium">
            View profile
          </Link>
          <Link href="/chat" className="es-btn-ghost block rounded-full px-3 py-1.5 text-center font-medium">
            Open chat
          </Link>
        </div>
      </aside>

      <div className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link href="/personas" className="text-xs text-[var(--es-text-muted)] hover:text-rose-300">
              ← Personas
            </Link>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
              EDIT
            </p>
            <h1 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">
              {name || "Persona"}
            </h1>
            {archived ? (
              <p className="mt-1 text-xs text-amber-200/90">This persona is archived.</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isDirty ? (
              <span className="text-[11px] text-amber-200/80">Unsaved changes</span>
            ) : null}
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => save.mutate()}
              className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40"
            >
              {save.isPending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </header>

        {error ? (
          <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}
        {okFlash ? (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-100/90">
            {okFlash}
          </p>
        ) : null}

        {/* IDENTITY */}
        <Section id="identity" title="Identity" hint="Basics — the person and how you knew them.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} maxLength={200} />
            </Field>
            <Field label="Kind">
              <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputCls}>
                <option value="LOVED_ONE">Loved one (real person)</option>
                <option value="COMPANION">Companion (AI persona)</option>
              </select>
            </Field>
            <Field label="Relationship">
              <input value={relationship} onChange={(e) => setRelationship(e.target.value)} className={inputCls} placeholder="Grandmother, mentor, best friend…" />
            </Field>
            <Field label="Region / hometown">
              <input value={region} onChange={(e) => setRegion(e.target.value)} className={inputCls} placeholder="Lucknow, India · Brooklyn, NY" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Short description" hint="A few lines about them — the model uses this for warmth.">
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={`${inputCls} resize-y`} maxLength={4000} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Avatar photo">
                <FileBox value={avatarUrl} onChange={setAvatarUrl} accept="image/*" label="Choose photo from PC" />
              </Field>
            </div>
          </div>
        </Section>

        {/* VOICE */}
        <Section id="voice" title="Voice" hint="How they sounded — pitch, pace, accent, languages, signature words.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Pitch">
              <select value={voicePitch} onChange={(e) => setVoicePitch(e.target.value)} className={inputCls}>
                {PITCHES.map((p) => <option key={p} value={p}>{p || "—"}</option>)}
              </select>
            </Field>
            <Field label="Pace">
              <select value={voicePace} onChange={(e) => setVoicePace(e.target.value)} className={inputCls}>
                {PACES.map((p) => <option key={p} value={p}>{p || "—"}</option>)}
              </select>
            </Field>
            <Field label="Accent">
              <input value={voiceAccent} onChange={(e) => setVoiceAccent(e.target.value)} className={inputCls} placeholder="Punjabi-leaning Hindi · Soft South Indian English" />
            </Field>
            <Field label="Languages they mixed in">
              <input value={voiceLanguages} onChange={(e) => setVoiceLanguages(e.target.value)} className={inputCls} placeholder="Hindi, Punjabi, English" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Vocabulary & cadence" hint="Filler words, nicknames, signature phrases, how they paused.">
                <textarea value={vocabularyCadence} onChange={(e) => setVocabularyCadence(e.target.value)} rows={4} className={`${inputCls} resize-y`} maxLength={16000} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Speech patterns" hint="How they spoke when happy, sad, scolding, laughing.">
                <textarea value={speechPatterns} onChange={(e) => setSpeechPatterns(e.target.value)} rows={3} className={`${inputCls} resize-y`} maxLength={16000} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Voice sample" hint="An audio file from your PC — even 10–30 seconds helps a lot.">
                <FileBox value={voiceSampleUrl} onChange={setVoiceSampleUrl} accept="audio/*" preview="audio" label="Upload voice clip" />
              </Field>
            </div>
          </div>
        </Section>

        {/* PERSONALITY */}
        <Section id="personality" title="Personality" hint="Sense of humor, warmth, directness, the colors of their mood.">
          <Field label="Companion archetype (optional)">
            <select value={companionStyle} onChange={(e) => setCompanionStyle(e.target.value)} className={inputCls}>
              {COMPANION_STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Humor, warmth & emotional range">
            <textarea value={humorEmotionalTone} onChange={(e) => setHumorEmotionalTone(e.target.value)} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
          </Field>
        </Section>

        {/* TOPICS */}
        <Section id="topics" title="Topics & values" hint="People, places, food, music, causes, beliefs.">
          <Field label="Topics & values">
            <textarea value={topicsValues} onChange={(e) => setTopicsValues(e.target.value)} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
          </Field>
        </Section>

        {/* BOUNDARIES */}
        <Section id="boundaries" title="Boundaries" hint="What should the AI never do or say? Topics they'd hate. Words they'd never use.">
          <Field label="Avoid / never say">
            <textarea value={avoidBoundaries} onChange={(e) => setAvoidBoundaries(e.target.value)} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
          </Field>
        </Section>

        {/* SAMPLES */}
        <Section id="samples" title="Sample phrases" hint="One line per row — actual things they'd say. The model leans on these heavily.">
          <Field label="Sample phrases">
            <textarea value={samplePhrases} onChange={(e) => setSamplePhrases(e.target.value)} rows={8} className={`${inputCls} resize-y`} maxLength={16000} />
          </Field>
        </Section>

        {/* PROMPT */}
        <Section id="prompt" title="Greeting & prompt" hint="Edit if you want surgical control over the system prompt. Otherwise the AI assembles one from your other fields.">
          <Field label="Opening greeting" hint="One line. Like 'Arre beta, kya haal hai?'">
            <input value={initialGreeting} onChange={(e) => setInitialGreeting(e.target.value)} className={inputCls} maxLength={1000} />
          </Field>
          <Field label="Prompt template (advanced)">
            <textarea value={promptTemplate} onChange={(e) => setPromptTemplate(e.target.value)} rows={10} className={`${inputCls} resize-y font-mono text-xs`} maxLength={32000} />
          </Field>
        </Section>

        {/* VOICE PROVIDER (storage) */}
        <Section id="voice-storage" title="Voice provider (storage)" hint="Optional metadata for future TTS / voice cloning. Sample audio comes from your PC — no URL pasting.">
          <Field label="Label">
            <input value={vpLabel} onChange={(e) => setVpLabel(e.target.value)} className={inputCls} placeholder={personaQuery.data?.name} maxLength={200} />
          </Field>
          <Field label="Audio sample (file from PC)">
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
              {saveVp.isPending ? "Saving…" : "Save voice provider"}
            </button>
            {voiceQuery.data ? (
              <button
                type="button"
                disabled={removeVp.isPending}
                onClick={() => {
                  if (!window.confirm("Remove stored voice provider?")) return;
                  setVpMsg(null);
                  removeVp.mutate();
                }}
                className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40"
              >
                {removeVp.isPending ? "Removing…" : "Remove"}
              </button>
            ) : null}
          </div>
        </Section>

        {/* DANGER */}
        <Section id="danger" title="Danger zone" hint="Archive to hide from lists; delete to remove (soft-delete in DB; chats remain).">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={archive.isPending}
              onClick={() => archive.mutate(!archived)}
              className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40"
            >
              {archive.isPending ? "…" : archived ? "Restore from archive" : "Archive persona"}
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm("Delete this persona? Existing chats stay, but you can no longer talk as them.")) {
                  remove.mutate();
                }
              }}
              className="rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
            >
              {remove.isPending ? "Deleting…" : "Delete persona"}
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}
