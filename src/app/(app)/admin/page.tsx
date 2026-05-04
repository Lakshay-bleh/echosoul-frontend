"use client";

/**
 * Admin console — visible only to users with role=ADMIN (auto-applied to
 * jlakshay05@gmail.com on sign-in). Backend also enforces this server-side
 * (AdminGuard), so direct API calls from a non-admin will 403.
 *
 * Tabs: Bugs · Feedback · Signals (behavior summary)
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import type {
  BehaviorSummary,
  BugReport,
  PaginatedAdminFeedback,
  PaginatedBugs,
  WhoAmI,
} from "@/types/api";

type Tab = "bugs" | "feedback" | "signals";
const STATUS_OPTS: BugReport["status"][] = ["OPEN", "TRIAGED", "IN_PROGRESS", "FIXED", "WONT_FIX"];

function statusColor(s: BugReport["status"]): string {
  switch (s) {
    case "OPEN": return "bg-rose-500/15 text-rose-200 border-rose-400/30";
    case "TRIAGED": return "bg-amber-500/15 text-amber-100 border-amber-400/30";
    case "IN_PROGRESS": return "bg-sky-500/15 text-sky-100 border-sky-400/30";
    case "FIXED": return "bg-emerald-500/15 text-emerald-100 border-emerald-400/30";
    case "WONT_FIX": return "bg-slate-500/15 text-slate-200 border-slate-400/30";
  }
}

export default function AdminPage() {
  const router = useRouter();
  const me = useQuery({
    queryKey: ["whoami"],
    queryFn: () => apiJson<WhoAmI>("/users/me", { method: "GET" }),
    staleTime: 30_000,
  });

  // Client-side gate (server also enforces). Bounce non-admins to /dashboard.
  useEffect(() => {
    if (me.data && me.data.role !== "ADMIN") {
      router.replace("/dashboard");
    }
  }, [me.data, router]);

  const [tab, setTab] = useState<Tab>("bugs");
  const [statusFilter, setStatusFilter] = useState<"" | BugReport["status"]>("");

  if (me.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 py-12">
        <div className="es-card h-12 animate-pulse rounded-2xl" />
        <div className="es-card h-32 animate-pulse rounded-2xl" />
      </div>
    );
  }
  if (!me.data || me.data.role !== "ADMIN") {
    return (
      <div className="es-card mx-auto max-w-2xl rounded-2xl p-6 text-sm text-[var(--es-text-soft)]">
        This area is only visible to admins.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <header>
        <Link href="/dashboard" className="text-xs text-[var(--es-text-muted)] hover:text-rose-300">← Home</Link>
        <p className="mt-3 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">ADMIN</p>
        <h1 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">Operations console</h1>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Logged in as {me.data.email ?? me.data.displayName ?? me.data.id}.
        </p>
      </header>

      <nav className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[
          { key: "bugs", label: "Bugs" },
          { key: "feedback", label: "Feedback" },
          { key: "signals", label: "Signals" },
        ].map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key as Tab)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.key
                ? "es-btn-brand text-white"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
            }`}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "bugs" ? <BugsPanel statusFilter={statusFilter} setStatusFilter={setStatusFilter} /> : null}
      {tab === "feedback" ? <FeedbackPanel /> : null}
      {tab === "signals" ? <SignalsPanel /> : null}
    </div>
  );
}

function BugsPanel({
  statusFilter,
  setStatusFilter,
}: {
  statusFilter: "" | BugReport["status"];
  setStatusFilter: (v: "" | BugReport["status"]) => void;
}) {
  const qc = useQueryClient();
  const params = useMemo(() => {
    const sp = new URLSearchParams();
    if (statusFilter) sp.set("status", statusFilter);
    sp.set("page", "1");
    sp.set("limit", "100");
    return sp.toString();
  }, [statusFilter]);

  const list = useQuery({
    queryKey: ["admin-bugs", params],
    queryFn: () => apiJson<PaginatedBugs>(`/admin/bugs?${params}`, { method: "GET" }),
  });

  const update = useMutation({
    mutationFn: (p: { id: string; status?: BugReport["status"]; resolutionNote?: string }) =>
      apiJson<BugReport>(`/admin/bugs/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: p.status, resolutionNote: p.resolutionNote }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-bugs"] }),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | BugReport["status"])}
          className="rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-1.5 text-xs text-[var(--es-text-soft)]"
        >
          <option value="">All statuses</option>
          {STATUS_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="text-xs text-[var(--es-text-muted)]">
          {list.data ? `${list.data.total} total` : null}
        </span>
      </div>

      {list.isLoading ? (
        <div className="es-card h-24 animate-pulse rounded-2xl" />
      ) : null}

      {list.data && list.data.items.length === 0 ? (
        <div className="es-card rounded-2xl p-6 text-center text-sm text-[var(--es-text-muted)]">
          No bug reports {statusFilter ? `with status ${statusFilter}` : "yet"}.
        </div>
      ) : null}

      <ul className="space-y-2">
        {(list.data?.items ?? []).map((b) => (
          <li key={b.id} className="es-card-strong rounded-2xl p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusColor(b.status)}`}>
                    {b.status}
                  </span>
                  <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">
                    {b.severity}
                  </span>
                  {b.page ? (
                    <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">
                      {b.page}
                    </span>
                  ) : null}
                  <span className="text-[10px] text-[var(--es-text-muted)]">
                    {new Date(b.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="mt-1 truncate text-sm font-semibold text-[var(--es-text)]">
                  {b.title || b.body.split("\n")[0].slice(0, 120)}
                </h3>
                <p className="mt-0.5 text-[11px] text-[var(--es-text-muted)]">
                  {b.user?.email ?? b.user?.displayName ?? b.userId}
                </p>
                {b.body ? (
                  <pre className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[var(--es-text-soft)]">{b.body}</pre>
                ) : null}
              </div>
              <select
                value={b.status}
                disabled={update.isPending}
                onChange={(e) => update.mutate({ id: b.id, status: e.target.value as BugReport["status"] })}
                className="rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-1.5 text-xs text-[var(--es-text-soft)]"
              >
                {STATUS_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeedbackPanel() {
  const list = useQuery({
    queryKey: ["admin-feedback"],
    queryFn: () => apiJson<PaginatedAdminFeedback>("/admin/feedback?page=1&limit=200", { method: "GET" }),
  });
  return (
    <div className="space-y-3">
      {list.isLoading ? (
        <div className="es-card h-24 animate-pulse rounded-2xl" />
      ) : null}
      {list.data && list.data.items.length === 0 ? (
        <div className="es-card rounded-2xl p-6 text-center text-sm text-[var(--es-text-muted)]">
          No feedback yet.
        </div>
      ) : null}
      <ul className="space-y-2">
        {(list.data?.items ?? []).map((f) => (
          <li key={f.id} className="es-card rounded-2xl p-4">
            <div className="flex flex-wrap items-baseline gap-2 text-[11px] text-[var(--es-text-muted)]">
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                f.rating === "PERFECT" ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-100" :
                f.rating === "UP"      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" :
                f.rating === "DOWN"    ? "border-rose-400/30 bg-rose-500/15 text-rose-200" :
                                         "border-amber-400/30 bg-amber-500/15 text-amber-100"
              }`}>{f.rating}</span>
              <span>{f.user?.email ?? f.user?.displayName ?? f.userId}</span>
              <span>· {new Date(f.createdAt).toLocaleString()}</span>
              {f.tags ? <span className="text-[var(--es-text-soft)]">· {f.tags}</span> : null}
            </div>
            {f.note ? (
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--es-text-soft)]">{f.note}</p>
            ) : null}
            {f.personaId ? (
              <p className="mt-1 text-[10px] text-[var(--es-text-faint)]">
                persona {f.personaId.slice(0, 8)}…  message {f.messageId ? f.messageId.slice(0, 8) + "…" : "—"}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SignalsPanel() {
  const [days, setDays] = useState(7);
  const sum = useQuery({
    queryKey: ["admin-signals", days],
    queryFn: () => apiJson<BehaviorSummary>(`/admin/behavior-summary?days=${days}`, { method: "GET" }),
  });
  const total = sum.data?.eventTypes.reduce((acc, r) => acc + r.count, 0) ?? 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {[1, 3, 7, 14, 30].map((n) => (
          <button key={n} type="button" onClick={() => setDays(n)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              days === n
                ? "es-btn-brand text-white"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)]"
            }`}>{n}d</button>
        ))}
      </div>
      <div className="es-card-strong rounded-2xl p-4">
        <div className="flex flex-wrap items-baseline gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Window</p>
            <p className="es-text-gradient text-xl font-semibold">{sum.data?.windowDays ?? days}d</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Unique users</p>
            <p className="text-xl font-semibold tabular-nums text-[var(--es-text)]">{sum.data?.uniqueUsers ?? "—"}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Total events</p>
            <p className="text-xl font-semibold tabular-nums text-[var(--es-text)]">{total}</p>
          </div>
        </div>
      </div>
      <div className="es-card rounded-2xl p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Event types</p>
        <ul className="mt-3 space-y-1.5">
          {(sum.data?.eventTypes ?? []).map((e) => {
            const pct = total > 0 ? Math.max(2, Math.round((e.count / total) * 100)) : 0;
            return (
              <li key={e.eventType} className="flex items-center gap-3 text-xs text-[var(--es-text-soft)]">
                <span className="w-44 truncate font-mono">{e.eventType}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--es-brand-2), var(--es-brand-3))" }} />
                </div>
                <span className="w-14 text-right tabular-nums text-[var(--es-text)]">{e.count}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
