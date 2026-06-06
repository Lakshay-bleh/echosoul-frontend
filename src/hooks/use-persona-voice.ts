"use client";

/**
 * usePersonaVoice — Adaptive LLM-directed text-to-speech.
 *
 * Fixes applied vs the previous version:
 *  1. `speaking` tracked via ref (not just state) — avoids stale-closure bugs
 *     and removes the useCallback dependency that kept recreating the function.
 *  2. `cancel()` called before every new utterance — fixes Chrome's well-known
 *     stuck-queue bug (synthesis stops working silently after a few utterances).
 *  3. `resume()` called before speaking — fixes Chrome pausing synthesis when
 *     the tab loses focus.
 *  4. Voice selection is synchronous with a single `voiceschanged` retry — no
 *     arbitrary 1.5 s timeout blocking the speak path.
 *  5. `setSpeaking(true)` is set right before `speechSynthesis.speak()` — not
 *     in `onstart` which Chrome often fires late or not at all.
 *  6. Backend error falls back to speaking the raw text locally — voice still
 *     works even if /voice/directions is temporarily unavailable.
 */
import { useCallback, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  buildUtteranceParams,
  clamp,
  emotionColor,
  preprocessSpokenText,
  selectVoice,
} from "@/lib/voice-modulation";
import type { ModulationOverlay } from "@/lib/voice-modulation";

// ── Public types ──────────────────────────────────────────────────────────────

export interface VoiceDirections {
  spokenText: string;
  rate: number;
  pitch: number;
  lang: string;
  voiceGender?: "male" | "female" | "neutral";
  emotion: string;
  reasoning: string;
  modulationOverlay?: ModulationOverlay;
  streamingConfig?: {
    provider: string;
    streamingEnabled: boolean;
    interruptible: boolean;
    chunkSizeMs: number;
    firstChunkTargetMs: number;
  };
}

export interface VoiceEmotionState {
  emotion: string;
  colors: ReturnType<typeof emotionColor>;
}

export interface UsePersonaVoiceReturn {
  speaking: boolean;
  loadingId: string | null;
  emotionState: VoiceEmotionState | null;
  speak: (text: string, messageId: string, conversationId?: string) => Promise<void>;
  stop: () => void;
  sendFeedback: (
    personaId: string,
    signal: "positive" | "negative" | "skip" | "replay",
    context?: string,
  ) => Promise<void>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Get the voices list, waiting for voiceschanged if empty (Chrome lazy-loads). */
function getVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const v = window.speechSynthesis.getVoices();
    if (v.length > 0) { resolve(v); return; }
    const handler = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener("voiceschanged", handler);
    // Safety timeout — resolve with whatever we have after 800 ms
    setTimeout(() => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices());
    }, 800);
  });
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function usePersonaVoice(personaId: string | null): UsePersonaVoiceReturn {
  const [speaking, setSpeaking] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [emotionState, setEmotionState] = useState<VoiceEmotionState | null>(null);

  // Ref-based speaking flag — never stale inside async callbacks
  const speakingRef = useRef(false);

  // ── speak ──────────────────────────────────────────────────────────────────
  const speak = useCallback(
    async (text: string, messageId: string, conversationId?: string): Promise<void> => {
      if (typeof window === "undefined" || !personaId) return;

      // ── Stop if already playing ──────────────────────────────────────────
      if (speakingRef.current) {
        window.speechSynthesis.cancel();
        speakingRef.current = false;
        setSpeaking(false);
        return;
      }

      // Set ref immediately to prevent concurrent speak calls during async fetch
      speakingRef.current = true;

      setLoadingId(messageId);

      // ── Fetch voice directions from backend ──────────────────────────────
      let directions: VoiceDirections | null = null;
      try {
        const res = await apiFetch("/voice/directions", {
          method: "POST",
          body: JSON.stringify({
            text,
            personaId,
            ...(conversationId ? { conversationId } : {}),
          }),
        });
        if (res.ok) {
          directions = (await res.json()) as VoiceDirections;
        } else {
          console.warn("[voice] /voice/directions", res.status, await res.text().catch(() => ""));
        }
      } catch (err) {
        console.warn("[voice] fetch failed:", err);
      }

      setLoadingId(null);

      // ── Determine what to speak ──────────────────────────────────────────
      // Fall back to the raw text with sane defaults if backend unavailable
      const spokenText = directions?.spokenText ?? text;
      const rate      = directions?.rate        ?? 1.0;
      const pitch     = directions?.pitch       ?? 1.0;
      const lang      = directions?.lang        ?? "en-US";
      const gender    = directions?.voiceGender ?? "neutral";
      const emotion   = directions?.emotion     ?? "neutral";
      const overlay   = directions?.modulationOverlay ?? null;

      if (!spokenText.trim()) { speakingRef.current = false; return; } // nothing to say

      // Update emotion indicator
      setEmotionState({ emotion, colors: emotionColor(emotion) });

      // ── Build utterance parameters ───────────────────────────────────────
      const { rate: finalRate, pitch: finalPitch, volume } = buildUtteranceParams(
        rate, pitch, overlay,
      );

      const pauseDensity = overlay?.pauseDensity ?? 0.25;
      const processedText = preprocessSpokenText(spokenText, pauseDensity);
      if (!processedText.trim()) { speakingRef.current = false; return; }

      // ── Chrome fix: cancel any stuck synthesis + resume if paused ────────
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();

      // ── Build utterance ──────────────────────────────────────────────────
      const utterance = new SpeechSynthesisUtterance(processedText);
      utterance.rate   = clamp(finalRate,  0.5, 1.8);
      utterance.pitch  = clamp(finalPitch, 0.5, 1.5);
      utterance.volume = clamp(volume,     0.3, 1.0);
      utterance.lang   = lang;

      // ── Voice selection ──────────────────────────────────────────────────
      try {
        await getVoices(); // ensure Chrome has loaded the list
        const chosen = selectVoice(lang, gender);
        if (chosen) utterance.voice = chosen;
      } catch {
        // Non-fatal — system default voice will be used
      }

      // ── Callbacks ────────────────────────────────────────────────────────
      utterance.onend = () => {
        speakingRef.current = false;
        setSpeaking(false);
      };
      utterance.onerror = (e) => {
        if (e.error !== "interrupted") {
          console.warn("[voice] SpeechSynthesis error:", e.error);
        }
        speakingRef.current = false;
        setSpeaking(false);
      };

      // ── Speak ────────────────────────────────────────────────────────────
      speakingRef.current = true;
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    // personaId is the only real dep — speaking is tracked via ref
    [personaId],
  );

  // ── stop ───────────────────────────────────────────────────────────────────
  const stop = useCallback((): void => {
    if (typeof window === "undefined") return;
    window.speechSynthesis.cancel();
    speakingRef.current = false;
    setSpeaking(false);
  }, []);

  // ── sendFeedback ───────────────────────────────────────────────────────────
  const sendFeedback = useCallback(
    async (
      pId: string,
      signal: "positive" | "negative" | "skip" | "replay",
      context?: string,
    ): Promise<void> => {
      try {
        await apiFetch("/voice/feedback", {
          method: "POST",
          body: JSON.stringify({ personaId: pId, signal, spokenText: context }),
        });
      } catch {
        // Non-critical
      }
    },
    [],
  );

  return { speak, stop, speaking, loadingId, emotionState, sendFeedback };
}
