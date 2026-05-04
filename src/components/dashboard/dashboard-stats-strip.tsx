/**
 * Compact numeric stats row for the home dashboard (counts from overview).
 */
import Link from "next/link";
import type { DashboardOverview } from "@/types/api";

export function DashboardStatsStrip({ stats }: { stats: DashboardOverview["stats"] }) {
  const items = [
    { label: "Conversations", value: stats.conversationCount, href: "/chat" },
    { label: "Messages sent", value: stats.messageCount, href: "/chat" },
    { label: "Memories", value: stats.memoryCount, href: "/memories" },
    { label: "Journal entries", value: stats.journalCount, href: "/journal" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((it) => (
        <Link
          key={it.label}
          href={it.href}
          className="rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 transition hover:border-rose-400/35 hover:bg-slate-900/70"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {it.label}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-50">{it.value}</p>
          <p className="mt-1 text-[10px] text-rose-300/70">View →</p>
        </Link>
      ))}
    </div>
  );
}
