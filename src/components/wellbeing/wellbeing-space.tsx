/**
 * Wellbeing — calm hub built on the unified --es-* design tokens.
 *
 * Tabs: Today · Vent · Progress · Crisis. No emojis; clean line iconography.
 * Endpoints used:
 *   GET  /v1/wellbeing/crisis-resources
 *   GET  /v1/wellbeing/progress/mood-transition
 *   GET  /v1/wellbeing/progress/concern-keywords
 *   GET  /v1/wellbeing/progress/mood-frequency
 *   POST /v1/wellbeing/vent
 */
"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type {
  CrisisResourcesResponse,
  MoodFrequencyBucket,
  MoodTransitionPoint,
} from "@/types/api";

type KeywordRow = { label: string; count: number };

type Tab = "today" | "vent" | "progress" | "crisis";
const TABS: { key: Tab; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "vent", label: "Vent" },
  { key: "progress", label: "Progress" },
  { key: "crisis", label: "Crisis" },
];

const VENT_MAX = 8000;
const VENT_PROMPTS = [
  "Today felt heavy because…",
  "I'm proud I…",
  "Something I can't say out loud…",
  "I need permission to…",
];

// ---------- icons ----------
function Ic({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
const I_HEART = "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z";
const I_LEAF = "M11 20A7 7 0 014 13c0-7 9-11 16-11 0 7-4 16-11 16zM4 13s4 0 7 3";
const I_MOON = "M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z";
const I_BOOK = "M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z";
const I_CHART = "M3 3v18h18 M7 14l4-4 4 4 5-6";
const I_SHIELD = "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z";
const I_WIND = "M9.6 5a3 3 0 113 4H2 M12.6 19a3 3 0 103-4H2 M17.5 11a3 3 0 113 3H2";
const I_SEND = "M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z";
const I_PHONE = "M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.13 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.37 1.9.72 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0122 16.92z";

// ---------- breath ring (no images, just SVG circle anim) ----------
const PHASES = [
  { label: "Breathe in", seconds: 4, hint: "Through your nose, gently." },
  { label: "Hold",        seconds: 2, hint: "Soft shoulders." },
  { label: "Breathe out", seconds: 6, hint: "Let the jaw unclench." },
] as const;
const CYCLE = PHASES[0].seconds + PHASES[1].seconds + PHASES[2].seconds;

function BreathRing() {
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const { remain, cycles, progress, phase } = useMemo(() => {
    const tInCycle = tick % CYCLE;
    let start = 0;
    for (let i = 0; i < PHASES.length; i++) {
      const len = PHASES[i].seconds;
      if (tInCycle < start + len) {
        const elapsed = tInCycle - start;
        return {
          remain: Math.max(1, len - elapsed),
          cycles: Math.floor(tick / CYCLE),
          progress: len > 0 ? Math.min(1, elapsed / len) : 0,
          phase: PHASES[i],
        };
      }
      start += len;
    }
    return { remain: 4, cycles: 0, progress: 0, phase: PHASES[0] };
  }, [tick]);

  return (
    <div className="es-card-strong rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
          <Ic d={I_WIND} size={16} />
          <h3 className="text-sm font-semibold tracking-wide">Grounding</h3>
        </div>
        <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
          Cycles {cycles}
        </span>
      </div>
      <p className="mt-1 text-xs text-[var(--es-text-muted)]">
        4-2-6 box breathing — runs locally, nothing sent to the server.
      </p>
      <div className="mt-5 flex flex-col items-center">
        <div
          className="relative grid h-40 w-40 place-items-center rounded-full"
          style={{
            background: `conic-gradient(from -90deg, var(--es-brand-2) ${progress * 360}deg, rgba(255,255,255,0.06) 0deg)`,
            boxShadow: "var(--es-brand-glow)",
          }}
        >
          <div className="absolute inset-2 grid place-items-center rounded-full bg-[var(--es-bg)] text-center">
            <p className="text-3xl font-light tabular-nums text-[var(--es-text)]">{remain}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
              {phase.label}
            </p>
          </div>
        </div>
        <p className="mt-3 max-w-xs text-center text-[11px] text-[var(--es-text-muted)]">{phase.hint}</p>
        <button
          type="button"
          onClick={() => {
            if (running) { setRunning(false); setTick(0); }
            else { setTick(0); setRunning(true); }
          }}
          className="es-btn-brand mt-5 rounded-full px-6 py-2 text-sm font-semibold"
        >
          {running ? "Stop" : "Start"}
        </button>
      </div>
    </div>
  );
}

// ---------- mood line chart (SVG) ----------
function MoodLine({ points }: { points: MoodTransitionPoint[] }) {
  const w = 520, h = 168;
  const pad = { t: 18, r: 14, b: 32, l: 38 };
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;
  const valid = points.filter((p) => p.avgMood != null && Number.isFinite(p.avgMood));
  const validCount = valid.length;

  const chart = useMemo(() => {
    if (valid.length === 0) {
      return { path: "", circles: [], yTicks: [2, 5, 8] as number[], yAt: (_: number) => pad.t + innerH / 2 };
    }
    const n = valid.length;
    const xs = valid.map((_, i) => pad.l + innerW * (n === 1 ? 0.5 : i / (n - 1)));
    const moods = valid.map((p) => p.avgMood as number);
    const minM = Math.min(...moods, 1);
    const maxM = Math.max(...moods, 10);
    const span = Math.max(0.5, maxM - minM);
    const yFor = (m: number) => pad.t + innerH * (1 - (m - minM) / span);
    const d = valid.map((p, i) => `${i === 0 ? "M" : "L"} ${xs[i].toFixed(1)} ${yFor(p.avgMood as number).toFixed(1)}`).join(" ");
    const circles = valid.map((p, i) => ({
      cx: xs[i], cy: yFor(p.avgMood as number),
      label: `${p.date}: avg ${(p.avgMood as number).toFixed(1)} (${p.entryCount} entries)`,
    }));
    const lo = Math.max(1, Math.floor(minM));
    const hi = Math.min(10, Math.ceil(maxM));
    const mid = Math.round((lo + hi) / 2);
    const yTicks = Array.from(new Set([lo, mid, hi])).sort((a, b) => a - b);
    return { path: d, circles, yTicks, yAt: yFor };
  }, [valid, innerH, innerW, pad.l, pad.t]);

  if (points.length > 0 && validCount === 0) {
    return <p className="py-6 text-center text-sm text-[var(--es-text-muted)]">Journal days exist, but none have a mood score yet.</p>;
  }
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="min-w-[320px] w-full text-[var(--es-text-muted)]" role="img" aria-label="Mood trend">
        <defs>
          <linearGradient id="moodGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--es-brand-2)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--es-brand-3)" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        {chart.yTicks.map((m) => (
          <g key={m}>
            <line x1={pad.l} x2={w - pad.r} y1={chart.yAt(m)} y2={chart.yAt(m)} stroke="currentColor" strokeOpacity={0.12} />
            <text x={4} y={chart.yAt(m) + 4} fill="currentColor" fontSize="10" opacity={0.55}>{m}</text>
          </g>
        ))}
        {chart.path ? (
          <>
            <path d={chart.path} fill="none" stroke="url(#moodGrad)" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
            {chart.circles.map((c, i) => (
              <circle key={i} cx={c.cx} cy={c.cy} r={5} className="fill-white stroke-[var(--es-bg)]" strokeWidth={2}>
                <title>{c.label}</title>
              </circle>
            ))}
          </>
        ) : null}
      </svg>
    </div>
  );
}

function FrequencyBars({ rows }: { rows: MoodFrequencyBucket[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="grid grid-cols-5 items-end gap-2">
      {rows.map((r) => (
        <div key={r.bucket} className="flex flex-col items-center gap-1">
          <div className="flex h-32 w-full items-end">
            <div
              className="w-full rounded-t-md"
              style={{
                height: `${(r.count / max) * 100}%`,
                background: "linear-gradient(180deg, var(--es-brand-2), var(--es-brand-3))",
                opacity: r.count > 0 ? 1 : 0.25,
                minHeight: r.count > 0 ? 6 : 4,
              }}
              title={`${r.bucket}: ${r.count}`}
            />
          </div>
          <p className="text-[10px] uppercase tracking-wide text-[var(--es-text-muted)]">{r.bucket}</p>
          <p className="text-xs font-semibold text-[var(--es-text)]">{r.count}</p>
        </div>
      ))}
    </div>
  );
}

function KeywordChips({ rows }: { rows: KeywordRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-[var(--es-text-muted)]">No recurring keywords yet — write a few journal entries to see patterns.</p>;
  }
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="flex flex-wrap gap-2">
      {rows.map((k) => {
        const t = k.count / max;
        return (
          <li key={k.label} className="rounded-full border border-[var(--es-border)] bg-white/5 px-3 py-1 text-xs text-[var(--es-text-soft)]"
              style={{ fontSize: `${(0.85 + t * 0.45) * 12}px`, opacity: 0.55 + t * 0.45 }}>
            {k.label} <span className="ml-1 text-[10px] text-[var(--es-text-muted)]">{k.count}</span>
          </li>
        );
      })}
    </ul>
  );
}

// ---------- panels ----------
function TodayPanel({ uid }: { uid: string | null }) {
  const trend = useQuery({
    queryKey: ["wb-mood-trans", uid],
    queryFn: () => apiJson<MoodTransitionPoint[]>("/wellbeing/progress/mood-transition", { method: "GET" }),
    enabled: !!uid,
  });
  const last = trend.data?.[trend.data.length - 1];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
      <div className="space-y-4">
        <div className="es-card-strong rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
            <Ic d={I_LEAF} size={16} />
            <h3 className="text-sm font-semibold tracking-wide">How are you, today?</h3>
          </div>
          <p className="mt-1 text-sm text-[var(--es-text-soft)]">
            Three small invitations. Pick one, skip the rest. There's no wrong way.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            <li>
              <Link href="/journal/new" className="es-card flex flex-col gap-1 rounded-xl p-3 text-sm text-[var(--es-text)] hover:border-[var(--es-border-accent)]">
                <span className="text-[var(--es-text-soft)]"><Ic d={I_BOOK} size={16} /></span>
                <span className="font-medium">Write 3 lines</span>
                <span className="text-[11px] text-[var(--es-text-muted)]">Open a new journal entry.</span>
              </Link>
            </li>
            <li>
              <Link href="/wellbeing?tab=vent" className="es-card flex flex-col gap-1 rounded-xl p-3 text-sm text-[var(--es-text)] hover:border-[var(--es-border-accent)]">
                <span className="text-[var(--es-text-soft)]"><Ic d={I_HEART} size={16} /></span>
                <span className="font-medium">Vent for 60 sec</span>
                <span className="text-[11px] text-[var(--es-text-muted)]">Ephemeral — nothing saved.</span>
              </Link>
            </li>
            <li>
              <Link href="/wellbeing?tab=crisis" className="es-card flex flex-col gap-1 rounded-xl p-3 text-sm text-[var(--es-text)] hover:border-[var(--es-border-accent)]">
                <span className="text-[var(--es-text-soft)]"><Ic d={I_PHONE} size={16} /></span>
                <span className="font-medium">Reach out</span>
                <span className="text-[11px] text-[var(--es-text-muted)]">India helplines.</span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="es-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
            <Ic d={I_CHART} size={16} />
            <h3 className="text-sm font-semibold tracking-wide">Mood — last 14 days</h3>
          </div>
          <div className="mt-3">
            {trend.isLoading ? (
              <div className="h-40 animate-pulse rounded-xl bg-white/5" />
            ) : trend.data && trend.data.length > 0 ? (
              <MoodLine points={trend.data} />
            ) : (
              <p className="text-sm text-[var(--es-text-muted)]">Add a few journal entries to see your trend.</p>
            )}
          </div>
          {last?.avgMood != null ? (
            <p className="mt-2 text-xs text-[var(--es-text-muted)]">
              Latest day: <span className="text-[var(--es-text)]">{last.date}</span> · avg mood {last.avgMood.toFixed(1)} · {last.entryCount} entries
            </p>
          ) : null}
        </div>
      </div>
      <BreathRing />
    </div>
  );
}

