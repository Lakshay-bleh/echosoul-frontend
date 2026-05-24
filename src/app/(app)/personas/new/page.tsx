"use client";

/**
 * Persona Studio — multi-step wizard for recreating a loved one or companion.
 *
 * Step 1  Identity         name, kind, relationship, region, languages, avatar (file upload)
 * Step 2  Voice & speech   pitch, pace, accent, fillers, signature phrases, voice sample (audio)
 * Step 3  Personality      humor, warmth, directness, emotional range
 * Step 4  Topics & values  people, places, causes, food, music — comma chips
 * Step 5  Memories & media images / video / audio uploads (optional, but encouraged)
 * Step 6  Boundaries       what NOT to do/say
 * Step 7  Greeting + sample phrases — the seed for the AI's voice
 * Step 8  Review + create
 *
 * All file uploads come from the user's PC via uploadFile() — no URL pasting.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { trackBehavior } from "@/lib/behavior";
import type { Persona } from "@/types/api";

type State = {
  // Identity
  name: string;
  kind: "LOVED_ONE" | "COMPANION";
  relationship: string;
  region: string;
  languages: string;
  description: string;
  avatarUrl: string;
  // Voice
  voicePitch: string;
  voicePace: string;
  voiceAccent: string;
  voiceLanguages: string;
  vocabularyCadence: string;
  speechPatterns: string;
  voiceSampleUrl: string;
  // Personality
  humorEmotionalTone: string;
  companionStyle: string;
  // Topics & values
  topicsValues: string;
  // Boundaries
  avoidBoundaries: string;
  // Greeting + sample phrases
  initialGreeting: string;
  samplePhrases: string;
  promptTemplate: string;
  // Memories — uploaded media descriptors (just URLs we collected)
  memoryItems: { url: string; mediaType: string; note: string }[];
};

const initialState: State = {
  name: "",
  kind: "LOVED_ONE",
  relationship: "",
  region: "",
  languages: "",
  description: "",
  avatarUrl: "",
  voicePitch: "",
  voicePace: "",
  voiceAccent: "",
  voiceLanguages: "",
  vocabularyCadence: "",
  speechPatterns: "",
  voiceSampleUrl: "",
  humorEmotionalTone: "",
  companionStyle: "",
  topicsValues: "",
  avoidBoundaries: "",
  initialGreeting: "",
  samplePhrases: "",
  promptTemplate: "",
  memoryItems: [],
};

const STEPS = [
  { key: "identity", label: "Identity" },
  { key: "voice", label: "Voice" },
  { key: "personality", label: "Personality" },
  { key: "topics", label: "Topics" },
  { key: "memories", label: "Memories" },
  { key: "boundaries", label: "Boundaries" },
  { key: "greeting", label: "Greeting" },
  { key: "review", label: "Review" },
] as const;

const PITCHES = ["", "very low", "low", "medium-low", "medium", "medium-high", "high", "very high"];
const PACES = ["", "very slow", "slow", "measured", "balanced", "quick", "fast", "very fast"];
const COMPANION_STYLES = [
  ["", "—"],
  ["WARM_MOTHER", "Warm — mother"],
  ["PROTECTIVE_FATHER", "Protective — father"],
  ["WISE_MENTOR", "Wise — mentor"],
  ["PLAYFUL_FRIEND", "Playful — friend"],
  ["SOFT_PARTNER", "Soft — partner"],
  ["MOTIVATIONAL_COACH", "Motivational — coach"],
];

const inputCls =
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]";
const labelCls =
  "block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]";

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
  label = "Choose file from PC",
  preview = "image",
}: {
  value: string;
  onChange: (url: string) => void;
  accept?: string;
  label?: string;
  preview?: "image" | "audio" | "video" | "none";
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hint =
    accept.startsWith("audio")
      ? "audio"
      : accept.startsWith("video")
        ? "video"
        : "image";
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
        ) : (
          <p className="text-xs text-[var(--es-text-muted)]">Attached.</p>
        )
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

function ProgressBar({ index, total: _total, onJump }: { index: number; total: number; onJump: (i: number) => void }) {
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

export default function PersonaWizardPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [s, set] = useState<State>(initialState);
  const [step, setStep] = useState(0);
  const total = STEPS.length;

  function patch(p: Partial<State>) {
    set((prev) => ({ ...prev, ...p }));
  }

  const autoPrompt = useMemo(() => {
    const namePart = s.name || "this person";
    const relPart = s.relationship ? `, the user's ${s.relationship}` : "";
    const regionPart = s.region ? ` from ${s.region}` : "";
    const parts: string[] = [];

    // Identity assertion — strongest possible framing
    parts.push(`You ARE ${namePart}${relPart}${regionPart}.`);

    if (s.description) {
      parts.push(`Who they are: ${s.description}`);
    }

    // Language/cultural texture
    const langStr = (s.voiceLanguages || s.languages).trim();
    const voiceParts: string[] = [];
    if (s.voicePitch) voiceParts.push(`${s.voicePitch} pitch`);
    if (s.voicePace) voiceParts.push(`${s.voicePace} pace`);
    if (s.voiceAccent) voiceParts.push(`${s.voiceAccent} accent`);
    if (voiceParts.length > 0 || langStr) {
      const vStr = voiceParts.length > 0 ? `Voice: ${voiceParts.join(", ")}.` : "";
      const lStr = langStr ? `They naturally mix ${langStr} — reflect this in every reply.` : "";
      parts.push([vStr, lStr].filter(Boolean).join(" "));
    }

    if (s.humorEmotionalTone) {
      parts.push(`Their emotional character and humor: ${s.humorEmotionalTone}`);
    }

    if (s.topicsValues) {
      parts.push(`What mattered to them — their world: ${s.topicsValues}`);
    }

    if (s.avoidBoundaries) {
      parts.push(`Never say or do: ${s.avoidBoundaries}`);
    }

    parts.push(
      `Speak as them — authentically, never as a generic AI assistant. ` +
        `Stay in their voice and character through every single reply. ` +
        `Do not claim to be an AI or break character in ordinary conversation.`,
    );

    return parts.filter(Boolean).join("\n\n");
  }, [s]);

  const create = useMutation({
    mutationFn: async () => {
      const NEW_KEYS = [
        "relationship","voiceRegion","avatarUrl","voicePitch","voicePace",
        "voiceAccent","voiceLanguages","voiceSampleUrl","companionStyle",
      ];
      const sendOnce = async (b: Record<string, unknown>) =>
        apiJson<Persona>("/personas", { method: "POST", body: JSON.stringify(b) });
      const tryCreate = async (b: Record<string, unknown>) => {
        try {
          return await sendOnce(b);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/should not exist|forbidNonWhitelisted|HTTP 400/i.test(msg)) {
            const legacy: Record<string, unknown> = { ...b };
            for (const k of NEW_KEYS) delete legacy[k];
            return await sendOnce(legacy);
          }
          throw err;
        }
      };
      const _doCreate = (b: Record<string, unknown>) => tryCreate(b);
      void _doCreate; // type silencer for the wrapped flow below
      const promptTemplate = s.promptTemplate.trim() || autoPrompt;
      const greeting =
        s.initialGreeting.trim() ||
        `Hi ${s.name ? "" : "there"} — I'm here when you want to talk.`;

      const body = {
        kind: s.kind,
        name: s.name.trim(),
        relationship: s.relationship.trim() || undefined,
        avatarUrl: s.avatarUrl || undefined,
        description: s.description.trim() || undefined,
        promptTemplate,
        initialGreeting: greeting,
        speechPatterns: s.speechPatterns.trim() || undefined,
        vocabularyCadence: s.vocabularyCadence.trim() || undefined,
        humorEmotionalTone: s.humorEmotionalTone.trim() || undefined,
        topicsValues: s.topicsValues.trim() || undefined,
        avoidBoundaries: s.avoidBoundaries.trim() || undefined,
        samplePhrases: s.samplePhrases.trim() || undefined,
        companionStyle: s.companionStyle || undefined,
        voicePitch: s.voicePitch || undefined,
        voicePace: s.voicePace || undefined,
        voiceAccent: s.voiceAccent.trim() || undefined,
        voiceRegion: s.region.trim() || undefined,
        voiceLanguages: s.voiceLanguages.trim() || undefined,
        voiceSampleUrl: s.voiceSampleUrl || undefined,
      };
      return tryCreate(body);
    },
    onSuccess: async (p) => {
      trackBehavior("persona_created", { kind: s.kind, hasVoice: !!s.voiceSampleUrl, mediaCount: s.memoryItems.length });
      void qc.invalidateQueries({ queryKey: ["personas"] });
      router.push(`/personas/${p.id}`);
    },
  });

  const canCreate = s.name.trim().length > 0;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/personas" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
            ← Personas
          </Link>
          <p className="mt-3 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
            PERSONA STUDIO
          </p>
          <h1 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">
            Recreate someone you love
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--es-text-soft)]">
            The more details you give, the more the AI will sound like them. Everything you upload
            stays in your account; nothing is shared with other users.
          </p>
        </div>
      </header>

      <ProgressBar index={step} total={total} onJump={setStep} />

      <div className="es-card-strong space-y-5 rounded-2xl p-5 sm:p-6">
        {step === 0 ? (
          <>
            <StepHeader index={1} total={total} title="Who are we recreating?" blurb="The basics. Add a photo if you have one — it makes the chat feel personal." />

            {/* Simulation reminder — shown whenever LOVED_ONE is selected */}
            {s.kind === "LOVED_ONE" ? (
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                  Important — please read
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#b4b8cc]">
                  EchoSoul will build an <strong className="text-white">AI simulation</strong> based
                  entirely on what you describe here. It is <strong className="text-white">not</strong>{" "}
                  the real person — it cannot access their memories, thoughts, or feelings. Treat
                  every conversation as a creative reflection, not a communication with someone who
                  has passed or is absent.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-amber-200/75">
                  If you find yourself struggling with grief, please consider speaking with a
                  counsellor alongside using EchoSoul. The AI is here to support reflection, not to
                  replace professional grief support.
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Their name (or how you call them)">
                <input value={s.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} maxLength={200} placeholder="Dadi, Maa, Ravi-uncle…" />
              </Field>
              <Field label="Kind">
                <select value={s.kind} onChange={(e) => patch({ kind: e.target.value as State["kind"] })} className={inputCls}>
                  <option value="LOVED_ONE">Loved one (real person)</option>
                  <option value="COMPANION">Companion (AI persona)</option>
                </select>
              </Field>
              <Field label="Relationship to you">
                <input value={s.relationship} onChange={(e) => patch({ relationship: e.target.value })} className={inputCls} placeholder="Grandmother, best friend, mentor…" />
              </Field>
              <Field label="Region / hometown">
                <input value={s.region} onChange={(e) => patch({ region: e.target.value })} className={inputCls} placeholder="Lucknow, India · Brooklyn, NY" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="A few lines about them" hint="Tell the AI how you'd describe this person to a friend.">
                  <textarea value={s.description} onChange={(e) => patch({ description: e.target.value })} rows={4} className={`${inputCls} resize-y`} maxLength={4000} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Avatar photo (optional)">
                  <FileBox value={s.avatarUrl} onChange={(url) => patch({ avatarUrl: url })} accept="image/*" label="Choose photo from PC" />
                </Field>
              </div>
            </div>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <StepHeader index={2} total={total} title="How did they sound?" blurb="Pitch, pace, accent, languages. Add a 10-30 second voice clip if you have one." />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Pitch">
                <select value={s.voicePitch} onChange={(e) => patch({ voicePitch: e.target.value })} className={inputCls}>
                  {PITCHES.map((p) => <option key={p} value={p}>{p || "—"}</option>)}
                </select>
              </Field>
              <Field label="Pace">
                <select value={s.voicePace} onChange={(e) => patch({ voicePace: e.target.value })} className={inputCls}>
                  {PACES.map((p) => <option key={p} value={p}>{p || "—"}</option>)}
                </select>
              </Field>
              <Field label="Accent">
                <input value={s.voiceAccent} onChange={(e) => patch({ voiceAccent: e.target.value })} className={inputCls} placeholder="Punjabi-leaning Hindi · Soft South Indian English" />
              </Field>
              <Field label="Languages they mix in">
                <input value={s.voiceLanguages || s.languages} onChange={(e) => patch({ voiceLanguages: e.target.value })} className={inputCls} placeholder="Hindi, Punjabi, English" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Vocabulary & cadence" hint="Filler words, nicknames they used, signature phrases, how they paused.">
                  <textarea value={s.vocabularyCadence} onChange={(e) => patch({ vocabularyCadence: e.target.value })} rows={4} className={`${inputCls} resize-y`} placeholder="Said 'arre' and 'beta'; paused before serious points; called me 'munna'…" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Speech patterns" hint="How they spoke when happy, sad, scolding, laughing.">
                  <textarea value={s.speechPatterns} onChange={(e) => patch({ speechPatterns: e.target.value })} rows={3} className={`${inputCls} resize-y`} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Voice sample (optional)" hint="An audio file from your computer — the more honest the better. Nothing is shared.">
                  <FileBox value={s.voiceSampleUrl} onChange={(url) => patch({ voiceSampleUrl: url })} accept="audio/*" label="Upload voice clip" preview="audio" />
                </Field>
              </div>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <StepHeader index={3} total={total} title="Their personality" blurb="Sense of humor, warmth, directness, the colors of their mood." />
            <div className="grid grid-cols-1 gap-4">
              <Field label="Companion archetype (optional)">
                <select value={s.companionStyle} onChange={(e) => patch({ companionStyle: e.target.value })} className={inputCls}>
                  {COMPANION_STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Field label="Humor, warmth & emotional range" hint="Were they sarcastic, gentle, blunt, dramatic, restrained? When did they laugh?">
                <textarea value={s.humorEmotionalTone} onChange={(e) => patch({ humorEmotionalTone: e.target.value })} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
              </Field>
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <StepHeader index={4} total={total} title="What did they care about?" blurb="People, places, food, music, causes — the substance of their conversations." />
            <Field label="Topics & values" hint="Comma-separated is fine. Names of people, hobbies, places, beliefs.">
              <textarea value={s.topicsValues} onChange={(e) => patch({ topicsValues: e.target.value })} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
            </Field>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <StepHeader index={5} total={total} title="Memories & media" blurb="Upload images, video, audio you associate with them. All from your PC. All optional." />
            <div className="space-y-3">
              <FileBox
                value=""
                onChange={(url) => {
                  if (!url) return;
                  patch({ memoryItems: [...s.memoryItems, { url, mediaType: url.startsWith("data:audio") ? "AUDIO" : url.startsWith("data:video") ? "VIDEO" : "IMAGE", note: "" }] });
                }}
                accept="image/*,video/*,audio/*"
                label="Add image / video / audio"
                preview="none"
              />
              {s.memoryItems.length === 0 ? (
                <p className="text-xs text-[var(--es-text-muted)]">No media yet. Add a few — even one helps.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {s.memoryItems.map((m, i) => (
                    <li key={i} className="es-card overflow-hidden rounded-xl">
                      {m.mediaType === "IMAGE" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.url} alt="" className="h-32 w-full object-cover" />
                      ) : m.mediaType === "VIDEO" ? (
                        <video src={m.url} className="h-32 w-full object-cover" />
                      ) : (
                        <div className="grid h-32 w-full place-items-center text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">{m.mediaType}</div>
                      )}
                      <input
                        value={m.note}
                        onChange={(e) =>
                          patch({
                            memoryItems: s.memoryItems.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)),
                          })
                        }
                        placeholder="A short note (optional)"
                        className="block w-full border-0 bg-transparent px-2 py-1.5 text-[11px] text-[var(--es-text-soft)] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => patch({ memoryItems: s.memoryItems.filter((_, j) => j !== i) })}
                        className="block w-full border-t border-[var(--es-border)] py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : null}

        {step === 5 ? (
          <>
            <StepHeader index={6} total={total} title="Boundaries" blurb="What should the AI never do or say? Topics they'd hate. Words they'd never use." />
            <Field label="Avoid / never say">
              <textarea value={s.avoidBoundaries} onChange={(e) => patch({ avoidBoundaries: e.target.value })} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
            </Field>
          </>
        ) : null}

        {step === 6 ? (
          <>
            <StepHeader index={7} total={total} title="The first thing they say" blurb="A single line they'd open with — followed by 4-6 lines they'd typically say. This seeds the voice." />
            <Field label="Opening greeting" hint="One line. Like 'Arre beta, kya haal hai?'">
              <input value={s.initialGreeting} onChange={(e) => patch({ initialGreeting: e.target.value })} className={inputCls} maxLength={1000} />
            </Field>
            <Field label="Sample phrases" hint="One line per row. The more the AI sees, the better it lands.">
              <textarea value={s.samplePhrases} onChange={(e) => patch({ samplePhrases: e.target.value })} rows={6} className={`${inputCls} resize-y`} maxLength={16000} />
            </Field>
            <Field label="Custom prompt template (optional, advanced)" hint="Leave blank — we'll write a strong default from your other answers.">
              <textarea value={s.promptTemplate} onChange={(e) => patch({ promptTemplate: e.target.value })} rows={5} className={`${inputCls} resize-y font-mono text-xs`} maxLength={32000} />
            </Field>
          </>
        ) : null}

        {step === 7 ? (
          <>
            <StepHeader index={8} total={total} title="Looks good?" blurb="Quick check. You can edit any of this later from the persona page." />
            <div className="space-y-3 text-sm">
              <Row label="Name" value={s.name} />
              <Row label="Relationship" value={s.relationship} />
              <Row label="Region" value={s.region} />
              <Row label="Voice" value={[s.voicePitch, s.voicePace, s.voiceAccent].filter(Boolean).join(" · ")} />
              <Row label="Languages" value={s.voiceLanguages || s.languages} />
              <Row label="Avatar" value={s.avatarUrl ? "uploaded" : "—"} />
              <Row label="Voice sample" value={s.voiceSampleUrl ? "uploaded" : "—"} />
              <Row label="Memories attached" value={`${s.memoryItems.length}`} />
              <Row label="Greeting" value={s.initialGreeting} />
            </div>
            {create.isError ? (
              <p className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
                {create.error instanceof Error ? create.error.message : "Could not create persona."}
              </p>
            ) : null}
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
              disabled={!canCreate || create.isPending}
              onClick={() => create.mutate()}
              className="es-btn-brand rounded-full px-6 py-2 text-xs font-semibold disabled:opacity-40"
            >
              {create.isPending ? "Creating…" : "Create persona"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">{label}</span>
      <span className="truncate text-[var(--es-text-soft)]">{value || "—"}</span>
    </div>
  );
}
