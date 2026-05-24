/**
 * voice-modulation.ts
 *
 * Client-side voice modulation utilities.
 *
 * Translates the VoiceDirections + ModulationOverlay received from the backend
 * into concrete SpeechSynthesisUtterance parameters and provides helpers for:
 *   - smart voice selection (gender + language scoring)
 *   - speech text preprocessing (pause injection, filler cleanup)
 *   - emotion → modulation mapping
 *   - quality monitoring (artifact detection heuristics)
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ModulationOverlay {
  breathiness: number;       // 0–1
  pauseDensity: number;      // 0–1
  energy: number;            // 0–1
  warmth: number;            // 0–1
  expressiveness: number;    // 0–1
  emotionalIntensity: number;// 0–1
}

export interface VoiceParameters {
  rate: number;    // 0.5–1.8 (SpeechSynthesis rate)
  pitch: number;   // 0.5–1.5 (SpeechSynthesis pitch)
  volume: number;  // 0–1     (SpeechSynthesis volume)
  lang: string;
  voiceGender: "male" | "female" | "neutral";
  spokenText: string;
}

export interface SpeechQualityReport {
  ok: boolean;
  issues: string[];
  suggestedRetry: boolean;
}

// ── Voice selection ───────────────────────────────────────────────────────────

const MALE_KEYWORDS = [
  "male", "man", "david", "james", "daniel", "george", "alex", "thomas",
  "mark", "gordon", "lee", "rishi", "aaron", "fred", "bruce", "ralph",
  "junior", "tom", "eric", "paul", "richard", "carlos", "oliver",
];

const FEMALE_KEYWORDS = [
  "female", "woman", "samantha", "victoria", "karen", "alice", "susan",
  "moira", "tessa", "zira", "hazel", "fiona", "allison", "ava", "nora",
  "heather", "cortana", "zosia", "lekha", "veena", "raveena", "heera",
  "neha", "priya", "sangeeta", "aria", "jenny", "michelle",
];

/**
 * Score a SpeechSynthesisVoice against the desired language and gender.
 * Higher score = better match.
 */
export function scoreVoice(
  voice: SpeechSynthesisVoice,
  targetLang: string,
  genderHint: "male" | "female" | "neutral",
): number {
  const vLang = voice.lang.toLowerCase();
  const vName = voice.name.toLowerCase();
  const tLang = targetLang.toLowerCase();
  const prefix = tLang.split("-")[0];

  let score = 0;

  // Language match (highest weight)
  if (vLang === tLang) score += 10;
  else if (vLang.startsWith(prefix + "-")) score += 5;
  else if (vLang.startsWith(prefix)) score += 3;

  // Gender match
  if (genderHint !== "neutral") {
    const keywords = genderHint === "male" ? MALE_KEYWORDS : FEMALE_KEYWORDS;
    if (keywords.some((k) => vName.includes(k))) score += 6;
    const opposite = genderHint === "male" ? FEMALE_KEYWORDS : MALE_KEYWORDS;
    if (opposite.some((k) => vName.includes(k))) score -= 4;
  }

  // Prefer local/offline voices (lower latency, no network dependency)
  if (voice.localService) score += 1;

  // Prefer neural/enhanced voices when available
  if (vName.includes("neural") || vName.includes("enhanced") || vName.includes("premium")) {
    score += 2;
  }

  return score;
}

/**
 * Select the best available voice for the given parameters.
 * Returns null if no voice scores > 0.
 */
export function selectVoice(
  targetLang: string,
  genderHint: "male" | "female" | "neutral",
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined") return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const scored = voices
    .map((v) => ({ v, s: scoreVoice(v, targetLang, genderHint) }))
    .filter(({ s }) => s > 0)
    .sort((a, b) => b.s - a.s);

  return scored[0]?.v ?? null;
}

// ── Utterance parameter calculation ──────────────────────────────────────────

/**
 * Combines backend VoiceDirections with the ModulationOverlay (derived from
 * the adaptive profile + detected emotion) into final utterance parameters.
 */
export function buildUtteranceParams(
  rate: number,
  pitch: number,
  overlay: ModulationOverlay | null | undefined,
): { rate: number; pitch: number; volume: number } {
  if (!overlay) {
    return {
      rate: clamp(rate, 0.5, 1.8),
      pitch: clamp(pitch, 0.5, 1.5),
      volume: 1.0,
    };
  }

  // Energy drives volume (0.5 minimum so it's never silent)
  const volume = 0.5 + overlay.energy * 0.5;

  // Breathiness slightly reduces clarity — compensate with small pitch nudge
  const breathinessPitchOffset = overlay.breathiness * 0.03;

  // Emotional intensity amplifies deviation from 1.0
  const intensity = overlay.emotionalIntensity;
  const adjustedRate = 1.0 + (rate - 1.0) * (0.7 + intensity * 0.3);
  const adjustedPitch = 1.0 + (pitch - 1.0) * (0.7 + intensity * 0.3) + breathinessPitchOffset;

  return {
    rate: clamp(adjustedRate, 0.5, 1.8),
    pitch: clamp(adjustedPitch, 0.5, 1.5),
    volume: clamp(volume, 0.4, 1.0),
  };
}

