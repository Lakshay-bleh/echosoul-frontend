/**
 * Dashboard-only preview of recent chats (not the full list).
 */
import Link from "next/link";
import type { DashboardOverview } from "@/types/api";

export function DashboardConversationsPeek({
  recent,
  max = 3,
}: {
  recent: DashboardOverview["recentConversations"];
  max?: number;
}) {
  const list = Array.isArray(recent) ? recent : [];
  const slice = list.slice(0, max);
  if (!slice.length) {
    return (
      <p className="text-sm text-slate-500">
        Start a conversation below — your threads will show a short preview here.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {slice.map((c) => (
          <li key={c.id}>
            <Link
              href={`/chat/${c.id}`}
              className="flex items-center justify-between rounded-2xl border border-white/8 bg-slate-900/50 px-4 py-3 transition hover:border-rose-400/35 hover:bg-slate-900/80"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-100">
                  {c.title?.trim() || "Conversation"}
                </p>
                <p className="text-xs text-slate-500">
                  {c.personaName} ·{" "}
                  {new Date(c.updatedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
              <span className="ml-3 shrink-0 text-xs text-rose-300/90">Open →</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex justify-end pt-1">
        <Link
          href="/chat"
          className="text-xs font-medium text-rose-300/90 underline-offset-2 hover:underline"
        >
          See all conversations →
        </Link>
      </div>
    </div>
  );
}
