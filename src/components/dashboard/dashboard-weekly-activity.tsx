/**
 * Last 7 UTC days of message volume — bar chart with weekday labels and hover detail.
 */
"use client";

import { useMemo } from "react";

function utcDayLabels(): string[] {
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const labels: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    labels.push(names[d.getUTCDay()] ?? "?");
  }
  return labels;
}

function utcFullDate(offsetFromSixDaysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (6 - offsetFromSixDaysAgo));
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function DashboardWeeklyActivity({ counts }: { counts: number[] }) {
  const labels = useMemo(() => utcDayLabels(), []);
  const padded = useMemo(() => {
    const w = Array.isArray(counts) ? [...counts] : [];
    while (w.length < 7) w.push(0);
    return w.slice(0, 7).map((n) => (Number.isFinite(n) ? n : 0));
  }, [counts]);
  const max = Math.max(1, ...padded, 0);
  return (
    <div className="space-y-3">
      <div className="flex h-32 items-end gap-1 sm:gap-1.5">
        {padded.map((n, i) => {
          const h = Math.round(14 + (n / max) * 86);
          return (
            <div key={i} className="group relative flex min-w-0 flex-1 flex-col items-center gap-1">
              <div className="relative flex h-[7rem] w-full flex-col justify-end">
                <div
                  className="w-full max-w-[2.75rem] rounded-t-md bg-gradient-to-t from-rose-900/65 to-rose-400/85 shadow-[0_0_18px_-4px_rgba(244,114,182,0.4)] transition group-hover:from-rose-800/75 group-hover:to-rose-300/90 sm:max-w-[3rem]"
                  style={{ height: `${h}%` }}
                  title={`${utcFullDate(i)} — ${n} messages (all roles)`}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-[min(14rem,calc(100vw-6rem))] -translate-x-1/2 rounded-lg border border-white/10 bg-slate-950/95 px-3 py-2 text-[10px] leading-snug text-slate-200 shadow-xl group-hover:block">
                  <span className="font-semibold text-rose-100/95">{utcFullDate(i)}</span>
                  <span className="mt-1 block text-slate-300">
                    {n} message{n === 1 ? "" : "s"} across your conversations (UTC day window).
                  </span>
                  <span className="mt-1 block text-slate-500">
                    {n === 0
                      ? "Quiet day — no messages logged."
                      : max > 0 && n === max
                        ? "Your busiest day in this 7-day strip."
                        : "Relative height shows volume vs your busiest day this week."}
                  </span>
                </div>
              </div>
              <span className="truncate text-[10px] font-medium text-slate-500">{labels[i]}</span>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] leading-relaxed text-slate-600">
        UTC midnight-to-midnight · counts include every message in your threads. Hover a bar for the
        exact date and interpretation.
      </p>
    </div>
  );
}
