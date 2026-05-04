/**
 * Public connectivity check: Nest `/v1/health` plus same-origin paths that often show as 404 in
 * DevTools (manifest, sitemap, favicon). No sign-in required.
 */
"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { apiUrl, describeApiRoutingForBrowser } from "@/lib/api";

const STATIC_PROBE_PATHS = [
  "/favicon.ico",
  "/robots.txt",
  "/manifest.webmanifest",
  "/sitemap.xml",
  "/login",
  "/diagnostics",
] as const;

type StaticRow = { path: string; status: number; note: string };

type CheckState =
  | { phase: "idle" }
  | { phase: "loading" }
  | {
      phase: "done";
      url: string;
      httpStatus: number;
      rawBody: string;
      ok: boolean;
      hint: string | null;
    }
  | { phase: "error"; message: string };

export default function DiagnosticsPage() {
  const [state, setState] = useState<CheckState>({ phase: "idle" });
  const [staticRows, setStaticRows] = useState<StaticRow[] | null>(null);
  const [staticBusy, setStaticBusy] = useState(false);

  const runStaticProbe = useCallback(async () => {
    setStaticBusy(true);
    setStaticRows(null);
    const rows: StaticRow[] = [];
    for (const path of STATIC_PROBE_PATHS) {
      try {
        let res = await fetch(path, { method: "HEAD", cache: "no-store" });
        if (res.status === 405) {
          res = await fetch(path, { method: "GET", cache: "no-store" });
        }
        const ok =
          res.ok ||
          res.status === 304 ||
          res.status === 307 ||
          res.status === 308;
        rows.push({
          path,
          status: res.status,
          note: ok ? "ok" : res.status === 404 ? "404 — missing route or file" : "unexpected",
        });
      } catch (e) {
        rows.push({
          path,
          status: 0,
          note: e instanceof Error ? e.message : "fetch failed",
        });
      }
    }
    setStaticRows(rows);
    setStaticBusy(false);
  }, []);

  const run = useCallback(async () => {
    const url = apiUrl("/health");
    setState({ phase: "loading" });
    try {
      const res = await fetch(url, { method: "GET", credentials: "include" });
      const text = await res.text();
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        parsed = {};
      }
      const statusOk = parsed.status === "ok";
      const serviceOk = parsed.service === "neuronerp-ai";
      const foreignBuild =
        typeof parsed.buildId === "string" || typeof parsed.buildId === "number";
      let hint: string | null = null;
      if (res.ok && statusOk && serviceOk) {
        hint = null;
      } else if (res.ok && statusOk && !serviceOk) {
        if (foreignBuild) {
          hint =
            "Health JSON looks like a different app on this port (unexpected fields). In ai-web/.env.local set NEXT_PUBLIC_API_URL to this repo’s Nest (e.g. http://127.0.0.1:3010/v1) or clear it and set AI_DEV_API_ORIGIN to match `npm run start:dev:3010` in ai/.";
        } else {
          hint =
            'Expected `{"status":"ok","service":"neuronerp-ai"}`. Point NEXT_PUBLIC_API_URL / AI_DEV_API_ORIGIN at the neuronerp `ai` server you just started.';
        }
      } else if (!res.ok) {
        hint = `HTTP ${res.status}. Start Nest from ai/, check port, CORS_ORIGIN in ai/.env, and that this URL is correct.`;
      } else {
        hint = "Unexpected health payload.";
      }
      setState({
        phase: "done",
        url,
        httpStatus: res.status,
        rawBody: text.slice(0, 800),
        ok: res.ok && statusOk && serviceOk,
        hint,
      });
    } catch (e) {
      setState({
        phase: "error",
        message: e instanceof Error ? e.message : String(e),
      });
    }
  }, []);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 bg-slate-950 px-4 py-12 text-slate-100 sm:px-8">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-400/90">
          Diagnostics
        </p>
        <h1 className="mt-2 text-xl font-semibold text-rose-50">API reachability</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {describeApiRoutingForBrowser()}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void run()}
          className="rounded-xl bg-rose-500/90 px-4 py-3 text-sm font-medium text-white transition hover:bg-rose-400"
        >
          {state.phase === "loading" ? "Checking…" : "Check API (/v1/health)"}
        </button>
        <button
          type="button"
          onClick={() => void runStaticProbe()}
          disabled={staticBusy}
          className="rounded-xl border border-white/15 px-4 py-3 text-sm text-slate-200 transition hover:border-rose-400/40 disabled:opacity-40"
        >
          {staticBusy ? "Probing…" : "Check common paths (404 hunt)"}
        </button>
      </div>

      {staticRows ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
          <p className="font-medium text-slate-200">Same-origin paths</p>
          <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-slate-400">
            {staticRows.map((r) => (
              <li key={r.path} className="flex flex-wrap justify-between gap-2">
                <span className="text-rose-200/90">{r.path}</span>
                <span className={r.status === 404 ? "text-amber-300" : "text-slate-300"}>
                  {r.status || "—"} · {r.note}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {state.phase === "done" ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.ok
              ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-100/95"
              : "border-amber-500/40 bg-amber-950/30 text-amber-100/95"
          }`}
        >
          <p className="font-medium">{state.ok ? "OK — neuronerp API in path." : "Problem detected"}</p>
          <p className="mt-2 font-mono text-[11px] text-slate-300">GET {state.url}</p>
          <p className="mt-1 font-mono text-[11px] text-slate-400">HTTP {state.httpStatus}</p>
          <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-black/40 p-3 text-[10px] text-slate-300">
            {state.rawBody}
          </pre>
          {state.hint ? (
            <p className="mt-3 text-xs leading-relaxed text-amber-50/95">{state.hint}</p>
          ) : null}
        </div>
      ) : null}

      {state.phase === "error" ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-100/95">
          <p className="font-medium">Request failed</p>
          <p className="mt-2 font-mono text-xs">{state.message}</p>
        </div>
      ) : null}

      <div className="space-y-2 text-xs leading-relaxed text-slate-500">
        <p>
          From repo root: <span className="font-mono text-slate-400">cd ai && npm run start:dev:3010</span>{" "}
          then in <span className="font-mono">ai-web/.env.local</span> set{" "}
          <span className="font-mono text-slate-400">AI_DEV_API_ORIGIN</span> and{" "}
          <span className="font-mono text-slate-400">NEXT_PUBLIC_API_URL</span> to that port if another app
          uses 3000.
        </p>
        <p>
          API tests: <span className="font-mono text-slate-400">cd ai && npm run test:dashboard</span>
        </p>
      </div>

      <Link href="/login" className="text-sm text-rose-300/90 underline-offset-2 hover:underline">
        ← Back to sign in
      </Link>
    </div>
  );
}
