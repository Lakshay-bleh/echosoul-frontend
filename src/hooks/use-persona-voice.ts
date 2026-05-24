"use client";

/**
 * usePersonaVoice — LLM-directed text-to-speech via Groq + Web Speech API.
 *
 * Calls the backend /voice/directions endpoint to get persona-adapted TTS
 * parameters, then uses the browser's SpeechSynthesis API to speak.
 */
import { useState } from "react";
import { apiFetch } from "@/lib/api";

export interface VoiceDirections {
  spokenText: string;
  rate: number;
  pitch: number;
  lang: string;
  voiceGender?: "male" | "female" | "neutral";
  emotion: string;
  reasoning: string;
}

export function usePersonaVoice(personaId: string | null) {
  const [speaking, setSpeaking] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function speak(text: string, messageId: string): Promise<void> {
    if (typeof window === "undefined") return;
    if (!personaId) return;

    // If already speaking, cancel and reset
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    setLoadingId(messageId);

    let directions: VoiceDirections;
    try {
      const res = await apiFetch("/voice/directions", {
        method: "POST",
        body: JSON.stringify({ text, personaId }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("Voice directions error:", res.status, errText.slice(0, 200));
        setLoadingId(null);
        return;
      }
      directions = (await res.json()) as VoiceDirections;
    } catch (err) {
      console.error("Voice directions fetch failed:", err);
      setLoadingId(null);
      return;
    }

    setLoadingId(null);

    const utterance = new SpeechSynthesisUtterance(directions.spokenText);
    utterance.rate = Math.max(0.5, Math.min(1.8, directions.rate ?? 1.0));
    utterance.pitch = Math.max(0.5, Math.min(1.5, directions.pitch ?? 1.0));
    utterance.lang = directions.lang ?? "en-US";

    // Gender-aware voice selection
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const targetLang = (directions.lang ?? "en-US").toLowerCase();
      const langPrefix = targetLang.split("-")[0];
      const genderHint = (directions.voiceGender ?? "neutral").toLowerCase();

      // Keywords associated with each gender in browser voice names
      const MALE_KEYWORDS = [
        "male", "man", "guy", "david", "james", "daniel", "george", "alex",
        "thomas", "mark", "gordon", "lee", "rishi", "aaron", "fred", "bruce",
        "ralph", "junior", "tom", "eric", "paul", "richard", "carlos",
      ];
      const FEMALE_KEYWORDS = [
        "female", "woman", "girl", "samantha", "victoria", "karen", "alice",
        "susan", "moira", "tessa", "zira", "hazel", "fiona", "allison", "ava",
        "nora", "heather", "siri", "cortana", "zosia", "lekha", "veena",
        "raveena", "heera", "neha", "priya", "sangeeta",
      ];

      function scoreVoice(v: SpeechSynthesisVoice): number {
        let score = 0;
        const vLang = v.lang.toLowerCase();
        const vName = v.name.toLowerCase();

        // Language match (highest priority)
        if (vLang === targetLang) score += 10;
        else if (vLang.startsWith(langPrefix + "-")) score += 5;
        else if (vLang.startsWith(langPrefix)) score += 3;

        // Gender match
        if (genderHint !== "neutral") {
          const keywords = genderHint === "male" ? MALE_KEYWORDS : FEMALE_KEYWORDS;
          if (keywords.some((k) => vName.includes(k))) score += 6;
          // Penalise opposite gender
          const opposite = genderHint === "male" ? FEMALE_KEYWORDS : MALE_KEYWORDS;
          if (opposite.some((k) => vName.includes(k))) score -= 4;
        }

        // Prefer local (offline) voices — lower latency
        if (v.localService) score += 1;

        return score;
      }

      const scored = voices
        .map((v) => ({ v, s: scoreVoice(v) }))
        .filter(({ s }) => s > 0)
        .sort((a, b) => b.s - a.s);

      const chosen = scored[0]?.v ?? null;
      if (chosen) utterance.voice = chosen;
    }

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function stop(): void {
    if (typeof window === "undefined") return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  async function sendFeedback(
    pId: string,
    signal: "positive" | "negative" | "skip" | "replay",
    context?: string,
  ): Promise<void> {
    // Fire-and-forget — no loading state
    try {
      await apiFetch("/voice/feedback", {
        method: "POST",
        body: JSON.stringify({ personaId: pId, signal, spokenText: context }),
      });
    } catch {
      // Ignore feedback errors silently
    }
  }

  return { speak, stop, speaking, loadingId, sendFeedback };
}
