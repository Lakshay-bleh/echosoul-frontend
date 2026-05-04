/**
 * Capsules hub — themed memory bundles; lives inside /memories?tab=capsules (same UX as former route).
 */
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function MemoryCapsulesPanel() {
  const sp = useSearchParams();
  const personaId = sp.get("personaId");

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-1 pb-10 pt-2">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-200/70">
          Memory center
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-rose-50">Capsules</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          A capsule is a set of moments you revisit together — like a small anthology. Use the
          library to browse and filter; link personas so chat can learn from those memories.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href={
            personaId
              ? `/memories?personaId=${encodeURIComponent(personaId)}`
              : "/memories"
          }
          className="rounded-2xl border border-rose-400/25 bg-gradient-to-br from-rose-600/20 to-pink-500/10 p-5 transition hover:brightness-110"
        >
          <p className="text-sm font-semibold text-rose-50">Browse library</p>
          <p className="mt-1 text-xs text-slate-400">
            {personaId ? "Opens your photos library filtered for this persona." : "Gallery, timeline, and trash — same place."}
          </p>
          <p className="mt-2 text-[10px] font-medium text-rose-200/80">Open →</p>
        </Link>
        <Link
          href={
            personaId
              ? `/memories/new?personaId=${encodeURIComponent(personaId)}`
              : "/memories/new"
          }
          className="rounded-2xl border border-white/10 bg-slate-950/50 p-5 transition hover:border-rose-400/35"
        >
          <p className="text-sm font-semibold text-slate-100">Add a memory</p>
          <p className="mt-1 text-xs text-slate-500">
            New moment; attach a persona so chat retrieval can use it.
          </p>
          <p className="mt-2 text-[10px] font-medium text-rose-200/80">New memory →</p>
        </Link>
      </div>

      <section className="rounded-3xl border border-white/10 bg-slate-950/40 p-5">
        <h3 className="text-sm font-semibold text-slate-200">Roadmap</h3>
        <ul className="mt-3 list-inside list-disc space-y-2 text-xs leading-relaxed text-slate-500">
          <li>Schedules for legacy memories and gentle revisit reminders</li>
          <li>Imports with your consent (e.g. chat exports, photo picks)</li>
          <li>Time-travel browse and export / download-your-data</li>
        </ul>
        <p className="mt-3 text-[11px] text-slate-600">
          Capsules evolve here as features ship — your library stays on the Library tab.
        </p>
      </section>
    </div>
  );
}