function VentPanel({ uid }: { uid: string | null }) {
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const m = useMutation({
    mutationFn: () =>
      apiJson<{ reply: string }>("/wellbeing/vent", { method: "POST", body: JSON.stringify({ message: draft.trim() }) }),
    onSuccess: (res) => { setReply(res.reply); setDraft(""); setError(null); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not send."),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="es-card-strong rounded-2xl p-5">
        <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
          <Ic d={I_HEART} size={16} />
          <h3 className="text-sm font-semibold tracking-wide">Vent</h3>
        </div>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Anything you write here is processed once and not saved to your account. The reply is supportive — not therapy.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {VENT_PROMPTS.map((p) => (
            <button key={p} type="button" onClick={() => setDraft((d) => d ? `${d}\n${p} ` : `${p} `)}
                    className="es-btn-ghost rounded-full px-3 py-1 text-[11px] font-medium">
              {p}
            </button>
          ))}
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={6}
          maxLength={VENT_MAX}
          placeholder="Pour it out — typos and all."
          className="mt-3 w-full resize-y rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm leading-relaxed text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
        />
        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--es-text-muted)]">
          <span>{draft.length}/{VENT_MAX}</span>
          <button
            type="button"
            disabled={!draft.trim() || m.isPending || !uid}
            onClick={() => m.mutate()}
            className="es-btn-brand inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <Ic d={I_SEND} size={14} />
            {m.isPending ? "Sending…" : "Send to vent"}
          </button>
        </div>
        {error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}
      </div>

      {reply ? (
        <div className="es-card rounded-2xl p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">Reflection</p>
          <p className="mt-2 whitespace-pre-wrap text-[14.5px] leading-relaxed text-[var(--es-text-soft)]">{reply}</p>
          <p className="mt-3 text-[11px] text-[var(--es-text-faint)]">
            Not stored. Refresh the page and it's gone.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function ProgressPanel({ uid }: { uid: string | null }) {
  const trend = useQuery({
    queryKey: ["wb-mood-trans", uid],
    queryFn: () => apiJson<MoodTransitionPoint[]>("/wellbeing/progress/mood-transition", { method: "GET" }),
    enabled: !!uid,
  });
  const freq = useQuery({
    queryKey: ["wb-mood-freq", uid],
    queryFn: () => apiJson<MoodFrequencyBucket[]>("/wellbeing/progress/mood-frequency", { method: "GET" }),
    enabled: !!uid,
  });
  const kw = useQuery({
    queryKey: ["wb-keywords", uid],
    queryFn: () => apiJson<KeywordRow[]>("/wellbeing/progress/concern-keywords", { method: "GET" }),
    enabled: !!uid,
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="es-card-strong rounded-2xl p-5">
        <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
          <Ic d={I_CHART} size={16} />
          <h3 className="text-sm font-semibold tracking-wide">Mood transition</h3>
        </div>
        <p className="mt-1 text-xs text-[var(--es-text-muted)]">Average mood per journal day, last 14.</p>
        <div className="mt-3">
          {trend.isLoading ? <div className="h-40 animate-pulse rounded-xl bg-white/5" /> :
           trend.data && trend.data.length > 0 ? <MoodLine points={trend.data} /> :
           <p className="text-sm text-[var(--es-text-muted)]">Not enough data yet.</p>}
        </div>
      </div>

      <div className="es-card-strong rounded-2xl p-5">
        <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
          <Ic d={I_LEAF} size={16} />
          <h3 className="text-sm font-semibold tracking-wide">Mood frequency</h3>
        </div>
        <p className="mt-1 text-xs text-[var(--es-text-muted)]">How often each band shows up in your journal.</p>
        <div className="mt-4">
          {freq.isLoading ? <div className="h-32 animate-pulse rounded-xl bg-white/5" /> :
           freq.data && freq.data.length > 0 ? <FrequencyBars rows={freq.data} /> :
           <p className="text-sm text-[var(--es-text-muted)]">Not enough data yet.</p>}
        </div>
      </div>

      <div className="es-card-strong col-span-full rounded-2xl p-5">
        <div className="flex items-center gap-2 text-[var(--es-text-soft)]">
          <Ic d={I_BOOK} size={16} />
          <h3 className="text-sm font-semibold tracking-wide">Recurring concerns</h3>
        </div>
        <p className="mt-1 text-xs text-[var(--es-text-muted)]">Keywords surfacing across journal & memories. A list, not a diagnosis.</p>
        <div className="mt-4">
          {kw.isLoading ? <div className="h-12 animate-pulse rounded-xl bg-white/5" /> : <KeywordChips rows={kw.data ?? []} />}
        </div>
      </div>
    </div>
  );
}

function CrisisPanel() {
  const cr = useQuery({
    queryKey: ["wb-crisis"],
    queryFn: () => apiJson<CrisisResourcesResponse>("/wellbeing/crisis-resources", { method: "GET" }),
  });
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-2xl border border-amber-500/30 bg-amber-950/30 p-5 text-sm text-amber-50">
        <div className="flex items-center gap-2">
          <Ic d={I_SHIELD} size={16} />
          <p className="font-semibold">If you or someone may be in immediate danger</p>
        </div>
        <p className="mt-1 text-amber-100/85">
          Dial <strong className="text-white">112</strong> (universal emergency in India) or go to the nearest hospital. EchoSoul is not a crisis service.
        </p>
      </div>

      {cr.isLoading ? <div className="h-32 animate-pulse rounded-2xl bg-white/5" /> : null}
      {cr.data?.regions.map((region) => (
        <section key={region.code} className="es-card-strong rounded-2xl p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">{region.label}</p>
          <ul className="mt-2 space-y-2">
            {region.hotlines.map((h) => (
              <li key={`${region.code}-${h.name}`} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-semibold text-[var(--es-text)]">{h.name}</span>
                {h.phone ? <a href={`tel:${h.phone.replace(/[^+\d]/g,'')}`} className="es-text-gradient text-sm font-semibold">{h.phone}</a> : null}
                {h.url ? <a href={h.url} target="_blank" rel="noopener noreferrer" className="text-rose-300 hover:underline">website ↗</a> : null}
                {h.detail ? <span className="text-xs text-[var(--es-text-muted)]">{h.detail}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="es-card rounded-2xl p-4 text-sm text-[var(--es-text-muted)]">
        <p className="font-medium text-[var(--es-text)]">In-app help</p>
        <p className="mt-1">
          When a chat message matches simple risk phrases, EchoSoul shows a non-clinical banner with a link to this page. That is not real-time crisis detection — contact emergency services if you're in danger.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/resources" className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium">More resources</Link>
          <Link href="/chat" className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium">Back to chat</Link>
        </div>
      </div>
    </div>
  );
}

// ---------- shell ----------
export function WellbeingSpace() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [tab, setTab] = useState<Tab>("today");

  // pick up ?tab=
  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && TABS.some((x) => x.key === t)) setTab(t as Tab);
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      <header>
        <Link href="/dashboard" className="text-xs text-[var(--es-text-muted)] hover:text-rose-300">← Home</Link>
        <p className="mt-3 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">WELLBEING</p>
        <h1 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">A quiet room you can step into</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--es-text-soft)]">
          Nothing here replaces care from a professional. Use what helps; ignore what doesn't.
        </p>
      </header>

      <nav className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    tab === t.key ? "es-btn-brand text-white"
                    : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
                  }`}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="es-fade-up">
        {tab === "today" ? <TodayPanel uid={uid} /> : null}
        {tab === "vent" ? <VentPanel uid={uid} /> : null}
        {tab === "progress" ? <ProgressPanel uid={uid} /> : null}
        {tab === "crisis" ? <CrisisPanel /> : null}
      </div>
    </div>
  );
}
