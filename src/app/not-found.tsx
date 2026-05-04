/**
 * Global 404 — App Router shows this when no page matches the URL.
 */
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[radial-gradient(ellipse_at_20%_0%,rgba(244,114,182,0.12),transparent_50%),#0c0a12] px-6 py-16 text-center">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-rose-200/80">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-rose-50">This page isn&apos;t here</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
          This is a missing <strong className="font-medium text-slate-300">page route</strong> in{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">ai-web</code>. Common paths:
          Circles is{" "}
          <Link href="/communities" className="text-rose-200 underline-offset-2 hover:underline">
            /communities
          </Link>{" "}
          (not <code className="text-slate-500">/community</code>).
        </p>
        <p className="mx-auto mt-3 max-w-2xl text-xs leading-relaxed text-slate-500">
          If DevTools shows <code className="text-slate-400">404</code> on{" "}
          <code className="text-slate-400">/v1/…</code>, the Next proxy is reaching a process that is
          not this repo&apos;s Nest API — set <code className="text-slate-400">AI_DEV_API_ORIGIN</code>{" "}
          to your running <code className="text-slate-400">ai/</code> server (see{" "}
          <Link href="/diagnostics" className="text-rose-200/90 underline-offset-2 hover:underline">
            Diagnostics
          </Link>
          ).
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/dashboard"
          className="rounded-xl bg-rose-500/90 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-400"
        >
          Home
        </Link>
        <Link
          href="/communities"
          className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-slate-300 hover:border-rose-400/40"
        >
          Circles
        </Link>
        <Link
          href="/login"
          className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-slate-300 hover:border-rose-400/40"
        >
          Sign in
        </Link>
        <Link
          href="/diagnostics"
          className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-slate-400 hover:border-white/25"
        >
          Diagnostics
        </Link>
      </div>
    </div>
  );
}
