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

    // Try to find a voice matching the requested language
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const langPrefix = (directions.lang ?? "en").split("-")[0].toLowerCase();
      const exactMatch = voices.find(
        (v) => v.lang.toLowerCase() === (directions.lang ?? "").toLowerCase(),
      );
      const prefixMatch = voices.find((v) =>
        v.lang.toLowerCase().startsWith(langPrefix),
      );
      const chosen = exactMatch ?? prefixMatch ?? null;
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
