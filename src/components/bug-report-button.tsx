"use client";

import { useState } from "react";
import { apiJson } from "@/lib/api";

type Category = "UI_BUG" | "CRASH" | "CHAT_FAIL" | "UPLOAD_FAIL" | "OTHER";
const CATEGORIES: { key: Category; label: string }[] = [
  { key: "UI_BUG", label: "UI / display issue" },
  { key: "CHAT_FAIL", label: "Chat / AI not responding" },
  { key: "UPLOAD_FAIL", label: "Upload failed" },
  { key: "CRASH", label: "Page crashed / froze" },
  { key: "OTHER", label: "Other" },
];

/** Map user-facing category to a backend-accepted errorType. */
function toErrorType(cat: Category): string {
  switch (cat) {
    case "UI_BUG":    return "USER_REPORT";
    case "CHAT_FAIL": return "CHAT_FAIL";
    case "UPLOAD_FAIL": return "UPLOAD_FAIL";
    case "CRASH":     return "CRASH";
    default:          return "USER_REPORT";
  }
}

function getDeviceInfo() {
  if (typeof window === "undefined") return {};
  return {
    href: window.location.href,
    ua: navigator.userAgent,
    screen: `${screen.width}×${screen.height}`,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    lang: navigator.language,
  };
}

export function BugReportButton() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<Category>("OTHER");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  function close() {
    setOpen(false);
    setTitle("");
    setBody("");
    setStatus("idle");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setStatus("sending");
    try {
      await apiJson("/bugs", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim() || undefined,
          body: body.trim(),
          severity: category === "CRASH" ? "HIGH" : "MEDIUM",
          errorType: toErrorType(category),
          page: typeof window !== "undefined" ? window.location.pathname : undefined,
          userAgent: navigator.userAgent,
          metadata: getDeviceInfo(),
        }),
      });
      setStatus("done");
      setTimeout(close, 2_000);
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      {/* Floating trigger */}
      <button
        type="button"
        aria-label="Report a bug"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-rose-400/25 bg-rose-500/10 text-rose-300/70 shadow-lg backdrop-blur transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-5 w-5">
          <path d="M12 8a4 4 0 0 0-4 4v4a4 4 0 0 0 8 0v-4a4 4 0 0 0-4-4z" />
          <path d="M8 8V6a4 4 0 0 1 8 0v2" />
          <path d="M4 12h4M16 12h4M4 16h4M16 16h4" />
        </svg>
      </button>

      {/* Modal */}
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end p-4 sm:items-center sm:justify-center"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div className="es-card-strong w-full max-w-sm rounded-2xl p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--es-text)]">Report an issue</p>
              <button
                type="button"
                onClick={close}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--es-text-muted)] hover:bg-white/10"
                aria-label="Close"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {status === "done" ? (
              <div className="py-4 text-center">
                <p className="text-sm font-semibold text-emerald-300">Report sent — thank you!</p>
                <p className="mt-1 text-xs text-[var(--es-text-muted)]">We&apos;ll look into it shortly.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                {/* Category */}
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategory(c.key)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        category === c.key
                          ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                          : "border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)] hover:border-rose-400/20"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Short title (optional)"
                  maxLength={280}
                  className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)] placeholder:text-[var(--es-text-muted)]"
                />

                <textarea
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="What happened? Steps to reproduce…"
                  rows={4}
                  maxLength={5_000}
                  className="w-full resize-none rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm leading-relaxed text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)] placeholder:text-[var(--es-text-muted)]"
                />

                {status === "error" && (
                  <p className="text-xs text-rose-300">Failed to send — please try again.</p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={close}
                    className="rounded-full border border-[var(--es-border)] px-4 py-2 text-xs text-[var(--es-text-soft)] transition hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!body.trim() || status === "sending"}
                    className="es-btn-brand rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    {status === "sending" ? "Sending…" : "Send report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
