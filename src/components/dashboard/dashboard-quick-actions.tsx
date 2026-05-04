/**
 * Primary dashboard shortcuts with short descriptions.
 */
import Link from "next/link";

const actions = [
  {
    href: "/memories/new",
    title: "Add a memory",
    body: "One honest line is enough.",
    accent: "from-rose-600/30 to-rose-400/10 border-rose-400/25",
  },
  {
    href: "/journal/new",
    title: "Journal",
    body: "Lighten the weight of the day.",
    accent: "from-violet-600/25 to-sky-500/10 border-violet-400/25",
  },
  {
    href: "/chat",
    title: "All chats",
    body: "Continue any thread.",
    accent: "from-sky-600/25 to-emerald-500/10 border-sky-400/25",
  },
  {
    href: "/wellbeing",
    title: "Wellbeing",
    body: "Progress & gentle tools.",
    accent: "from-emerald-700/25 to-teal-500/10 border-emerald-400/25",
  },
];

export function DashboardQuickActions() {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {actions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className={`group rounded-2xl border bg-gradient-to-br p-4 transition hover:brightness-110 ${a.accent}`}
        >
          <p className="text-sm font-semibold text-slate-50 group-hover:text-white">{a.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400 group-hover:text-slate-300">
            {a.body}
          </p>
          <p className="mt-2 text-[10px] font-medium text-rose-200/80">Open →</p>
        </Link>
      ))}
    </div>
  );
}
