"use client";

import { useEffect } from "react";

/**
 * App shell error boundary — catches render errors under (app) after auth/onboarding gates.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-rose-100">Something went wrong</p>
      <p className="max-w-md text-xs leading-relaxed text-slate-400">
        {error.message || "Unexpected error in this section."}
        {error.digest ? ` (${error.digest})` : ""}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-rose-100 transition hover:border-rose-400/40 hover:bg-white/10"
      >
        Try again
      </button>
    </div>
  );
}
