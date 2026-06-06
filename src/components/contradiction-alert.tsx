"use client";

import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiJson } from "@/lib/api";
import type { ContradictionResult } from "@/types/api";

interface ContradictionAlertProps {
  personaId: string;
}

export function ContradictionAlert({ personaId }: ContradictionAlertProps) {
  const [result, setResult] = useState<ContradictionResult | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const checkMutation = useMutation({
    mutationFn: () =>
      apiJson<ContradictionResult>("/persona-training/contradictions", {
        method: "POST",
        body: JSON.stringify({ personaId }),
      }),
    onSuccess: setResult,
  });

  useEffect(() => {
    void checkMutation.mutate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personaId]);

  const visible = result?.contradictions.filter(
    c => !dismissed.has(`${c.entryAId}-${c.entryBId}`)
  ) ?? [];

  if (!result || visible.length === 0) return null;

  return (
    <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">&#x26A0;&#xFE0F;</span>
        <div>
          <p className="text-sm font-semibold text-amber-200">
            {visible.length} Memory Conflict{visible.length === 1 ? "" : "s"} Detected
          </p>
          <p className="text-[11px] text-amber-200/60">
            These memories appear to contradict each other. Review them for accuracy.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {visible.map((c) => (
          <div key={`${c.entryAId}-${c.entryBId}`} className="rounded-xl border border-amber-500/15 bg-amber-500/[0.04] p-4">
            <div className="flex items-start justify-between gap-3 mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-300/80">
                {c.reason}
              </p>
              <button
                type="button"
                onClick={() => setDismissed(prev => new Set([...prev, `${c.entryAId}-${c.entryBId}`]))}
                className="shrink-0 text-amber-200/40 hover:text-amber-200/80 text-xs"
              >
                Dismiss
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-amber-500/[0.04] px-3 py-2 text-[12px] text-[var(--es-text-soft)] border border-amber-500/10">
                {c.entryAContent}
              </div>
              <div className="rounded-lg bg-amber-500/[0.04] px-3 py-2 text-[12px] text-[var(--es-text-soft)] border border-amber-500/10">
                {c.entryBContent}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
