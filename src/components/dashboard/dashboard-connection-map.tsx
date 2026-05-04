/**
 * Connection map: pins for memories, journal, and chats with rose thread edges from the API graph.
 * Layout is deterministic scatter from node keys (stable rerenders).
 */
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  DashboardConnectionMap,
  DashboardDetectiveEdge,
  DashboardDetectiveNode,
} from "@/types/api";

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Pseudo-random scatter in 0–100 space with minimum spacing between pins. */
function scatterLayout(nodes: DashboardDetectiveNode[]): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const placed: { x: number; y: number }[] = [];
  const sorted = [...nodes].sort((a, b) => a.key.localeCompare(b.key));
  const minD2 = 7 * 7;

  for (const n of sorted) {
    let placedHere: { x: number; y: number } | null = null;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const h = hash32(`${n.key}|${attempt}`);
      const x = 10 + (h % 820) / 11.36;
      const y = 8 + ((h >>> 12) % 780) / 10.5;
      const ok = placed.every((p) => {
        const dx = p.x - x;
        const dy = p.y - y;
        return dx * dx + dy * dy >= minD2;
      });
      if (ok) {
        placedHere = { x, y };
        break;
      }
    }
    if (!placedHere) {
      const i = placed.length;
      placedHere = {
        x: 14 + (i % 7) * 11.5 + (i % 3) * 0.8,
        y: 14 + Math.floor(i / 7) * 13 + ((i * 7) % 5),
      };
    }
    placed.push(placedHere);
    out.set(n.key, placedHere);
  }
  return out;
}

function pinTiltDeg(key: string): number {
  const h = hash32(`tilt|${key}`);
  return (h % 11) - 5;
}

function kindLabel(k: DashboardDetectiveNode["kind"]): string {
  switch (k) {
    case "MEMORY":
      return "Memory";
    case "JOURNAL":
      return "Journal";
    case "CHAT":
      return "Chat";
    default:
      return "";
  }
}

/** Small color chip on each pin. */
function kindMarkClass(k: DashboardDetectiveNode["kind"]): string {
  switch (k) {
    case "MEMORY":
      return "bg-amber-500 ring-1 ring-amber-900/40";
    case "JOURNAL":
      return "bg-violet-500 ring-1 ring-violet-950/40";
    case "CHAT":
      return "bg-sky-500 ring-1 ring-sky-950/40";
    default:
      return "bg-slate-500 ring-1 ring-black/30";
  }
}

function edgeKey(e: DashboardDetectiveEdge, i: number): string {
  return `${e.fromKey}-${e.toKey}-${e.thread}-${i}`;
}

