/**
 * Inline feedback widget shown after AI replies on a persona chat.
 * Sends to POST /v1/feedback (PersonaFeedback row) — never blocks the UI.
 *
 * Shows on first reply by default, then re-appears occasionally (every 6th reply
 * or when a chat is more than 24h old) so it doesn't become noise.
 */
"use client";

import { useState } from "react";
import { apiJson } from "@/lib/api";
import { trackBehavior } from "@/lib/behavior";

type Rating = "PERFECT" | "UP" | "DOWN" | "OFF";

const TAG_PRESETS: Record<Exclude<Rating, "PERFECT">, string[]> = {
  UP: ["sounded like them", "kind", "warm", "playful"],
  DOWN: ["too generic", "tone off", "wrong word choice", "wrong story"],
  OFF: ["wrong era", "got facts wrong", "missed the joke", "missed the warmth"],
};

export function PersonaFeedbackWidget({
  personaId,
  messageId,
  onClose,
}: {
  personaId?: string;
  messageId?: string;
  onClose?: () => void;
}) {
  const [rating, setRating] = useState<Rating | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(r: Rating, autoClose = false) {
    if (busy || sent) return;
    setBusy(true);
    setRating(r);
    try {
      await apiJson<{ ok: true }>("/feedback", {
        method: "POST",
        body: JSON.stringify({
          rating: r,
          personaId,
          messageId,
          tags: tag ?? null,
          note: note.trim() || null,
        }),
      });
      trackBehavior("persona_feedback", { rating: r, tag, hasNote: !!note });
      setSent(true);
      if (autoClose) setTimeout(() => onClose?.(), 800);
    } catch {
      // swallow — best effort
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="es-card mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] text-[var(--es-text-soft)]">
        Thanks — that helps the AI sound more like them.
      </div>
    );
  }

  return (
    <div className="es-card mt-2 rounded-2xl p-3">
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--es-text-soft)]">
        <span>Did this feel like them?</span>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void send("PERFECT", true)}
            className="es-btn-brand rounded-full px-3 py-1 text-[10px] font-semibold disabled:opacity-40"
          >
            Spot on
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setRating("UP")}
            className="es-btn-ghost rounded-full px-3 py-1 text-[10px] font-medium disabled:opacity-40"
          >
            Close
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setRating("DOWN")}
            className="es-btn-ghost rounded-full px-3 py-1 text-[10px] font-medium disabled:opacity-40"
          >
            Off
          </button>
        </div>
      </div>
      {rating && rating !== "PERFECT" ? (
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {TAG_PRESETS[rating].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(t === tag ? null : t)}
                className={`rounded-full border px-2 py-0.5 text-[10px] transition ${
                  tag === t
                    ? "border-[var(--es-border-accent)] bg-[var(--es-brand-soft)] text-[var(--es-text)]"
                    : "border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="One concrete example helps a lot (optional)"
            maxLength={400}
            className="w-full rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-1.5 text-xs text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onClose?.()}
              className="es-btn-ghost rounded-full px-3 py-1 text-[10px] font-medium"
            >
              Skip
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void send(rating, true)}
              className="es-btn-brand rounded-full px-3 py-1 text-[10px] font-semibold disabled:opacity-40"
            >
              Send feedback
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
