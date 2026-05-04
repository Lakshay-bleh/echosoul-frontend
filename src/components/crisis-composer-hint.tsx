/**
 * Shown above the chat composer when draft text matches simple crisis heuristics.
 */
"use client";

import Link from "next/link";

export function CrisisComposerHint({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div
      className="mb-3 rounded-2xl border border-amber-400/35 bg-amber-950/40 px-4 py-3 text-sm text-amber-50"
      role="status"
    >
      <p className="font-medium text-amber-100">You might be going through something heavy.</p>
      <p className="mt-1 text-xs leading-relaxed text-amber-200/90">
        EchoSoul is not a crisis service. If you might hurt yourself, please reach a human helpline
        now — we keep a short list under Resources → Crisis.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link
          href="/resources?tab=crisis"
          className="rounded-lg bg-amber-500/90 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
        >
          Crisis resources
        </Link>
        <Link href="/wellbeing" className="rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs text-amber-100 hover:bg-amber-500/15">
          Wellbeing tools
        </Link>
      </div>
    </div>
  );
}