export function DashboardConnectionMapView({
  data,
}: {
  data: DashboardConnectionMap | undefined;
}) {
  const nodes = useMemo(() => data?.nodes ?? [], [data?.nodes]);
  const edges = data?.edges ?? [];
  const hasPins = nodes.length > 0;
  const layoutCoords = useMemo(() => scatterLayout(nodes), [nodes]);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const hovered = hoverKey ? nodes.find((n) => n.key === hoverKey) : null;

  return (
    <div className="w-full overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] shadow-inner shadow-white/5">
      <div className="relative w-full px-2 pb-2 pt-2 sm:px-3 sm:pb-3 sm:pt-3">
        <div
          className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/80 shadow-[0_4px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.04)] ring-1 ring-rose-500/10"
          style={{
            backgroundColor: "rgb(2 6 23 / 0.92)",
            backgroundImage: `radial-gradient(circle at 18% 22%, rgba(244,114,182,0.09) 0, transparent 1.2px),
              radial-gradient(circle at 72% 55%, rgba(167,139,250,0.07) 0, transparent 1px),
              radial-gradient(circle at 40% 80%, rgba(244,114,182,0.05) 0, transparent 1px),
              radial-gradient(circle at 88% 12%, rgba(56,189,248,0.06) 0, transparent 1.4px),
              linear-gradient(165deg, rgba(244,63,94,0.06), transparent 42%, rgba(139,92,246,0.05))`,
            backgroundSize: "7px 8px, 11px 9px, 9px 11px, 13px 7px, 100% 100%",
          }}
        >
          <div className="pointer-events-none absolute inset-0 rounded-[2px] ring-1 ring-inset ring-white/[0.06]" />

          {hasPins ? (
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)]"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden
            >
              {edges.map((e, i) => {
                const a = layoutCoords.get(e.fromKey);
                const b = layoutCoords.get(e.toKey);
                if (!a || !b) return null;
                const dash = e.thread === "same_day" ? "1.2 2.2" : undefined;
                const opacity = e.thread === "same_day" ? 0.55 : 0.88;
                return (
                  <line
                    key={edgeKey(e, i)}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#fb7185"
                    strokeWidth={0.28}
                    strokeOpacity={opacity}
                    strokeDasharray={dash}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
          ) : null}

          {!hasPins ? (
            <div className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 bg-slate-950/35 px-4 text-center backdrop-blur-[2px]">
              <p className="max-w-[18rem] text-xs leading-relaxed text-slate-300">
                No pins yet — add a memory, a journal line, or a chat, then refresh to see them
                here.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link
                  href="/memories/new"
                  className="rounded-lg border border-white/15 bg-slate-950/60 px-3 py-1.5 text-[10px] font-medium text-rose-200/95 transition hover:border-rose-400/40 hover:bg-slate-900/80"
                >
                  New memory
                </Link>
                <Link
                  href="/journal/new"
                  className="rounded-lg border border-white/15 bg-slate-950/60 px-3 py-1.5 text-[10px] font-medium text-violet-200/95 transition hover:border-violet-400/40 hover:bg-slate-900/80"
                >
                  New journal
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-lg border border-white/15 bg-slate-950/60 px-3 py-1.5 text-[10px] font-medium text-sky-200/95 transition hover:border-sky-400/40 hover:bg-slate-900/80"
                >
                  Start chat
                </Link>
              </div>
            </div>
          ) : null}

          <div className={`absolute inset-2 ${!hasPins ? "pointer-events-none opacity-0" : ""}`}>
            {nodes.map((n) => {
              const xy = layoutCoords.get(n.key);
              if (!xy) return null;
              const tilt = pinTiltDeg(n.key);
              return (
                <Link
                  key={n.key}
                  href={n.href}
                  className="group absolute z-[3] flex w-[4.5rem] -translate-x-1/2 -translate-y-1/2 flex-col items-center outline-none sm:w-[5.25rem]"
                  style={{ left: `${xy.x}%`, top: `${xy.y}%` }}
                  onMouseEnter={() => setHoverKey(n.key)}
                  onMouseLeave={() => setHoverKey(null)}
                  onFocus={() => setHoverKey(n.key)}
                  onBlur={() => setHoverKey(null)}
                >
                  <span
                    className="pointer-events-none absolute -top-1.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.55)] ring-1 ring-rose-200/40"
                    aria-hidden
                  />
                  <span
                    className="relative mt-1 w-full rounded-md border border-white/12 bg-white/[0.07] px-1.5 py-1.5 shadow-[2px_3px_0_rgba(0,0,0,0.35)] backdrop-blur-sm transition group-hover:-translate-y-0.5 group-hover:border-rose-400/25 group-hover:bg-white/[0.1] group-hover:shadow-[3px_5px_0_rgba(0,0,0,0.4)] group-focus-visible:ring-2 group-focus-visible:ring-rose-400/45"
                    style={{ transform: `rotate(${tilt}deg)` }}
                  >
                    <span
                      className={`mx-auto mb-1 flex h-2 w-2 shrink-0 rounded-full ${kindMarkClass(n.kind)}`}
                    />
                    <span className="block text-center text-[7px] font-semibold leading-tight text-rose-50/95 line-clamp-3 sm:text-[8px]">
                      {n.label}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {hasPins && hovered ? (
          <div className="pointer-events-none absolute bottom-1 left-1/2 z-[4] w-[min(100%,20rem)] -translate-x-1/2 rounded-lg border border-white/10 bg-slate-950/95 px-3 py-2 text-[11px] shadow-lg backdrop-blur-sm">
            <p className="font-semibold text-slate-100">
              {kindLabel(hovered.kind)}
              {hovered.sublabel ? (
                <span className="font-normal text-slate-400"> · {hovered.sublabel}</span>
              ) : null}
            </p>
            <p className="mt-0.5 text-slate-400">
              {new Date(hovered.at).toLocaleString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
            <p className="mt-1 text-[10px] leading-snug text-slate-500">
              Click to open — hover other dots to compare moments along your thread.
            </p>
          </div>
        ) : (
          <p className="pointer-events-none absolute bottom-3 left-1/2 z-[4] w-[min(100%,20rem)] -translate-x-1/2 text-center text-[10px] text-slate-600">
            Hover a glow dot for details · click to jump to that memory, journal entry, or chat.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-amber-900/25 px-4 py-2.5 text-[10px] text-amber-200/65">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(251,191,36,0.5)]" />{" "}
          Memory
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-violet-500 shadow-[0_0_8px_rgba(167,139,250,0.45)]" />{" "}
          Journal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(56,189,248,0.45)]" />{" "}
          Chat
        </span>
        <span className="text-slate-500">|</span>
        <span>Solid link ≈ within 48h</span>
        <span className="text-slate-500">·</span>
        <span>Dashed = same UTC calendar day</span>
      </div>
    </div>
  );
}
