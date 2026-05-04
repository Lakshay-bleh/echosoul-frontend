"use client";

import { useState } from "react";
import { apiJson } from "@/lib/api";
import { track } from "@/lib/analytics";

const CHOICES = [
  { id: "comforting", label: "Comforting" },
  { id: "realistic", label: "Realistic" },
  { id: "generic", label: "Generic" },
  { id: "weird", label: "Weird" },
] as const;

type ChoiceId = (typeof CHOICES)[number]["id"];

export function ChatFirstReplyFeedback({
  conversationId,
  onClose,
}: {
  conversationId: string;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(choice: ChoiceId) {
    setError(null);
    setBusy(true);
    try {
      await apiJson("/telemetry/feedback", {
        method: "POST",
        body: JSON.stringify({
          kind: "first_reply_feeling",
          choice,
        }),
      });
      track("first_reply_feedback", { choice, conversationId });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send feedback.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-4 sm:p-6">
      <div
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-slate-950/95 p-5 shadow-2xl shadow-black/50 backdrop-blur-md"
        role="dialog"
        aria-labelledby="fb-title"
      >
        <p
          id="fb-title"
          className="text-center text-sm font-medium text-rose-50"
        >
          How did that reply feel?
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={busy}
              onClick={() => void submit(c.id)}
              className="rounded-xl border border-white/10 bg-white/5 px-2 py-2.5 text-xs font-medium text-slate-100 transition hover:border-rose-400/40 hover:bg-rose-500/15 disabled:opacity-40"
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="mt-3 w-full text-center text-xs text-slate-500 hover:text-slate-300"
        >
          Dismiss
        </button>
        {error ? (
          <p className="mt-2 text-center text-xs text-rose-300">{error}</p>
        ) : null}
      </div>
    </div>
  );
}
