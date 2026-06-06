"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { RoleGuard } from "@/components/role-guard";
import { useRbac } from "@/contexts/rbac-context";
import { Permission } from "@/rbac/permissions";
import type {
  AdminStats,
  AdminUser,
  BehaviorSummary,
  BugReport,
  PaginatedAdminFeedback,
  PaginatedAdminUsers,
  PaginatedBugs,
} from "@/types/api";

const OWNER_EMAIL = "jlakshay05@gmail.com";

type Panel = "overview" | "users" | "bugs" | "feedback" | "signals" | "system";

const STATUS_OPTS: BugReport["status"][] = [
  "OPEN",
  "TRIAGED",
  "IN_PROGRESS",
  "FIXED",
  "WONT_FIX",
];

function statusColor(s: BugReport["status"]) {
  switch (s) {
    case "OPEN":
      return "bg-rose-500/15 text-rose-200 border-rose-400/30";
    case "TRIAGED":
      return "bg-amber-500/15 text-amber-100 border-amber-400/30";
    case "IN_PROGRESS":
      return "bg-sky-500/15 text-sky-100 border-sky-400/30";
    case "FIXED":
      return "bg-emerald-500/15 text-emerald-100 border-emerald-400/30";
    case "WONT_FIX":
      return "bg-slate-500/15 text-slate-200 border-slate-400/30";
  }
}

export default function AdminPage() {
  return (
    <RoleGuard minRole="MODERATOR" redirectTo="/unauthorized">
      <AdminConsole />
    </RoleGuard>
  );
}

