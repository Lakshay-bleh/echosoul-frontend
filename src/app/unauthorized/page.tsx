"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRbac } from "@/contexts/rbac-context";

export default function UnauthorizedPage() {
  const router = useRouter();
  const { role } = useRbac();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-950/40 via-slate-950 to-slate-950 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/10">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          className="h-8 w-8 text-rose-400"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-rose-100">
          Access denied
        </h1>
        <p className="max-w-sm text-sm text-rose-100/60">
          You don&apos;t have permission to view this page.
          {role ? (
            <>
              {" "}
              Your current role is{" "}
              <span className="font-semibold text-rose-200">{role}</span>.
            </>
          ) : null}
        </p>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-full border border-white/15 px-4 py-2 text-sm text-rose-100/80 transition hover:border-rose-400/30 hover:bg-white/5"
        >
          ← Go back
        </button>
        <Link
          href="/dashboard"
          className="rounded-full border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-200 transition hover:bg-rose-500/20"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
