"use client";

import { useState } from "react";
import { apiJson } from "@/lib/api";
import { track } from "@/lib/analytics";

export function BugReportDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    try {
      await apiJson("/telemetry/feedback", {
        method: "POST",
        body: JSON.stringify({ kind: "bug", message: text }),
      });
      track("bug_report_submitted", { length: text.length });
      setMessage("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-rose-50">Report a bug</h2>
        <p className="mt-1 text-xs text-slate-500">
          What went wrong? Include steps if you can.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            className="w-full resize-y rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-rose-400/40"
            placeholder="Describe the issue…"
            required
            maxLength={8000}
          />
          {error ? (
            <p className="text-xs text-rose-300">{error}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !message.trim()}
              className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
            >
              {busy ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
