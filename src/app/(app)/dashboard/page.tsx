"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UpgradeButton } from "@/components/pricing/upgrade-button";
import { Suspense, useEffect, useMemo, useState } from "react";
import { TrustStrip, PREMIUM_SOFT_PITCH } from "@/components/trust-strip";
import { DashboardActivityHeatmap } from "@/components/dashboard/dashboard-activity-heatmap";
import { DashboardConnectionMapView } from "@/components/dashboard/dashboard-connection-map";
import { DashboardConversationsPeek } from "@/components/dashboard/dashboard-conversations-peek";
import { DashboardEmotionalTone } from "@/components/dashboard/dashboard-emotional-tone";
import { DashboardExploreHub } from "@/components/dashboard/dashboard-explore-hub";
import { DashboardStatsStrip } from "@/components/dashboard/dashboard-stats-strip";
import { DashboardMemoryHighlight } from "@/components/dashboard/dashboard-memory-highlight";
import { DashboardWeeklyActivity } from "@/components/dashboard/dashboard-weekly-activity";
import { apiJson } from "@/lib/api";
import { normalizeDashboardConnectionMap } from "@/lib/dashboard-connection-map";
import { invalidateDashboardQueries } from "@/lib/dashboard-cache";
import { trackFirstChatStartedOnce } from "@/lib/analytics";
import { useAuth } from "@/contexts/auth-context";
import type {
  ConversationWithPersona,
  DashboardHeatmapDay,
  DashboardOverview,
  Persona,
  UsageSummary,
} from "@/types/api";

/** When API payload omits emotionalWeek (stale cache); not a loading state — overview is already shown. */
const DASHBOARD_EMOTIONAL_WEEK_FALLBACK: DashboardOverview["emotionalWeek"] = {
  toneSummary:
    "Tone scores come from chat lines you send (not from memories). Open a chat, send a message, then refresh — daily bars appear once lines are scored that UTC day.",
  userMessagesTotal: 0,
  userMessagesScored: 0,
  avgSentiment: null,
  positiveCount: 0,
  neutralCount: 0,
  negativeCount: 0,
};

const DASHBOARD_STATS_FALLBACK: DashboardOverview["stats"] = {
  conversationCount: 0,
  memoryCount: 0,
  journalCount: 0,
  messageCount: 0,
};

function formatQueryError(prefix: string, err: unknown): string {
  const detail =
    err instanceof Error ? err.message : typeof err === "string" ? err : "Unknown error";
  return `${prefix} ${detail}`;
}

/** Reuse prior query data only when the Firebase uid in the key matches (avoid wrong-user flash). */
function sameUidPlaceholderData<T>(uid: string | null) {
  return (previousData: T | undefined, previousQuery: { queryKey?: readonly unknown[] } | undefined) => {
    const prevUid = previousQuery?.queryKey?.[1];
    if (!uid || prevUid !== uid) return undefined;
    return previousData;
  };
}

