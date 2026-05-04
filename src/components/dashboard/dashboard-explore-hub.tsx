/**
 * Home hub: primary journeys from the dashboard into memories, personas, journal, communities, resources.
 */
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Persona } from "@/types/api";

const hubCards: {
  href: string;
  title: string;
  body: string;
  accent: string;
}[] = [
  {
    href: "/memories",
    title: "Memories & capsules",
    body: "Photos library, timeline, trash — and a Capsules tab for themed bundles in the same place.",
    accent: "from-rose-600/25 to-pink-500/10 border-rose-400/20",
  },
  {
    href: "/chat",
    title: "Chat & emotional support",
    body: "Private AI conversation with your personas — not therapy; crisis banner when phrases match.",
    accent: "from-fuchsia-700/25 to-rose-500/10 border-fuchsia-400/25",
  },
  {
    href: "/journal",
    title: "AI journaling",
    body: "Private entries with mood and tags — Echo summarizes gently (not therapy).",
    accent: "from-violet-600/25 to-sky-500/10 border-violet-400/25",
  },
  {
    href: "/communities",
    title: "Circles hub",
    body: "Shortcuts to chat, memories, journal, and resources — like a social home screen, without a public feed.",
    accent: "from-emerald-700/25 to-teal-500/10 border-emerald-400/25",
  },
  {
    href: "/resources",
    title: "Resources",
    body: "Learn (curated links) and Crisis (988, helplines) together — nothing auto-sent to third parties.",
    accent: "from-sky-700/25 to-amber-900/15 border-sky-400/25",
  },
];

export function DashboardExploreHub({ personas }: { personas: Persona[] }) {
  const [personaForMemories, setPersonaForMemories] = useState("");
  const firstId = useMemo(() => personas[0]?.id ?? "", [personas]);

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-6">
      <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-200/80">
        From home
      </h2>
      <p className="mt-2 max-w-4xl text-sm leading-relaxed text-slate-500">
        Start anywhere — everything stays private until you choose otherwise.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {hubCards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className={`group rounded-2xl border bg-gradient-to-br p-4 transition hover:brightness-110 ${c.accent}`}
          >
            <p className="text-sm font-semibold text-slate-50 group-hover:text-white">{c.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400 group-hover:text-slate-300">
              {c.body}
            </p>
            <p className="mt-2 text-[10px] font-medium text-rose-200/80">Open →</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
        <p className="text-xs font-medium text-slate-300">Persona → memories to learn from</p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          Show only gallery memories linked to one persona (used in chat retrieval). Edit a memory to
          attach or change persona.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={personaForMemories || firstId}
            onChange={(e) => setPersonaForMemories(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-rose-400/40"
            disabled={personas.length === 0}
          >
            {personas.length === 0 ? (
              <option value="">Create a persona first</option>
            ) : (
              personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            )}
          </select>
          <Link
            href={
              personas.length === 0
                ? "/personas/new"
                : `/memories?personaId=${encodeURIComponent(personaForMemories || firstId)}`
            }
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-rose-500/90 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-400"
          >
            {personas.length === 0 ? "New persona" : "Open memories"}
          </Link>
        </div>
        <Link
          href="/personas"
          className="mt-3 inline-block text-[11px] text-rose-300/90 hover:underline"
        >
          Manage personas →
        </Link>
      </div>
    </section>
  );
}