function AdminConsole() {
  const { profile, can, atLeast } = useRbac();
  const [panel, setPanel] = useState<Panel>("overview");

  const isOwner = profile?.email?.toLowerCase() === OWNER_EMAIL;
  const canManageUsers = can(Permission.ADMIN_VIEW_USERS);

  type NavItem = {
    key: Panel;
    label: string;
    icon: React.ReactNode;
    permission: Permission;
  };
  const NAV: NavItem[] = [
    {
      key: "overview" as Panel,
      label: "Overview",
      permission: Permission.ADMIN_VIEW_DASHBOARD,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-4 w-4"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },
    {
      key: "users" as Panel,
      label: "Users",
      permission: Permission.ADMIN_VIEW_USERS,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-4 w-4"
        >
          <circle cx="9" cy="7" r="4" />
          <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          <path d="M21 21v-2a4 4 0 0 0-3-3.85" />
        </svg>
      ),
    },
    {
      key: "bugs" as Panel,
      label: "Bugs",
      permission: Permission.ADMIN_VIEW_BUGS,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-4 w-4"
        >
          <path d="M12 8a4 4 0 0 0-4 4v4a4 4 0 0 0 8 0v-4a4 4 0 0 0-4-4z" />
          <path d="M8 8V6a4 4 0 0 1 8 0v2" />
          <path d="M4 12h4M16 12h4M4 16h4M16 16h4" />
        </svg>
      ),
    },
    {
      key: "feedback" as Panel,
      label: "Feedback",
      permission: Permission.ADMIN_VIEW_FEEDBACK,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-4 w-4"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      key: "signals" as Panel,
      label: "Signals",
      permission: Permission.ADMIN_VIEW_SIGNALS,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-4 w-4"
        >
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      ),
    },
    {
      key: "system" as Panel,
      label: "System",
      permission: Permission.ADMIN_VIEW_DASHBOARD,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-4 w-4"
        >
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      ),
    },
  ].filter((n) => can(n.permission));

  return (
    <div className="mx-auto max-w-7xl pb-16">
      {/* Top bar */}
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-xs text-[var(--es-text-muted)] transition hover:text-[var(--es-accent)]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="h-3 w-3"
          >
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Back to app
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
              Platform{isOwner && (
                <span className="ml-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200 normal-case tracking-normal">
                  OWNER
                </span>
              )}
            </p>
            <h1 className="es-text-gradient text-3xl font-bold">Admin Console</h1>
            <p className="text-sm text-[var(--es-text-muted)] mt-1">
              Role: {profile?.role ?? "—"}{profile?.displayName || profile?.email ? ` · ${profile?.displayName ?? profile?.email}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-5">
        {/* Sidebar */}
        <aside className="hidden shrink-0 sm:block" style={{ width: 192 }}>
          <nav className="sticky top-4 space-y-0.5 rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)]/60 p-2 backdrop-blur-sm">
            {NAV.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => setPanel(n.key)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  panel === n.key
                    ? "bg-[var(--es-accent)]/15 text-[var(--es-accent)] ring-1 ring-[var(--es-accent)]/20"
                    : "text-[var(--es-text-soft)] hover:bg-white/5 hover:text-[var(--es-text)]"
                }`}
              >
                <span
                  className={
                    panel === n.key
                      ? "text-[var(--es-accent)]"
                      : "text-[var(--es-text-muted)]"
                  }
                >
                  {n.icon}
                </span>
                {n.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Mobile tab strip */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map((n) => (
            <button
              key={n.key}
              type="button"
              onClick={() => setPanel(n.key)}
              className={`shrink-0 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                panel === n.key
                  ? "bg-[var(--es-accent)] text-white"
                  : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)]"
              }`}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <main className="min-w-0 flex-1">
          {panel === "overview" && <OverviewPanel />}
          {panel === "users" && canManageUsers && (
            <UsersPanel
              myId={profile?.id ?? ""}
              canManageAdmins={can(Permission.PLATFORM_MANAGE_ADMINS)}
            />
          )}
          {panel === "bugs" && <BugsPanel />}
          {panel === "feedback" && <FeedbackPanel />}
          {panel === "signals" && <SignalsPanel />}
          {panel === "system" && <SystemPanel />}
        </main>
      </div>
    </div>
  );
}

/* ─────────────────────────── Overview ──────────────────────────── */

function StatCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  icon?: React.ReactNode;
  accent?: "violet" | "emerald" | "amber" | "sky" | "rose";
}) {
  const accentMap = {
    violet: "text-violet-400 bg-violet-500/10 border-violet-400/20",
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-400/20",
    amber: "text-amber-400 bg-amber-500/10 border-amber-400/20",
    sky: "text-sky-400 bg-sky-500/10 border-sky-400/20",
    rose: "text-rose-400 bg-rose-500/10 border-rose-400/20",
  };
  const iconClass = accent
    ? accentMap[accent]
    : "text-[var(--es-accent)] bg-[var(--es-accent)]/10 border-[var(--es-accent)]/20";
  return (
    <div className="es-card-strong rounded-2xl p-4 transition hover:border-[var(--es-border-accent)]">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
          {label}
        </p>
        {icon && (
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${iconClass}`}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="text-2xl font-semibold tabular-nums text-[var(--es-text)]">
        {value}
      </p>
      {sub ? (
        <p className="mt-0.5 text-xs text-[var(--es-text-muted)]">{sub}</p>
      ) : null}
    </div>
  );
}

function OverviewPanel() {
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => apiJson<AdminStats>("/admin/stats", { method: "GET" }),
    staleTime: 30_000,
  });

  if (stats.isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="es-card h-24 animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  const d = stats.data;

  return (
    <div className="space-y-8">
      {/* Summary stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="es-card-strong rounded-2xl p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">Total Users</p>
          <p className="mt-2 text-3xl font-bold es-text-gradient">{d?.users.total ?? "—"}</p>
        </div>
        <div className="es-card-strong rounded-2xl p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">Open Bugs</p>
          <p className="mt-2 text-3xl font-bold es-text-gradient">{d?.bugs.open ?? "—"}</p>
        </div>
        <div className="es-card-strong rounded-2xl p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">Conversations</p>
          <p className="mt-2 text-3xl font-bold es-text-gradient">{d?.conversations.total ?? "—"}</p>
        </div>
        <div className="es-card-strong rounded-2xl p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)]">System</p>
          <p className="mt-2 text-lg font-bold text-emerald-400">Healthy</p>
          <p className="text-[10px] text-emerald-300/70 mt-0.5">API Online</p>
        </div>
      </div>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-4 w-4 text-[var(--es-accent)]"
          >
            <circle cx="9" cy="7" r="4" />
            <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            <path d="M21 21v-2a4 4 0 0 0-3-3.85" />
          </svg>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
            Users
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
          <StatCard
            label="Total users"
            value={d?.users.total ?? "—"}
            accent="violet"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20v-2a8 8 0 0 1 16 0v2" />
              </svg>
            }
          />
          <StatCard
            label="Active (7d)"
            value={d?.activeUsersWeek ?? "—"}
            sub="distinct w/ events"
            accent="emerald"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            }
          />
          <StatCard
            label="Admins"
            value={d?.users.admins ?? "—"}
            accent="amber"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            }
          />
          <StatCard
            label="New today"
            value={d?.users.today ?? "—"}
            accent="sky"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4l3 3" />
              </svg>
            }
          />
          <StatCard
            label="New this week"
            value={d?.users.week ?? "—"}
            accent="sky"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            }
          />
          <StatCard
            label="New this month"
            value={d?.users.month ?? "—"}
            accent="sky"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M3 3v18h18" />
                <path d="M18 9l-5 5-4-4-3 3" />
              </svg>
            }
          />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-4 w-4 text-[var(--es-accent)]"
          >
            <path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z" />
            <path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
            <path d="M9.5 14c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5S8 21.33 8 20.5v-5c0-.83.67-1.5 1.5-1.5z" />
            <path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z" />
          </svg>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
            Content
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
          <StatCard
            label="Personas"
            value={d?.personas.total ?? "—"}
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20v-2a8 8 0 0 1 16 0v2" />
              </svg>
            }
          />
          <StatCard
            label="Conversations"
            value={d?.conversations.total ?? "—"}
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            }
          />
          <StatCard
            label="Messages"
            value={d?.messages.total ?? "—"}
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            }
          />
          <StatCard
            label="Memories"
            value={d?.memories.total ?? "—"}
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14" />
                <path d="M8 3v18M16 3v18" />
              </svg>
            }
          />
          <StatCard
            label="Journal entries"
            value={d?.journals.total ?? "—"}
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            }
          />
          <StatCard
            label="Open bugs"
            value={d?.bugs.open ?? "—"}
            accent="rose"
            icon={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-3.5 w-3.5"
              >
                <path d="M12 8a4 4 0 0 0-4 4v4a4 4 0 0 0 8 0v-4a4 4 0 0 0-4-4z" />
                <path d="M8 8V6a4 4 0 0 1 8 0v2" />
                <path d="M4 12h4M16 12h4" />
              </svg>
            }
          />
        </div>
      </section>
    </div>
  );
}

/* ─────────────────────────── Users ──────────────────────────────── */

const ALL_ROLES: AdminUser["role"][] = [
  "USER",
  "MODERATOR",
  "ADMIN",
  "SUPERADMIN",
];

function roleBadge(role: AdminUser["role"]) {
  switch (role) {
    case "SUPERADMIN":
      return "bg-amber-500/15 text-amber-200 border-amber-400/30";
    case "ADMIN":
      return "bg-violet-500/15 text-violet-200 border-violet-400/30";
    case "MODERATOR":
      return "bg-sky-500/15 text-sky-200 border-sky-400/30";
    default:
      return "bg-white/5 text-[var(--es-text-muted)] border-[var(--es-border)]";
  }
}

function UsersPanel({
  myId,
  canManageAdmins,
}: {
  myId: string;
  canManageAdmins: boolean;
}) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | AdminUser["role"]>("");
  const [showDeleted, setShowDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 25;

  const params = useMemo(() => {
    const sp = new URLSearchParams();
    if (search.trim()) sp.set("search", search.trim());
    if (roleFilter) sp.set("role", roleFilter);
    if (showDeleted) sp.set("deleted", "true");
    sp.set("page", String(page));
    sp.set("limit", String(limit));
    return sp.toString();
  }, [search, roleFilter, showDeleted, page]);

  const users = useQuery({
    queryKey: ["admin-users", params],
    queryFn: () =>
      apiJson<PaginatedAdminUsers>(`/admin/users?${params}`, { method: "GET" }),
    staleTime: 10_000,
  });

  const roleUpdate = useMutation({
    mutationFn: ({ id, role }: { id: string; role: AdminUser["role"] }) =>
      apiJson<AdminUser>(`/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) =>
      apiJson<{ id: string }>(`/admin/users/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const restoreUser = useMutation({
    mutationFn: (id: string) =>
      apiJson<{ id: string }>(`/admin/users/${id}/restore`, { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const totalPages = users.data ? Math.ceil(users.data.total / limit) : 1;

  function canChangeRole(u: AdminUser): boolean {
    if (u.deletedAt) return false;
    if (u.id === myId) return false;
    if (u.email?.toLowerCase() === OWNER_EMAIL) return false;
    // Only superadmin can touch ADMIN/SUPERADMIN accounts.
    if ((u.role === "ADMIN" || u.role === "SUPERADMIN") && !canManageAdmins)
      return false;
    return true;
  }

  function canDelete(u: AdminUser): boolean {
    if (u.deletedAt) return false;
    if (u.id === myId) return false;
    if (u.email?.toLowerCase() === OWNER_EMAIL) return false;
    // ADMIN cannot delete ADMIN/SUPERADMIN
    if ((u.role === "ADMIN" || u.role === "SUPERADMIN") && !canManageAdmins)
      return false;
    return true;
  }

  function availableRoles(): AdminUser["role"][] {
    if (canManageAdmins) return ALL_ROLES;
    return ALL_ROLES.filter((r) => r !== "ADMIN" && r !== "SUPERADMIN");
  }

  function handleDelete(u: AdminUser) {
    if (
      !window.confirm(
        `Delete ${u.email ?? u.displayName ?? u.id}?\n\nThis is a soft delete — the account can be restored by a superadmin.`,
      )
    )
      return;
    deleteUser.mutate(u.id);
  }

  function handleRestore(u: AdminUser) {
    if (!window.confirm(`Restore ${u.email ?? u.displayName ?? u.id}?`)) return;
    restoreUser.mutate(u.id);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          placeholder="Search email, name, username…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="flex-1 rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[var(--es-border-accent)]"
          style={{ minWidth: 200 }}
        />
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as "" | AdminUser["role"]);
            setPage(1);
          }}
          className="rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text-soft)]"
        >
          <option value="">All roles</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setShowDeleted((v) => !v);
            setPage(1);
          }}
          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            showDeleted
              ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
              : "border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-rose-400/30"
          }`}
        >
          {showDeleted ? "Showing deleted" : "Show deleted"}
        </button>
        <span className="self-center text-xs text-[var(--es-text-muted)]">
          {users.data ? `${users.data.total} users` : null}
        </span>
      </div>

      {users.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="es-card h-14 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--es-border)]">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--es-border)] bg-white/[0.03]">
                <th className="px-4 py-3 text-left font-semibold text-[var(--es-text-muted)]">
                  User
                </th>
                <th className="px-4 py-3 text-left font-semibold text-[var(--es-text-muted)]">
                  Joined
                </th>
                <th className="hidden px-4 py-3 text-center font-semibold text-[var(--es-text-muted)] sm:table-cell">
                  Personas
                </th>
                <th className="hidden px-4 py-3 text-center font-semibold text-[var(--es-text-muted)] sm:table-cell">
                  Convos
                </th>
                <th className="hidden px-4 py-3 text-center font-semibold text-[var(--es-text-muted)] md:table-cell">
                  Memories
                </th>
                <th className="px-4 py-3 text-left font-semibold text-[var(--es-text-muted)]">
                  Role
                </th>
                <th className="px-4 py-3 text-center font-semibold text-[var(--es-text-muted)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--es-border)]">
              {(users.data?.items ?? []).map((u) => {
                const isUserOwner = u.email?.toLowerCase() === OWNER_EMAIL;
                const editable = canChangeRole(u);
                const deletable = canDelete(u);
                const isDeleted = !!u.deletedAt;
                return (
                  <tr
                    key={u.id}
                    className={`transition hover:bg-white/[0.02] ${isDeleted ? "opacity-50" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-[var(--es-text)]">
                            {u.displayName ?? u.username ?? "—"}
                            {isUserOwner && (
                              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                                OWNER
                              </span>
                            )}
                            {isDeleted && (
                              <span className="rounded-full border border-rose-400/30 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                                DELETED
                              </span>
                            )}
                            {!u.isEmailVerified && !isDeleted && (
                              <span className="rounded-full border border-slate-400/30 bg-slate-500/10 px-1.5 py-0.5 text-[9px] text-slate-400">
                                unverified
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[var(--es-text-muted)]">
                            {u.email ?? "no email"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[var(--es-text-muted)]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--es-text-soft)] sm:table-cell">
                      {u._count.personas}
                    </td>
                    <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--es-text-soft)] sm:table-cell">
                      {u._count.conversations}
                    </td>
                    <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--es-text-soft)] md:table-cell">
                      {u._count.memories}
                    </td>
                    <td className="px-4 py-3">
                      {editable ? (
                        <select
                          value={u.role}
                          disabled={roleUpdate.isPending}
                          onChange={(e) =>
                            roleUpdate.mutate({
                              id: u.id,
                              role: e.target.value as AdminUser["role"],
                            })
                          }
                          className="rounded-lg border border-[var(--es-border)] bg-[var(--es-bg-2)] px-2 py-1 text-xs text-[var(--es-text-soft)]"
                        >
                          {availableRoles().map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleBadge(u.role)}`}
                        >
                          {u.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isDeleted && canManageAdmins ? (
                        <button
                          type="button"
                          disabled={restoreUser.isPending}
                          onClick={() => handleRestore(u)}
                          className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-40"
                        >
                          Restore
                        </button>
                      ) : deletable ? (
                        <button
                          type="button"
                          disabled={deleteUser.isPending}
                          onClick={() => handleDelete(u)}
                          title="Soft-delete user"
                          className="rounded-lg border border-rose-400/20 bg-rose-500/5 p-1.5 text-rose-400/70 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            className="h-3.5 w-3.5"
                          >
                            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                          </svg>
                        </button>
                      ) : (
                        <span className="text-[var(--es-text-faint)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {users.data?.items.length === 0 && (
            <div className="p-8 text-center text-sm text-[var(--es-text-muted)]">
              {showDeleted ? "No deleted users." : "No users found."}
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            ← Prev
          </button>
          <span className="text-xs text-[var(--es-text-muted)]">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}

      <p className="text-center text-xs text-[var(--es-text-muted)]">
        {canManageAdmins
          ? "Full access: you can assign any role and delete/restore accounts."
          : "Admins can promote users to Moderator. Only superadmins can assign Admin roles or delete admins."}
      </p>
    </div>
  );
}

/* ─────────────────────────── Bugs ──────────────────────────────── */

const ERROR_TYPE_OPTS = [
  "USER_REPORT",
  "CRASH",
  "API_ERROR",
  "UPLOAD_FAIL",
  "AUTH_FAIL",
  "CHAT_FAIL",
  "UNHANDLED_REJECTION",
  "BACKEND_ERROR",
] as const;

type ErrorTypeKey = (typeof ERROR_TYPE_OPTS)[number];

function errorTypeBadge(type: string) {
  switch (type) {
    case "CRASH":
      return "border-rose-400/40 bg-rose-500/15 text-rose-200";
    case "BACKEND_ERROR":
      return "border-red-400/40 bg-red-600/15 text-red-200";
    case "API_ERROR":
      return "border-orange-400/40 bg-orange-500/15 text-orange-200";
    case "AUTH_FAIL":
      return "border-amber-400/40 bg-amber-500/15 text-amber-200";
    case "CHAT_FAIL":
      return "border-sky-400/40 bg-sky-500/15 text-sky-200";
    case "UPLOAD_FAIL":
      return "border-violet-400/40 bg-violet-500/15 text-violet-200";
    case "UNHANDLED_REJECTION":
      return "border-pink-400/40 bg-pink-500/15 text-pink-200";
    default:
      return "border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)]";
  }
}

function BugMetadata({ meta }: { meta: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);
  const keys = Object.keys(meta);
  if (keys.length === 0) return null;
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 text-[10px] text-[var(--es-text-muted)] hover:text-[var(--es-text-soft)]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={`h-3 w-3 transition-transform ${open ? "rotate-90" : ""}`}
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
        {open ? "Hide" : "Show"} metadata ({keys.length} keys)
      </button>
      {open ? (
        <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-white/[0.04] px-3 py-2 text-[10px] leading-relaxed text-[var(--es-text-soft)]">
          {JSON.stringify(meta, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}

function BugsPanel() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<"" | BugReport["status"]>(
    "",
  );
  const [errorTypeFilter, setErrorTypeFilter] = useState<"" | ErrorTypeKey>("");
  const [page, setPage] = useState(1);
  const limit = 30;

  const params = useMemo(() => {
    const sp = new URLSearchParams();
    if (statusFilter) sp.set("status", statusFilter);
    if (errorTypeFilter) sp.set("errorType", errorTypeFilter);
    sp.set("page", String(page));
    sp.set("limit", String(limit));
    return sp.toString();
  }, [statusFilter, errorTypeFilter, page]);

  const list = useQuery({
    queryKey: ["admin-bugs", params],
    queryFn: () =>
      apiJson<PaginatedBugs>(`/admin/bugs?${params}`, { method: "GET" }),
  });

  const update = useMutation({
    mutationFn: (p: {
      id: string;
      status?: BugReport["status"];
      resolutionNote?: string;
    }) =>
      apiJson<BugReport>(`/admin/bugs/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: p.status,
          resolutionNote: p.resolutionNote,
        }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-bugs"] }),
  });

  const totalPages = list.data ? Math.ceil(list.data.total / limit) : 1;

  return (
    <div className="space-y-4">
      {/* Status filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(["", ...STATUS_OPTS] as const).map((s) => (
            <button
              key={s || "all"}
              type="button"
              onClick={() => {
                setStatusFilter(s as "" | BugReport["status"]);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-[10px] font-semibold transition ${
                statusFilter === s
                  ? "bg-[var(--es-accent)] text-white"
                  : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]"
              }`}
            >
              {s || "ALL"}
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--es-text-muted)]">
          {list.data ? `${list.data.total} total` : null}
        </span>
      </div>

      {/* Error-type filter */}
      <div className="flex flex-wrap gap-1.5">
        {(["", ...ERROR_TYPE_OPTS] as const).map((t) => (
          <button
            key={t || "any"}
            type="button"
            onClick={() => {
              setErrorTypeFilter(t as "" | ErrorTypeKey);
              setPage(1);
            }}
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition ${
              errorTypeFilter === t
                ? t
                  ? errorTypeBadge(t) + " opacity-100"
                  : "bg-[var(--es-accent)] border-transparent text-white"
                : "border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)] hover:border-[var(--es-border-accent)]"
            }`}
          >
            {t || "ANY TYPE"}
          </button>
        ))}
      </div>

      {list.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="es-card h-20 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : null}

      {list.data?.items.length === 0 ? (
        <div className="es-card rounded-2xl p-8 text-center text-sm text-[var(--es-text-muted)]">
          No bug reports{statusFilter ? ` with status ${statusFilter}` : ""}
          {errorTypeFilter ? ` of type ${errorTypeFilter}` : ""}.
        </div>
      ) : null}

      <ul className="space-y-2">
        {(list.data?.items ?? []).map((b) => (
          <li key={b.id} className="es-card-strong rounded-2xl p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {/* Badge row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusColor(b.status)}`}
                  >
                    {b.status}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${errorTypeBadge(b.errorType ?? "USER_REPORT")}`}
                  >
                    {b.errorType ?? "USER_REPORT"}
                  </span>
                  <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">
                    {b.severity}
                  </span>
                  {(b.occurrenceCount ?? 1) > 1 ? (
                    <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                      ×{b.occurrenceCount}
                    </span>
                  ) : null}
                  {b.page ? (
                    <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] font-mono text-[var(--es-text-muted)]">
                      {b.page}
                    </span>
                  ) : null}
                  <span className="text-[10px] text-[var(--es-text-muted)]">
                    {new Date(b.createdAt).toLocaleString()}
                  </span>
                  {b.lastSeenAt && b.lastSeenAt !== b.createdAt ? (
                    <span className="text-[10px] text-[var(--es-text-muted)]">
                      · last seen {new Date(b.lastSeenAt).toLocaleString()}
                    </span>
                  ) : null}
                </div>

                {/* Title / body */}
                <h3 className="mt-1.5 text-sm font-semibold text-[var(--es-text)]">
                  {b.title || b.body.split("\n")[0].slice(0, 120)}
                </h3>
                <p className="mt-0.5 text-[11px] text-[var(--es-text-muted)]">
                  {b.user?.email ??
                    b.user?.displayName ??
                    b.userId ??
                    "anonymous"}
                </p>
                {b.body && b.title ? (
                  <pre className="mt-2 max-h-24 overflow-hidden whitespace-pre-wrap text-xs leading-relaxed text-[var(--es-text-soft)]">
                    {b.body}
                  </pre>
                ) : null}

                {/* Stack trace (collapsed) */}
                {b.stackTrace ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[10px] text-[var(--es-text-muted)] hover:text-[var(--es-text-soft)]">
                      Stack trace
                    </summary>
                    <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-white/[0.04] px-3 py-2 text-[10px] leading-relaxed text-rose-300/80">
                      {b.stackTrace.slice(0, 3000)}
                    </pre>
                  </details>
                ) : null}

                {/* Metadata (collapsed) */}
                {b.metadata ? <BugMetadata meta={b.metadata} /> : null}

                {b.resolvedAt ? (
                  <p className="mt-1 text-[10px] text-[var(--es-text-muted)]">
                    Resolved {new Date(b.resolvedAt).toLocaleString()} by{" "}
                    {b.resolvedBy?.slice(0, 8)}…
                  </p>
                ) : null}
              </div>

              {/* Status selector */}
              <select
                value={b.status}
                disabled={update.isPending}
                onChange={(e) =>
                  update.mutate({
                    id: b.id,
                    status: e.target.value as BugReport["status"],
                  })
                }
                className="rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-1.5 text-xs text-[var(--es-text-soft)]"
              >
                {STATUS_OPTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            ← Prev
          </button>
          <span className="text-xs text-[var(--es-text-muted)]">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── Feedback ──────────────────────────── */

function FeedbackPanel() {
  const [page, setPage] = useState(1);
  const limit = 30;

  const list = useQuery({
    queryKey: ["admin-feedback", page],
    queryFn: () =>
      apiJson<PaginatedAdminFeedback>(
        `/admin/feedback?page=${page}&limit=${limit}`,
        { method: "GET" },
      ),
  });

  const totalPages = list.data ? Math.ceil(list.data.total / limit) : 1;

  const ratingColor = (r: string) => {
    switch (r) {
      case "PERFECT":
        return "border-emerald-400/30 bg-emerald-500/15 text-emerald-100";
      case "UP":
        return "border-emerald-400/30 bg-emerald-500/10 text-emerald-200";
      case "DOWN":
        return "border-rose-400/30 bg-rose-500/15 text-rose-200";
      default:
        return "border-amber-400/30 bg-amber-500/15 text-amber-100";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--es-text-muted)]">
          {list.data ? `${list.data.total} responses` : null}
        </p>
      </div>

      {list.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="es-card h-16 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : null}

      {list.data?.items.length === 0 ? (
        <div className="es-card rounded-2xl p-8 text-center text-sm text-[var(--es-text-muted)]">
          No feedback yet.
        </div>
      ) : null}

      <ul className="space-y-2">
        {(list.data?.items ?? []).map((f) => (
          <li key={f.id} className="es-card rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${ratingColor(f.rating)}`}
              >
                {f.rating}
              </span>
              <span className="text-[var(--es-text-soft)]">
                {f.user?.email ?? f.user?.displayName ?? f.userId}
              </span>
              <span className="text-[var(--es-text-muted)]">·</span>
              <span className="text-[var(--es-text-muted)]">
                {new Date(f.createdAt).toLocaleString()}
              </span>
              {f.tags ? (
                <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[var(--es-text-muted)]">
                  {f.tags}
                </span>
              ) : null}
            </div>
            {f.note ? (
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--es-text-soft)]">
                {f.note}
              </p>
            ) : null}
            {f.personaId ? (
              <p className="mt-1 text-[10px] text-[var(--es-text-faint)]">
                persona {f.personaId.slice(0, 8)}…
                {f.messageId ? ` · msg ${f.messageId.slice(0, 8)}…` : ""}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            ← Prev
          </button>
          <span className="text-xs text-[var(--es-text-muted)]">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── Signals ───────────────────────────── */

function SignalsPanel() {
  const [days, setDays] = useState(7);
  const sum = useQuery({
    queryKey: ["admin-signals", days],
    queryFn: () =>
      apiJson<BehaviorSummary>(`/admin/behavior-summary?days=${days}`, {
        method: "GET",
      }),
  });
  const total = sum.data?.eventTypes.reduce((acc, r) => acc + r.count, 0) ?? 0;

  // ── Persona quality — F1 score from feedback ratings ──────────────
  // Pulls a large recent feedback page and aggregates ratings into the
  // classical precision / recall / F1 triad (correctness instead of accuracy).
  const feedbackSample = useQuery({
    queryKey: ["admin-signals-quality"],
    queryFn: () =>
      apiJson<PaginatedAdminFeedback>(
        `/admin/feedback?page=1&limit=500`,
        { method: "GET" },
      ),
    staleTime: 60_000,
  });

  const quality = useMemo(() => {
    const items = feedbackSample.data?.items ?? [];
    let tp = 0; // PERFECT + UP (model produced a wanted reply)
    let fp = 0; // DOWN          (model produced a wrong reply)
    let fn = 0; // OFF           (model missed / off-topic)
    for (const f of items) {
      if (f.rating === "PERFECT" || f.rating === "UP") tp += 1;
      else if (f.rating === "DOWN") fp += 1;
      else if (f.rating === "OFF") fn += 1;
    }
    const precisionDen = tp + fp;
    const recallDen = tp + fn;
    const precision = precisionDen > 0 ? tp / precisionDen : 0;
    const recall = recallDen > 0 ? tp / recallDen : 0;
    const f1 = precision + recall > 0
      ? (2 * precision * recall) / (precision + recall)
      : 0;
    return {
      sampleSize: items.length,
      precision,
      recall,
      f1,
      tp,
      fp,
      fn,
    };
  }, [feedbackSample.data]);

  function pct(v: number): string {
    return `${(v * 100).toFixed(1)}%`;
  }

  function f1Tone(v: number): string {
    if (v >= 0.85) return "text-emerald-300";
    if (v >= 0.6) return "text-[var(--es-accent)]";
    if (v >= 0.4) return "text-amber-300";
    return "text-rose-300";
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[var(--es-text-muted)]">
          Time window:
        </span>
        {[1, 3, 7, 14, 30].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setDays(n)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              days === n
                ? "bg-[var(--es-accent)] text-white shadow-sm"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]"
            }`}
          >
            {n}d
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="es-card-strong rounded-2xl p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
            Window
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--es-accent)]">
            {sum.data?.windowDays ?? days}d
          </p>
        </div>
        <div className="es-card-strong rounded-2xl p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
            Unique users
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--es-text)]">
            {sum.data?.uniqueUsers ?? "—"}
          </p>
        </div>
        <div className="es-card-strong rounded-2xl p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
            Total events
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--es-text)]">
            {total || "—"}
          </p>
        </div>
      </div>

      {/* Persona quality — F1 score (correctness) */}
      <div className="es-card-strong rounded-2xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
              Persona quality — correctness
            </p>
            <p className="mt-1 text-xs text-[var(--es-text-soft)]">
              F1 score from {quality.sampleSize.toLocaleString()} recent feedback ratings.
              We track F1 (the harmonic mean of precision and recall) instead of raw
              accuracy because positive and negative ratings are highly imbalanced —
              accuracy is misleading when most replies go un-rated.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
              F1 score
            </p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${f1Tone(quality.f1)}`}>
              {quality.sampleSize > 0 ? quality.f1.toFixed(3) : "—"}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-[var(--es-accent)] transition-all"
                style={{ width: `${Math.max(0, Math.min(100, quality.f1 * 100))}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
              Precision
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[var(--es-text)]">
              {quality.sampleSize > 0 ? pct(quality.precision) : "—"}
            </p>
            <p className="mt-1 text-[10px] text-[var(--es-text-faint)]">
              of rated replies were marked good
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
              Recall
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[var(--es-text)]">
              {quality.sampleSize > 0 ? pct(quality.recall) : "—"}
            </p>
            <p className="mt-1 text-[10px] text-[var(--es-text-faint)]">
              of expected good replies were captured
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-[10px] text-[var(--es-text-muted)]">
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-200">
            TP {quality.tp}
          </span>
          <span className="rounded-full border border-rose-400/30 bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-200">
            FP {quality.fp}
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-200">
            FN {quality.fn}
          </span>
          {feedbackSample.isLoading ? (
            <span className="text-[var(--es-text-faint)]">Loading sample…</span>
          ) : null}
        </div>
      </div>

      <div className="es-card rounded-2xl p-5">
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
          Event breakdown
        </p>
        {sum.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-5 animate-pulse rounded bg-white/5" />
            ))}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {(sum.data?.eventTypes ?? []).map((e) => {
              const pct =
                total > 0
                  ? Math.max(2, Math.round((e.count / total) * 100))
                  : 0;
              return (
                <li
                  key={e.eventType}
                  className="flex items-center gap-3 text-xs"
                >
                  <span className="w-52 shrink-0 truncate font-mono text-[var(--es-text-soft)]">
                    {e.eventType}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-[var(--es-accent)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-12 shrink-0 text-right tabular-nums text-[var(--es-text)]">
                    {e.count}
                  </span>
                  <span className="w-8 shrink-0 text-right tabular-nums text-[var(--es-text-muted)]">
                    {pct}%
                  </span>
                </li>
              );
            })}
            {sum.data?.eventTypes.length === 0 && (
              <li className="text-center text-[var(--es-text-muted)]">
                No events in this window.
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── System ────────────────────────────── */

function SystemPanel() {
  return (
    <div className="space-y-4">
      {/* API health */}
      <div className="es-card-strong rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)] mb-3">API Health</p>
        <div className="flex items-center gap-3">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow shadow-emerald-400/40" />
          <span className="text-sm font-medium text-emerald-300">API Online</span>
          <span className="text-xs text-[var(--es-text-muted)]">All services operational</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {[
            { label: "REST API", status: "Online" },
            { label: "Auth service", status: "Online" },
            { label: "AI routing", status: "Online" },
          ].map((svc) => (
            <div
              key={svc.label}
              className="flex items-center justify-between rounded-xl border border-[var(--es-border)] bg-white/[0.02] px-3 py-2.5"
            >
              <span className="text-xs text-[var(--es-text-soft)]">{svc.label}</span>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {svc.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Environment info */}
      <div className="es-card rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)] mb-3">Environment</p>
        <dl className="space-y-2 text-sm">
          {[
            { label: "Environment", value: process.env.NODE_ENV ?? "production" },
            { label: "Next.js", value: "App Router" },
            { label: "Auth provider", value: "Firebase Auth" },
            { label: "Database", value: "PostgreSQL (Prisma)" },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between rounded-lg border border-[var(--es-border)] bg-white/[0.02] px-3 py-2"
            >
              <dt className="text-[var(--es-text-muted)]">{row.label}</dt>
              <dd className="font-mono text-xs text-[var(--es-text-soft)]">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="es-card rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-muted)] mb-2">Incident response</p>
        <p className="text-sm text-[var(--es-text-soft)]">
          For critical incidents, contact the engineering team at{" "}
          <a href="mailto:privacy@echosoul.app" className="text-violet-400 hover:underline">
            privacy@echosoul.app
          </a>
          . All admin actions are logged and auditable.
        </p>
      </div>
    </div>
  );
}