// ── Text preprocessing ────────────────────────────────────────────────────────

/**
 * Pre-process spoken text before handing it to SpeechSynthesis:
 * - Strip markdown
 * - Expand common abbreviations
 * - Inject natural pause markers (commas) based on pauseDensity
 * - Clean up numbers and symbols
 */
export function preprocessSpokenText(
  text: string,
  pauseDensity: number,
  fillerWords: string[] = [],
): string {
  let t = text;

  // Strip markdown bold/italic/code
  t = t.replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1");
  t = t.replace(/_{1,2}([^_]+)_{1,2}/g, "$1");
  t = t.replace(/`([^`]+)`/g, "$1");

  // Expand common abbreviations
  t = t
    .replace(/\bdr\.\s/gi, "Doctor ")
    .replace(/\bmr\.\s/gi, "Mister ")
    .replace(/\bmrs\.\s/gi, "Missus ")
    .replace(/\bms\.\s/gi, "Miss ")
    .replace(/\betc\./gi, "and so on")
    .replace(/\be\.g\./gi, "for example")
    .replace(/\bi\.e\./gi, "that is");

  // Convert URLs to something speakable
  t = t.replace(/https?:\/\/\S+/g, "a link");

  // Convert emoji to nothing (they'd be spoken by some engines, ugly)
  // Very broad – just strip them
  t = t.replace(
    /[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu,
    "",
  );

  // If high pause density, inject commas at clause boundaries
  if (pauseDensity > 0.4) {
    // After "and", "but", "so", "because", "however", "though" at start of clause
    t = t.replace(/\b(and|but|so|because|however|though|also|plus)\b/gi, ", $1");
  }

  // Randomly insert filler word at sentence start if density high enough
  if (pauseDensity > 0.55 && fillerWords.length > 0 && Math.random() < 0.2) {
    const filler = fillerWords[Math.floor(Math.random() * fillerWords.length)];
    t = `${filler}, ${t}`;
  }

  // Clean up multiple spaces / leading-trailing whitespace
  t = t.replace(/\s{2,}/g, " ").trim();

  return t;
}

// ── Quality monitoring ────────────────────────────────────────────────────────

export interface UtteranceQualityResult {
  ok: boolean;
  issues: string[];
  suggestRetune: boolean;
}

/**
 * Lightweight quality check after a speech utterance completes.
 * Detects heuristic signals for problematic synthesis and recommends retune.
 */
export function evaluateUtteranceQuality(params: {
  textLength: number;
  durationMs: number;
  rate: number;
  wasInterrupted: boolean;
  hadError: boolean;
}): UtteranceQualityResult {
  const issues: string[] = [];

  if (params.hadError) {
    issues.push("speech-synthesis-error");
  }

  // Detect suspiciously fast speech (may indicate robotic delivery)
  const expectedMinDuration = (params.textLength / 15) * 1000 * (1 / params.rate);
  if (!params.wasInterrupted && params.durationMs < expectedMinDuration * 0.5) {
    issues.push("suspiciously-fast");
  }

  // Detect near-instantaneous completion (voice not found, fell back to default)
  if (params.durationMs < 200 && params.textLength > 20) {
    issues.push("near-instant-completion");
  }

  const suggestRetune = issues.includes("speech-synthesis-error") ||
    issues.includes("near-instant-completion");

  return {
    ok: issues.length === 0,
    issues,
    suggestRetune,
  };
}

// ── Emotion → CSS / UI color mapping (for visual feedback) ───────────────────

export const EMOTION_COLORS: Record<string, { bg: string; text: string; ring: string }> = {
  warm:        { bg: "bg-amber-500/15",   text: "text-amber-200",  ring: "ring-amber-400/30" },
  comforting:  { bg: "bg-violet-500/15",  text: "text-violet-200", ring: "ring-violet-400/30" },
  sad:         { bg: "bg-blue-500/15",    text: "text-blue-200",   ring: "ring-blue-400/30" },
  excited:     { bg: "bg-rose-500/15",    text: "text-rose-200",   ring: "ring-rose-400/30" },
  playful:     { bg: "bg-yellow-500/15",  text: "text-yellow-200", ring: "ring-yellow-400/30" },
  romantic:    { bg: "bg-pink-500/15",    text: "text-pink-200",   ring: "ring-pink-400/30" },
  protective:  { bg: "bg-emerald-500/15", text: "text-emerald-200",ring: "ring-emerald-400/30" },
  concerned:   { bg: "bg-orange-500/15",  text: "text-orange-200", ring: "ring-orange-400/30" },
  encouraging: { bg: "bg-teal-500/15",    text: "text-teal-200",   ring: "ring-teal-400/30" },
  nostalgic:   { bg: "bg-indigo-500/15",  text: "text-indigo-200", ring: "ring-indigo-400/30" },
  neutral:     { bg: "bg-slate-500/15",   text: "text-slate-200",  ring: "ring-slate-400/30" },
};

export function emotionColor(emotion: string): { bg: string; text: string; ring: string } {
  return EMOTION_COLORS[emotion.toLowerCase()] ?? EMOTION_COLORS.neutral;
}

// ── Utilities ─────────────────────────────────────────────────────────────────

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}
