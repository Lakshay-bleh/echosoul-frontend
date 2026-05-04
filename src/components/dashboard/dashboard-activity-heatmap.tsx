/**
 * GitHub-style contribution grid: columns = calendar weeks, rows = Mon–Sun.
 * Fits in a fixed square — no horizontal scrollbar.
 */
"use client";

import { useMemo } from "react";
import type { DashboardHeatmapDay } from "@/types/api";

const ROW_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function parseUtcDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

/** Monday = 0 … Sunday = 6 */
function mondayIndex(d: Date): number {
  const wd = d.getUTCDay();
  return wd === 0 ? 6 : wd - 1;
}

export function DashboardActivityHeatmap({
  days,
  compact = false,
}: {
  days: DashboardHeatmapDay[];
  /** Smaller square for dashboard beside connection map. */
  compact?: boolean;
}) {
  const { grid, weekStarts, maxTotal } = useMemo(() => {
    if (!days.length) {
      return { grid: [] as (DashboardHeatmapDay | null)[][], weekStarts: [] as string[], maxTotal: 1 };
    }
    const maxT = Math.max(
      1,
      ...days.map((d) => {
        const t =
          (Number.isFinite(d.chat) ? d.chat : 0) +
          (Number.isFinite(d.memories) ? d.memories : 0) +
          (Number.isFinite(d.journal) ? d.journal : 0) +
          (Number.isFinite(d.community) ? d.community : 0);
        return Number.isFinite(t) ? t : 0;
      }),
    );
    const start = parseUtcDay(days[0].date);
    if (Number.isNaN(start.getTime())) {
      return { grid: [] as (DashboardHeatmapDay | null)[][], weekStarts: [] as string[], maxTotal: 1 };
    }
    const lead = mondayIndex(start);
    const padded: (DashboardHeatmapDay | null)[] = [
      ...Array(lead).fill(null),
      ...days,
    ];
    while (padded.length % 7 !== 0) padded.push(null);
    const cols = padded.length / 7;
    const gridOut: (DashboardHeatmapDay | null)[][] = [];
    for (let c = 0; c < cols; c += 1) {
      const col: (DashboardHeatmapDay | null)[] = [];
      for (let r = 0; r < 7; r += 1) {
        col.push(padded[c * 7 + r] ?? null);
      }
      gridOut.push(col);
    }
    const weekStarts = gridOut.map((col) => col.find((c) => c)?.date ?? "");
    return { grid: gridOut, weekStarts, maxTotal: maxT };
  }, [days]);

  if (!days.length) {
    return <p className="text-sm text-slate-500">No activity window loaded.</p>;
  }

  const outer = compact
    ? "mx-auto flex h-[148px] w-[148px] shrink-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-950/45 p-1.5 shadow-inner shadow-black/30 sm:h-[156px] sm:w-[156px]"
    : "mx-auto flex aspect-square w-full max-w-[280px] flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-950/45 p-2 shadow-inner shadow-black/30 sm:max-w-[min(100%,320px)] lg:mx-0 lg:max-w-none";

  const labelCol = compact ? "w-5 gap-[1px]" : "w-7 gap-[2px]";
  const headH = compact ? "h-3" : "h-4";
  const rowLb = compact
    ? "min-h-0 flex-1 items-center text-[6px] leading-none text-slate-500"
    : "min-h-0 flex-1 items-center text-[7px] leading-none text-slate-500";
  const weekHd = compact
    ? "flex h-3 shrink-0 items-center justify-center truncate text-[6px] leading-none text-slate-500"
    : "flex h-4 shrink-0 items-center justify-center truncate text-[7px] leading-none text-slate-500";
  const gapMain = compact ? "gap-1.5" : "gap-2";
  const gapCells = compact ? "gap-[1px]" : "gap-[2px]";
  const legend = compact
    ? "flex shrink-0 items-center justify-center gap-1 border-t border-white/5 py-1 text-[7px] text-slate-600"
    : "flex shrink-0 items-center justify-center gap-1.5 border-t border-white/5 py-1.5 text-[8px] text-slate-600";

  return (
    <div className={outer}>
      <div className={`flex min-h-0 flex-1 ${gapMain} overflow-hidden`}>
        <div className={`flex shrink-0 flex-col ${labelCol}`}>
          <div className={`${headH} shrink-0`} aria-hidden />
          {ROW_LABELS.map((lb) => (
            <div key={lb} className={`flex ${rowLb}`}>
              {lb}
            </div>
          ))}
        </div>
        <div className={`flex min-h-0 min-w-0 flex-1 ${gapCells} overflow-hidden`}>
          {grid.map((col, ci) => (
            <div key={ci} className={`flex min-h-0 min-w-0 flex-1 flex-col ${gapCells}`}>
              <div className={weekHd}>
                {weekStarts[ci] ? weekStarts[ci].slice(5) : ""}
              </div>
              <div className={`flex min-h-0 flex-1 flex-col ${gapCells}`}>
                {col.map((cell, ri) => {
                  if (!cell) {
                    return (
                      <div
                        key={`e-${ci}-${ri}`}
                        className="min-h-0 flex-1 rounded-[1.5px] bg-transparent"
                      />
                    );
                  }
                  const total =
                    cell.chat + cell.memories + cell.journal + cell.community;
                  const level = Math.min(4, Math.ceil((total / maxTotal) * 4));
                  const bg =
                    total === 0
                      ? "bg-slate-800/60"
                      : level === 1
                        ? "bg-rose-900/55"
                        : level === 2
                          ? "bg-rose-700/55"
                          : level === 3
                            ? "bg-rose-500/60"
                            : "bg-rose-300/70";
                  return (
                    <div
                      key={cell.date}
                      title={`${cell.date}\nchat ${cell.chat} · memories ${cell.memories} · journal ${cell.journal}`}
                      className={`min-h-0 flex-1 rounded-[1.5px] sm:rounded-[2px] ${bg}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={legend}>
        <span>Less</span>
        <div className={`flex ${compact ? "gap-px" : "gap-0.5"}`}>
          {[0, 1, 2, 3, 4].map((lv) => (
            <div
              key={lv}
              className={`${compact ? "h-1.5 w-1.5" : "h-2 w-2"} rounded-[2px] ${
                lv === 0
                  ? "bg-slate-800/60"
                  : lv === 1
                    ? "bg-rose-900/55"
                    : lv === 2
                      ? "bg-rose-700/55"
                      : lv === 3
                        ? "bg-rose-500/60"
                        : "bg-rose-300/70"
              }`}
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