function DashboardContent() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const uid = user?.uid ?? null;
  const [personaId, setPersonaId] = useState("");
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [dismissWelcome, setDismissWelcome] = useState(false);

  const showWelcomeBanner =
    !dismissWelcome && searchParams.get("welcome") === "1";

  useEffect(() => {
    if (showWelcomeBanner) {
      const t = window.setTimeout(() => setDismissWelcome(true), 12_000);
      return () => window.clearTimeout(t);
    }
  }, [showWelcomeBanner]);

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 45_000,
    refetchOnWindowFocus: false,
  });

  const overviewQuery = useQuery({
    queryKey: ["dashboard-overview", uid],
    queryFn: () =>
      apiJson<DashboardOverview>("/dashboard/overview", { method: "GET" }),
    enabled: !!uid,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  const personaOptions = useMemo(
    () => personasQuery.data ?? [],
    [personasQuery.data],
  );

  const hasPersonas = personaOptions.length > 0;
  const personasReady = !personasQuery.isLoading && !personasQuery.isError;

  useEffect(() => {
    setPersonaId("");
  }, [uid]);

  /** Pre-select first persona so “Open chat” works without an extra click. */
  useEffect(() => {
    if (personaId || personaOptions.length === 0) return;
    setPersonaId(personaOptions[0].id);
  }, [personaId, personaOptions]);

  const usageQuery = useQuery({
    queryKey: ["usage-summary", uid],
    queryFn: () => apiJson<UsageSummary>("/usage/summary", { method: "GET" }),
    enabled: !!uid,
    staleTime: 90_000,
    refetchOnWindowFocus: false,
  });

  const connectionMapQuery = useQuery({
    queryKey: ["dashboard-connection-map", uid],
    queryFn: async () => {
      const raw = await apiJson<unknown>("/dashboard/connection-map", {
        method: "GET",
      });
      return normalizeDashboardConnectionMap(raw);
    },
    enabled: !!uid,
    /** Inherit global staleTime (30s in providers); do not use 0 here — it refetches every mount and
     * doubles /dashboard/connection-map in React Strict Mode dev. */
    refetchOnWindowFocus: false,
    retry: 2,
    retryDelay: (i) => Math.min(1500 * 2 ** i, 8000),
  });

  const heatmapQuery = useQuery({
    queryKey: ["dashboard-heatmap", uid],
    queryFn: async () => {
      const data = await apiJson<DashboardHeatmapDay[]>(
        "/dashboard/activity-heatmap",
        { method: "GET" },
      );
      return Array.isArray(data) ? data : [];
    },
    enabled: !!uid,
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: 2,
    retryDelay: (i) => Math.min(1500 * 2 ** i, 8000),
    placeholderData: sameUidPlaceholderData(uid),
  });

  async function createConversation(e: React.FormEvent) {
    e.preventDefault();
    if (!uid || !personaId) return;
    setCreateError(null);
    setCreating(true);
    try {
      const body: { personaId: string; title?: string } = { personaId };
      const t = title.trim();
      if (t) body.title = t;
      const conv = await apiJson<ConversationWithPersona>("/conversations", {
        method: "POST",
        body: JSON.stringify(body),
      });
      trackFirstChatStartedOnce();
      invalidateDashboardQueries(qc);
      void qc.invalidateQueries({ queryKey: ["conversations"] });
      router.push(`/chat/${conv.id}`);
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Could not start chat.",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--es-text)]">
          {overviewQuery.data?.greetingName
            ? `Welcome back, ${overviewQuery.data.greetingName}`
            : "Your space"}
        </h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--es-text-soft)]">
          Pick up where you left off, or begin something gentle and new.
        </p>
        {hasPersonas && personasReady ? (
          <TrustStrip compact className="mt-5 max-w-2xl" />
        ) : null}
      </header>

      {overviewQuery.isError ? (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-950/25 px-4 py-4 text-sm text-rose-100/95">
          <p className="font-medium text-[var(--es-text)]">We couldn&apos;t load your insights</p>
          <p className="mt-1 text-xs leading-relaxed text-rose-100/80">
            {overviewQuery.error instanceof Error
              ? overviewQuery.error.message
              : "Unknown error"}
          </p>
          <button
            type="button"
            onClick={() => void overviewQuery.refetch()}
            className="mt-3 rounded-xl border border-rose-400/40 px-4 py-2 text-xs font-medium text-rose-100 transition hover:bg-rose-500/15"
          >
            Try again
          </button>
        </div>
      ) : null}

      {overviewQuery.data ? (
        <div className="space-y-8">
          <DashboardStatsStrip
            stats={{
              ...DASHBOARD_STATS_FALLBACK,
              ...(overviewQuery.data.stats && typeof overviewQuery.data.stats === "object"
                ? overviewQuery.data.stats
                : {}),
            }}
          />
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 sm:col-span-2 xl:col-span-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-200/75">
              When you come back
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/memories/new"
                className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-4 text-left text-sm text-[var(--es-text)] transition hover:border-[var(--es-border-accent)]"
              >
                <span className="font-medium text-rose-100/95">Add a memory</span>
                <span className="mt-1 block text-xs font-normal text-[var(--es-text-muted)]">
                  One honest line is enough for today.
                </span>
              </Link>
              {overviewQuery.data.recentConversations?.[0] ? (
                <Link
                  href={`/chat/${overviewQuery.data.recentConversations[0].id}`}
                  className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-4 text-left text-sm text-[var(--es-text)] transition hover:border-[var(--es-border-accent)]"
                >
                  <span className="font-medium text-rose-100/95">
                    Continue a conversation
                  </span>
                  <span className="mt-1 block text-xs font-normal text-[var(--es-text-muted)]">
                    {overviewQuery.data.recentConversations[0].title?.trim() ||
                      "Last thread"} ·{" "}
                    {overviewQuery.data.recentConversations[0].personaName}
                  </span>
                </Link>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--es-border)] px-4 py-4 text-left text-sm text-[var(--es-text-soft)]">
                  <span className="font-medium text-[var(--es-text)]">Open a chat</span>
                  <span className="mt-1 block text-xs text-[var(--es-text-muted)]">
                    Scroll down — pick a persona and start when it feels right.
                  </span>
                </div>
              )}
              <Link
                href="/journal/new"
                className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-4 text-left text-sm text-[var(--es-text)] transition hover:border-[var(--es-border-accent)]"
              >
                <span className="font-medium text-rose-100/95">Reflect in journal</span>
                <span className="mt-1 block text-xs font-normal text-[var(--es-text-muted)]">
                  A few sentences can change the weight of a day.
                </span>
              </Link>
              <Link
                href="/spotify"
                className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-4 text-left text-sm text-[var(--es-text)] transition hover:border-emerald-400/35"
              >
                <span className="font-medium text-emerald-100/95">Spotify</span>
                <span className="mt-1 block text-xs font-normal text-[var(--es-text-muted)]">
                  Search, play, and save songs to persona memories.
                </span>
              </Link>
              {overviewQuery.data.lookbackMemory ? (
                <Link
                  href={`/memories/${overviewQuery.data.lookbackMemory.id}`}
                  className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-4 text-left text-sm text-[var(--es-text)] transition hover:border-violet-400/35"
                >
                  <span className="font-medium text-violet-100/95">
                    Revisit a saved memory
                  </span>
                  <span className="mt-1 line-clamp-2 block text-xs font-normal text-[var(--es-text-muted)]">
                    {overviewQuery.data.lookbackMemory.preview}
                  </span>
                </Link>
              ) : (
                <div className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-4 text-left text-xs text-[var(--es-text-muted)]">
                  <span className="font-medium text-[var(--es-text-soft)]">Look-back</span>
                  <span className="mt-1 block leading-relaxed">
                    As you save more over time, a gentle throwback will appear here.
                  </span>
                </div>
              )}
            </div>
            <p className="mt-4 border-t border-[var(--es-border)] pt-4 text-xs leading-relaxed text-[var(--es-text-soft)]">
              <span className="text-[var(--es-text-muted)]">This week&apos;s growth note: </span>
              {(overviewQuery.data.growthScoreExplanation ?? "").slice(0, 200)}
              {(overviewQuery.data.growthScoreExplanation?.length ?? 0) > 200 ? "…" : ""}
            </p>
          </div>
          <div className="rounded-3xl border border-[var(--es-border)] bg-gradient-to-br from-rose-950/50 via-slate-950/80 to-violet-950/40 p-5 sm:col-span-2 xl:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rose-200/80">
              EchoSoul pulse
            </p>
            <p className="mt-3 text-4xl font-light tracking-tight text-[var(--es-text)]">
              {Math.round(
                ((overviewQuery.data.echoSoulGrowth?.empathyScore ?? 0) +
                  (overviewQuery.data.echoSoulGrowth?.memoryDepth ?? 0) +
                  (overviewQuery.data.echoSoulGrowth?.styleConsistency ?? 0) +
                  (overviewQuery.data.echoSoulGrowth?.uniqueness ?? 0)) /
                  4,
              )}
            </p>
            <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-[var(--es-text-soft)]">
              {(overviewQuery.data.growthScoreExplanation ?? "").trim() ||
                "Keep journaling and chatting — a fuller picture will grow here."}
            </p>
          </div>
          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 backdrop-blur-sm">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Journal · Memory streak
            </p>
            <p className="mt-2 text-2xl font-semibold text-rose-100">
              {overviewQuery.data.journalStreak}{" "}
              <span className="text-base font-normal text-[var(--es-text-muted)]">/</span>{" "}
              {overviewQuery.data.memoryStreak}{" "}
              <span className="text-xs font-normal text-[var(--es-text-muted)]">days</span>
            </p>
            <p className="mt-2 text-xs text-[var(--es-text-muted)]">
              Days in a row you showed up — journal entries and saved memories.
            </p>
          </div>
          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Most mentioned
            </p>
            {overviewQuery.data.topMentionedPerson ? (
              <p className="mt-2 text-lg font-medium text-[var(--es-text)]">
                {overviewQuery.data.topMentionedPerson.name}
                <span className="ml-2 text-sm font-normal text-[var(--es-text-muted)]">
                  ×{overviewQuery.data.topMentionedPerson.count}
                </span>
              </p>
            ) : (
              <p className="mt-2 text-sm text-[var(--es-text-muted)]">
                Echo picks up names from memory text (saved people + AI insights). Re-open a
                memory and re-analyze if this stays empty.
              </p>
            )}
          </div>

          <div className="overflow-visible rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 sm:col-span-2">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Emotional tone this week
            </p>
            <DashboardEmotionalTone
              emotionalWeek={
                overviewQuery.data.emotionalWeek ?? DASHBOARD_EMOTIONAL_WEEK_FALLBACK
              }
              emotionalTrendWeek={
                Array.isArray(overviewQuery.data.emotionalTrendWeek)
                  ? overviewQuery.data.emotionalTrendWeek
                  : []
              }
            />
          </div>
          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 sm:col-span-2 xl:col-span-2">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Mood summary
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--es-text)]">
              {overviewQuery.data.moodSummary ??
                "Log a few moods in your journal this week to see a gentle pattern here."}
            </p>
          </div>

          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Recurring theme
            </p>
            {overviewQuery.data.topRecurringTopic ? (
              <p className="mt-2 text-sm font-medium text-violet-100">
                {overviewQuery.data.topRecurringTopic.label}
                <span className="block text-xs font-normal text-[var(--es-text-muted)]">
                  seen ×{overviewQuery.data.topRecurringTopic.count} in reflections or emotion
                  tags
                </span>
              </p>
            ) : (
              <p className="mt-2 text-sm text-[var(--es-text-muted)]">
                Echo tags journal entries and chats automatically; themes also come from memory
                insights. Save or edit content, then refresh if needed.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-4 xl:col-span-1">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Breakthrough moment
            </p>
            {overviewQuery.data.breakthroughMoment ? (
              <div className="mt-2">
                <p className="text-sm font-medium leading-snug text-[var(--es-text)]">
                  {overviewQuery.data.breakthroughMoment.title}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--es-text-soft)]">
                  {overviewQuery.data.breakthroughMoment.detail}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--es-text-muted)]">
                A bright journal day or warm memory will surface here.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 sm:col-span-2 xl:col-span-2">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Memory highlight
            </p>
            {overviewQuery.data.memoryHighlight ? (
              <DashboardMemoryHighlight highlight={overviewQuery.data.memoryHighlight} />
            ) : (
              <p className="mt-2 text-sm text-[var(--es-text-muted)]">
                Upload your first memory — Echo will remember with you.
              </p>
            )}
          </div>

          <div className="overflow-visible rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 sm:col-span-2">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Weekly activity
            </p>
            <div className="mt-3">
              <DashboardWeeklyActivity
                counts={
                  Array.isArray(overviewQuery.data.weeklyActivity)
                    ? overviewQuery.data.weeklyActivity
                    : []
                }
              />
            </div>
          </div>

          <div className="sm:col-span-2 xl:col-span-4">
            <DashboardExploreHub personas={personaOptions} />
          </div>
          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-5 sm:col-span-2 xl:col-span-4">
            <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              Gentle updates
            </p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {(overviewQuery.data.communityUpdates ?? []).map((u) => (
                <li
                  key={u.id}
                  className="rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-4 py-3 text-sm text-[var(--es-text-soft)]"
                >
                  <span className="font-medium text-[var(--es-text)]">{u.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed">{u.body}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
        </div>
      ) : overviewQuery.isLoading ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className={`h-36 animate-pulse rounded-3xl bg-white/5 ${
                i <= 2 ? "sm:col-span-2 xl:col-span-2" : ""
              }`}
            />
          ))}
        </section>
      ) : null}

      {uid ? (
        <section className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:mt-10">
          <div className="min-w-0 rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
                  Connection map
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--es-text-faint)]">
                  Recent memories, journal, and chats — open a note to view it; rose lines link
                  within ~48h (solid) or the same UTC day (dashed).
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void connectionMapQuery.refetch()}
                  className="text-[10px] font-medium text-[var(--es-text-soft)] underline-offset-2 hover:text-[var(--es-accent)] hover:underline"
                >
                  Refresh map
                </button>
                <Link
                  href="/memories"
                  className="text-[10px] font-medium text-rose-300/90 underline-offset-2 hover:underline"
                >
                  Explore memories →
                </Link>
              </div>
            </div>
            {connectionMapQuery.isError ? (
              <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-950/25 px-3 py-3 text-xs text-amber-100/95">
                <p>
                  {connectionMapQuery.error instanceof Error
                    ? connectionMapQuery.error.message
                    : "Could not load map."}
                </p>
                <button
                  type="button"
                  onClick={() => void connectionMapQuery.refetch()}
                  className="mt-2 rounded-lg border border-amber-400/40 px-3 py-1.5 text-[11px] font-medium text-amber-100 transition hover:bg-amber-500/15"
                >
                  Try again
                </button>
              </div>
            ) : connectionMapQuery.data === undefined ? (
              <div className="mt-4 h-72 animate-pulse rounded-xl bg-white/5" />
            ) : (
              <div className="mt-4 w-full space-y-2">
                <DashboardConnectionMapView data={connectionMapQuery.data} />
                {connectionMapQuery.isSuccess &&
                (connectionMapQuery.data?.nodes?.length ?? 0) === 0 &&
                overviewQuery.data &&
                ((overviewQuery.data.stats?.memoryCount ?? 0) > 0 ||
                  (overviewQuery.data.stats?.journalCount ?? 0) > 0 ||
                  (overviewQuery.data.stats?.conversationCount ?? 0) > 0) ? (
                  <p className="text-[10px] leading-relaxed text-amber-200/85">
                    Overview shows activity but the map still has no pins after refresh. Expected
                    either <span className="font-mono text-[var(--es-text-soft)]">nodes[]</span> or a{" "}
                    <span className="font-mono text-[var(--es-text-soft)]">memories[] + tags[]</span> graph from{" "}
                    <span className="font-mono text-[var(--es-text-soft)]">/v1/dashboard/connection-map</span>.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-4 sm:p-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
                    Activity heatmap · 28 days (UTC)
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--es-text-faint)]">
                    Chat + memories + journal per day — like a quiet contribution chart.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void heatmapQuery.refetch()}
                    className="text-[10px] font-medium text-[var(--es-text-soft)] underline-offset-2 hover:text-[var(--es-accent)] hover:underline"
                  >
                    Refresh heatmap
                  </button>
                  <Link
                    href="/journal"
                    className="text-[10px] font-medium text-rose-300/90 underline-offset-2 hover:underline"
                  >
                    Open journal →
                  </Link>
                </div>
              </div>
              {heatmapQuery.isError ? (
                <div className="mt-2 rounded-xl border border-amber-500/25 bg-amber-950/25 px-3 py-3 text-xs text-amber-100/95">
                  <p>
                    {formatQueryError("Could not load heatmap.", heatmapQuery.error)}
                  </p>
                  <button
                    type="button"
                    onClick={() => void heatmapQuery.refetch()}
                    className="mt-2 rounded-lg border border-amber-400/40 px-3 py-1.5 text-[11px] font-medium text-amber-100 transition hover:bg-amber-500/15"
                  >
                    Try again
                  </button>
                </div>
              ) : heatmapQuery.data === undefined ? (
                <div className="mt-3 h-28 animate-pulse rounded-xl bg-white/5" />
              ) : (
                <div className="mt-3 flex justify-center sm:justify-start">
                  <DashboardActivityHeatmap days={heatmapQuery.data} />
                </div>
              )}
            </div>
            <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.03] p-4 text-xs leading-relaxed text-[var(--es-text-muted)]">
              <p className="font-medium text-[var(--es-text-soft)]">Rhythm</p>
              <p className="mt-2">
                Empty squares are rest days — that counts. Pair the heatmap with a journal line or
                memory when a week feels heavy or bright.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/journal/new"
                  className="rounded-lg border border-[var(--es-border)] bg-[var(--es-surface)] px-3 py-1.5 text-[10px] font-medium text-rose-200/90 transition hover:border-[var(--es-border-accent)]"
                >
                  New journal entry
                </Link>
                <Link
                  href="/chat"
                  className="rounded-lg border border-[var(--es-border)] bg-[var(--es-surface)] px-3 py-1.5 text-[10px] font-medium text-rose-200/90 transition hover:border-[var(--es-border-accent)]"
                >
                  All chats
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {usageQuery.data && !usageQuery.data.isPremium ? (
        <div className="rounded-2xl border border-rose-400/20 bg-rose-950/20 px-4 py-3 text-sm leading-relaxed text-rose-100/90">
          <p>{PREMIUM_SOFT_PITCH}</p>
          <UpgradeButton className="mt-2 inline-flex text-xs font-medium text-rose-300 underline-offset-2 hover:underline">
            See plans — no pressure
          </UpgradeButton>
        </div>
      ) : null}

      {showWelcomeBanner ? (
        <div className="relative rounded-2xl border border-emerald-500/25 bg-emerald-950/30 px-4 py-3 pr-10 text-sm text-emerald-100/95">
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setDismissWelcome(true)}
            className="absolute right-3 top-3 rounded-lg px-1.5 text-lg leading-none text-emerald-300/80 hover:bg-white/10 hover:text-emerald-100"
          >
            ×
          </button>
          <p className="font-medium text-emerald-50">You&apos;re set.</p>
          <p className="mt-1 text-emerald-100/85">
            Start a conversation below — your words stay private between you,
            your memories, and this app.
          </p>
        </div>
      ) : null}

      {overviewQuery.data && hasPersonas ? (
        <section className="rounded-3xl border border-[var(--es-border)] bg-white/[0.03] p-6 shadow-inner shadow-white/5">
          <h2 className="text-sm font-medium uppercase tracking-wider text-rose-200/80">
            Recent chats
          </h2>
          <p className="mt-1 text-xs text-[var(--es-text-muted)]">
            A short preview — your full list lives on the Chat page.
          </p>
          <div className="mt-4">
            <DashboardConversationsPeek
              recent={
                Array.isArray(overviewQuery.data.recentConversations)
                  ? overviewQuery.data.recentConversations
                  : []
              }
            />
          </div>
        </section>
      ) : null}

      {personasReady && !hasPersonas ? (
        <section className="rounded-3xl border border-dashed border-violet-500/25 bg-violet-950/10 p-8 text-center">
          <p className="text-2xl">✦</p>
          <h2 className="mt-3 text-base font-semibold text-[var(--es-text)]">
            Create your first persona
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[var(--es-text-soft)]">
            A persona is the voice you talk to — a companion, a version of someone
            you loved, or a character that helps you think out loud.
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/personas/templates"
              className="rounded-full border border-violet-500/40 px-6 py-3 text-sm font-semibold text-violet-200 transition hover:bg-violet-950/40"
            >
              Browse templates
            </Link>
            <Link
              href="/personas/new"
              className="rounded-full bg-[var(--es-accent)] px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-90"
            >
              Create custom →
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-[var(--es-border)] bg-white/[0.03] p-6 shadow-inner shadow-white/5">
          <h2 className="text-sm font-medium uppercase tracking-wider text-rose-200/80">
            New conversation
          </h2>
          {personasQuery.isLoading ? (
            <div className="mt-4 space-y-3">
              <div className="h-10 animate-pulse rounded-xl bg-white/10" />
              <div className="h-10 animate-pulse rounded-xl bg-white/10" />
            </div>
          ) : (
            <form
              onSubmit={createConversation}
              className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end"
            >
              <label className="flex-1 text-xs text-[var(--es-text-muted)]">
                Persona
                <select
                  value={personaId}
                  onChange={(e) => setPersonaId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
                  required
                >
                  <option value="">Choose…</option>
                  {personaOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex-1 text-xs text-[var(--es-text-muted)]">
                Title{" "}
                <span className="font-normal text-[var(--es-text-faint)]">(optional)</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
                  placeholder="e.g. Evening check-in"
                />
              </label>
              <button
                type="submit"
                disabled={creating || !personaId}
                className="rounded-xl bg-rose-500/90 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose-400 disabled:opacity-40"
              >
                {creating ? "Starting…" : "Open chat"}
              </button>
            </form>
          )}
          {personasQuery.isError ? (
            <p className="mt-3 rounded-xl border border-amber-500/25 bg-amber-950/30 px-3 py-2 text-sm leading-relaxed text-amber-100/95">
              {formatQueryError("Could not load personas.", personasQuery.error)}
            </p>
          ) : null}
          {createError ? (
            <p className="mt-3 text-sm text-rose-200">{createError}</p>
          ) : null}
          <p className="mt-3 text-xs text-[var(--es-text-muted)]">
            More voices?{" "}
            <Link href="/personas/new" className="text-rose-300 hover:underline">
              Add another persona
            </Link>
          </p>
        </section>
      )}

    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-10">
          <div className="h-10 w-48 animate-pulse rounded-lg bg-white/10" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className={`h-36 animate-pulse rounded-3xl bg-white/5 ${
                  i <= 2 ? "sm:col-span-2 xl:col-span-2" : ""
                }`}
              />
            ))}
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
