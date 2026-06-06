"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { MemoryTimeline } from "@/types/api";

const KIND_COLORS: Record<string, string> = {
  EVENT: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  EMOTION: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  PREFERENCE: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  HABIT: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  RELATIONSHIP: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  LONG_TERM_FACT: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  SHORT_TERM_NOTE: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  GOAL: "bg-teal-500/20 text-teal-300 border-teal-500/30",
  BOUNDARY: "bg-orange-500/20 text-orange-300 border-orange-500/30",
};

export default function MemoryTimelinePage() {
  const params = useSearchParams();
  const personaId = params.get("personaId") ?? "";
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const timelineQuery = useQuery({
    queryKey: ["memory-timeline", personaId, uid],
    queryFn: () => apiJson<MemoryTimeline>(`/persona-training/timeline?personaId=${personaId}`),
    enabled: !!uid && !!personaId,
  });

  if (!personaId) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-[var(--es-text-muted)]">No persona selected.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <Link href={`/personas/${personaId}`} className="text-xs text-[var(--es-text-muted)] hover:underline">
          &larr; Back to persona
        </Link>
        <h1 className="es-text-gradient mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Memory Timeline
        </h1>
        <p className="mt-1 text-sm text-[var(--es-text-muted)]">
          Chronological view of everything stored about this persona.
        </p>
      </div>

      {timelineQuery.isLoading && (
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex gap-6">
              <div className="h-8 w-16 animate-pulse rounded-lg bg-white/10" />
              <div className="flex-1 space-y-2">
                <div className="h-20 animate-pulse rounded-2xl bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {timelineQuery.data?.buckets.length === 0 && (
        <div className="es-card-strong rounded-2xl p-10 text-center">
          <p className="text-2xl">&#x1F9E0;</p>
          <p className="mt-3 font-medium text-[var(--es-text)]">No memories yet</p>
          <p className="mt-1 text-sm text-[var(--es-text-muted)]">
            Add memories in the Training section to build a rich timeline.
          </p>
          <Link href={`/personas/${personaId}/training`} className="es-btn-brand mt-4 inline-block rounded-full px-5 py-2 text-sm font-semibold text-white">
            Add memories
          </Link>
        </div>
      )}

      {timelineQuery.data?.buckets.map((bucket) => (
        <div key={bucket.label} className="flex gap-6 sm:gap-8">
          {/* Year label */}
          <div className="w-16 shrink-0 text-right">
            <span className="es-text-gradient text-xl font-bold sm:text-2xl">{bucket.label}</span>
          </div>

          {/* Line + cards */}
          <div className="relative flex-1 pb-2">
            {/* Vertical line */}
            <div className="absolute -left-3 top-2 bottom-0 w-px bg-gradient-to-b from-violet-500/50 to-violet-500/0" />
            {/* Dot */}
            <div className="absolute -left-[15px] top-1.5 h-3 w-3 rounded-full border-2 border-violet-500 bg-[var(--es-bg)]" />

            <div className="space-y-3 pl-2">
              {bucket.entries.map((entry) => (
                <div key={entry.id} className="es-card-strong rounded-2xl p-4">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${KIND_COLORS[entry.kind] ?? "bg-white/10 text-white/60"}`}>
                      {entry.kind.replace(/_/g, " ")}
                    </span>
                    {entry.subject && (
                      <span className="text-[10px] text-[var(--es-text-muted)]">{entry.subject}</span>
                    )}
                    {/* Importance bar */}
                    <div className="ml-auto flex items-center gap-1">
                      <div className="h-1 w-12 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-violet-500"
                          style={{ width: `${entry.importance}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--es-text-soft)]">
                    {entry.content}
                  </p>
                  {entry.emotionalValence !== null && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[var(--es-text-faint)]">
                      <span>Emotional valence:</span>
                      <span className={entry.emotionalValence > 0 ? "text-emerald-400" : entry.emotionalValence < 0 ? "text-rose-400" : "text-slate-400"}>
                        {entry.emotionalValence > 0 ? "+" : ""}{entry.emotionalValence.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
