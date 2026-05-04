/**
 * Legacy /memory-capsules URL — merged into /memories?tab=capsules.
 */
"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function CapsulesRedirectInner() {
  const router = useRouter();
  const sp = useSearchParams();

  useEffect(() => {
    const q = new URLSearchParams();
    q.set("tab", "capsules");
    const pid = sp.get("personaId");
    if (pid) q.set("personaId", pid);
    router.replace(`/memories?${q.toString()}`);
  }, [router, sp]);

  return (
    <div className="py-16 text-center text-sm text-slate-500">Opening memory center…</div>
  );
}

export default function MemoryCapsulesPage() {
  return (
    <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-white/5" />}>
      <CapsulesRedirectInner />
    </Suspense>
  );
}
