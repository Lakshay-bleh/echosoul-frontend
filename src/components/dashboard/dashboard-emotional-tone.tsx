/**
 * Seven UTC-day emotional tone strip: chat sentiment when scored; otherwise journal mood mapped
 * to the same scale. Days with no signal show a low neutral bar (never message volume).
 */
"use client";

import { memo, useMemo } from "react";
import type { DashboardOverview } from "@/types/api";

function sentimentCue(v: number): string {
  if (!Number.isFinite(v)) return "No score";
  if (v >= 0.35) return "Warmer / lighter tone in what you shared";
  if (v >= 0.08) return "Mostly steady / neutral wording";
  if (v >= -0.2) return "Mixed — some heavier phrases";
  return "Heavier tone — consider gentleness toward yourself";
}

function formatUtcDay(iso: string): string {
  try {
    const d = new Date(`${iso}T12:00:00.000Z`);
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return iso;
  }
}

function dayToneHint(avg: number | null): string {
  if (avg == null || !Number.isFinite(avg)) {
    return "No tone signal for this UTC day (no scored chat lines and no journal mood).";
  }
  return sentimentCue(avg);
}

export const DashboardEmotionalTone = memo(function DashboardEmotionalTone({
  emotionalWeek,
  emotionalTrendWeek,
}: {
  emotionalWeek: DashboardOverview["emotionalWeek"];
  emotionalTrendWeek: DashboardOverview["emotionalTrendWeek"];
}) {
  const trendWeek = useMemo(
    () => (Array.isArray(emotionalTrendWeek) ? emotionalTrendWeek : []),
    [emotionalTrendWeek],
  );

  const { min, span } = useMemo(() => {
    const vals = trendWeek
      .map((p) => (p.avgSentiment == null ? null : Number(p.avgSentiment)))
      .filter((v): v is number => v != null && Number.isFinite(v));
    if (vals.length === 0) {
      return { min: -0.2, span: 0.4 };
    }
    const lo = Math.min(...vals, -0.2);
    const hi = Math.max(...vals, 0.2);
    const s = hi - lo || 1;
    return { min: lo, span: s };
  }, [trendWeek]);

  return (
    <div>
      <p className="text-xs leading-relaxed text-slate-400">{emotionalWeek.toneSummary}</p>
      <p className="mt-2 text-[10px] text-slate-600">
        Each bar is one UTC day: average sentiment on your chat lines when Echo has scored them;
        otherwise that day&apos;s journal mood, mapped to the same scale. This week{" "}
        {emotionalWeek.userMessagesScored}/{emotionalWeek.userMessagesTotal} chat lines scored.
      </p>
      <div className="mt-3 flex h-16 gap-1">
        {trendWeek.map((p) => {
          const v =
            p.avgSentiment != null && Number.isFinite(Number(p.avgSentiment))
              ? Number(p.avgSentiment)
              : null;
          const hasTone = v != null;
          const n = hasTone ? (v - min) / span : 0;
          const h = hasTone ? 22 + Math.round(n * 72) : 22;
          const tip = `${formatUtcDay(p.date)} (UTC)\n${hasTone ? `Tone readout ≈ ${v.toFixed(2)}` : "No tone readout"}\n${dayToneHint(v)}`;
          return (
            <div
              key={p.date}
              className="group relative flex min-w-0 flex-1 flex-col items-center justify-end"
            >
              <div
                className={`relative w-full max-w-[3rem] rounded-t-md transition ${
                  hasTone
                    ? "bg-gradient-to-t from-violet-600/35 to-rose-400/75 group-hover:from-violet-500/45 group-hover:to-rose-300/85"
                    : "bg-gradient-to-t from-slate-800/70 to-slate-600/45 group-hover:to-slate-500/55"
                }`}
                style={{ height: `${h}%` }}
                title={tip}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-48 -translate-x-1/2 rounded-lg border border-white/10 bg-slate-950/95 px-2.5 py-2 text-[10px] leading-snug text-slate-200 shadow-xl group-hover:block">
                <span className="font-medium text-slate-100">{formatUtcDay(p.date)} (UTC)</span>
                <span className="mt-1 block text-slate-400">
                  {hasTone ? `Tone ≈ ${v.toFixed(2)}` : "No chat or journal mood for this day"}
                </span>
                <span className="mt-1 block text-slate-500">{dayToneHint(v)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
