"use client";

/**
 * VoiceProfileEditor
 *
 * A compact realtime-control panel that lets the user tune the adaptive voice
 * profile for any persona.
 *
 * Features:
 *   - All 10 modulation sliders (pitch, speed, warmth, expressiveness, etc.)
 *   - "Re-infer" button — rebuilds profile from persona's current configuration
 *   - Emotion tuning preview chips
 *   - Clone status indicator
 *   - Persists changes via PATCH /voice/profile/modulation
 *
 * Props:
 *   personaId  — the persona to edit (required)
 *   personaName — display name (optional, for header)
 *   onClose    — optional callback when the panel is dismissed
 */

import { useState } from "react";
import { useVoiceProfile } from "@/hooks/use-voice-profile";
import { emotionColor } from "@/lib/voice-modulation";
import type { ModulationSettingsPayload } from "@/types/api";

const SLIDER_DEFS: Array<{
  key: keyof ModulationSettingsPayload;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}> = [
  { key: "pitch",            label: "Pitch",             min: 0.5,  max: 1.5,  step: 0.01, format: (v) => v.toFixed(2) },
  { key: "speed",            label: "Speed",             min: 0.5,  max: 1.8,  step: 0.01, format: (v) => `${v.toFixed(2)}×` },
  { key: "warmth",           label: "Warmth",            min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "expressiveness",   label: "Expressiveness",    min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "emotionalIntensity", label: "Emotion Depth",  min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "breathiness",      label: "Breathiness",       min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "clarity",          label: "Clarity",           min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "resonance",        label: "Resonance",         min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "energy",           label: "Energy",            min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  { key: "pauseDensity",     label: "Pause Density",     min: 0,    max: 1,    step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
];

const EMOTION_PREVIEW_CHIPS = [
  "warm", "comforting", "excited", "sad", "playful",
  "protective", "romantic", "nostalgic", "encouraging",
];

interface VoiceProfileEditorProps {
  personaId: string;
  personaName?: string;
  onClose?: () => void;
}

export function VoiceProfileEditor({
  personaId,
  personaName,
  onClose,
}: VoiceProfileEditorProps) {
  const { profile, isLoading, infer, isInferring, updateModulation, isUpdatingModulation } =
    useVoiceProfile(personaId);

  const [localModulation, setLocalModulation] =
    useState<Partial<ModulationSettingsPayload> | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Use local overrides while editing; fall back to profile values
  const ms = localModulation
    ? { ...profile?.settings.modulationSettings, ...localModulation }
    : profile?.settings.modulationSettings;

  function handleSlider(key: keyof ModulationSettingsPayload, value: number) {
    setSaved(false);
    setSaveError(null);
    setLocalModulation((prev) => ({ ...(prev ?? {}), [key]: value }));
  }

  async function handleSave() {
    if (!localModulation) return;
    setSaveError(null);
    try {
      await updateModulation(localModulation);
      setSaved(true);
      setLocalModulation(null);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function handleReinfer() {
    setSaveError(null);
    setLocalModulation(null);
    try {
      await infer();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not re-infer.");
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--es-brand-2)] border-t-transparent" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-6 text-sm text-[var(--es-text-muted)]">
        No voice profile found.{" "}
        <button
          type="button"
          onClick={() => void handleReinfer()}
          className="text-[var(--es-brand-2)] underline"
        >
          Generate one
        </button>
      </div>
    );
  }

  const vc = profile.settings.voiceCharacteristics;
  const pp = profile.settings.prosodyProfile;
  const sc = profile.settings.synthesisConfig;

  return (
    <div className="flex flex-col gap-0 overflow-hidden rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--es-border)] px-5 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">
            Voice Studio
          </p>
          <h3 className="mt-0.5 text-[15px] font-semibold text-[var(--es-text)]">
            {personaName ?? "Persona"} Voice
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {profile.isCloned && (
            <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
              CLONED
            </span>
          )}
          <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">
            {sc.provider}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--es-text-muted)] hover:bg-white/10"
              aria-label="Close"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-y-auto p-5">
        {/* Voice characteristics summary */}
        <div className="mb-5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
          {[
            ["Gender", vc.genderExpression],
            ["Age", vc.ageRange],
            ["Rhythm", vc.speakingRhythm],
            ["Energy", vc.conversationalEnergy],
            ["Humor", vc.humorStyle],
            ["Accent", vc.accent],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-[var(--es-border)] bg-white/[0.03] px-3 py-2">
              <p className="text-[var(--es-text-muted)]">{label}</p>
              <p className="mt-0.5 font-medium capitalize text-[var(--es-text)]">{val}</p>
            </div>
          ))}
        </div>

        {/* Modulation sliders */}
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">
          Realtime Controls
        </p>
        <div className="space-y-3">
          {SLIDER_DEFS.map(({ key, label, min, max, step, format }) => {
            const val = (ms as Record<string, number> | undefined)?.[key] ?? 0.5;
            return (
              <div key={key}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-[var(--es-text-soft)]">{label}</span>
                  <span className="tabular-nums text-[var(--es-text-muted)]">
                    {format(val)}
                  </span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={val}
                  onChange={(e) => handleSlider(key, parseFloat(e.target.value))}
                  className="es-range w-full accent-[var(--es-brand-2)]"
                />
              </div>
            );
          })}
        </div>

        {/* Prosody info */}
        <div className="mt-5 rounded-xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">
            Prosody Profile
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[var(--es-text-muted)]">Pause density</span>
              <span className="text-[var(--es-text)]">{Math.round(pp.pauseDensity * 100)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--es-text-muted)]">Cadence variation</span>
              <span className="text-[var(--es-text)]">{Math.round(pp.cadenceVariability * 100)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--es-text-muted)]">Emphasis</span>
              <span className="text-[var(--es-text)] capitalize">{pp.emphasisPattern}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--es-text-muted)]">Breath rate</span>
              <span className="text-[var(--es-text)]">{pp.breathRate}/min</span>
            </div>
            {pp.fillerWords.length > 0 && (
              <div className="col-span-2 flex justify-between">
                <span className="text-[var(--es-text-muted)]">Fillers</span>
                <span className="text-[var(--es-text)]">{pp.fillerWords.join(", ")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Emotion tuning chips */}
        <div className="mt-5">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">
            Emotion Modulation Preview
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EMOTION_PREVIEW_CHIPS.map((em) => {
              const tuning = profile.settings.emotionTuning[em];
              if (!tuning) return null;
              const { bg, text } = emotionColor(em);
              return (
                <div
                  key={em}
                  title={`Rate ×${tuning.rateMultiplier.toFixed(2)} · Pitch ${tuning.pitchOffset >= 0 ? "+" : ""}${tuning.pitchOffset.toFixed(2)}`}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium capitalize ${bg} ${text}`}
                >
                  {em}
                </div>
              );
            })}
          </div>
        </div>

        {/* Inference info */}
        {profile.settings.lastInferredAt && (
          <p className="mt-4 text-[10px] text-[var(--es-text-faint)]">
            Last inferred:{" "}
            {new Date(profile.settings.lastInferredAt).toLocaleDateString()}{" "}
            · v{profile.settings.inferenceVersion ?? 1}
          </p>
        )}

        {/* Consent / clone info */}
        {profile.isCloned && (
          <div className="mt-4 rounded-xl border border-violet-500/20 bg-violet-500/[0.06] px-4 py-3 text-[11px]">
            <p className="font-semibold text-violet-300">Cloned voice active</p>
            <p className="mt-0.5 text-violet-200/70">
              This voice was generated from a reference audio sample.
              {profile.watermarkEnabled
                ? " A watermark is embedded to identify AI-generated audio."
                : ""}
            </p>
          </div>
        )}

        {/* Error */}
        {saveError && (
          <p className="mt-3 text-[11px] text-rose-300">{saveError}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center justify-between border-t border-[var(--es-border)] px-5 py-3">
        <button
          type="button"
          disabled={isInferring}
          onClick={() => void handleReinfer()}
          className="rounded-lg border border-[var(--es-border)] px-3 py-1.5 text-[11px] text-[var(--es-text-soft)] hover:bg-white/5 disabled:opacity-40"
        >
          {isInferring ? "Re-inferring…" : "↺ Re-infer from persona"}
        </button>
        <button
          type="button"
          disabled={!localModulation || isUpdatingModulation}
          onClick={() => void handleSave()}
          className={`rounded-lg px-4 py-1.5 text-[11px] font-semibold transition disabled:opacity-40 ${
            saved
              ? "bg-emerald-500/20 text-emerald-300"
              : "es-btn-brand text-white"
          }`}
        >
          {isUpdatingModulation ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
