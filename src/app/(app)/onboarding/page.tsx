/**
 * First-run onboarding shown automatically when the user has no personas (see OnboardingGate).
 * Completing step 1 (create a persona) unlocks the rest of the app.
 */
import Link from "next/link";
import { TrustStrip } from "@/components/trust-strip";

export default function OnboardingPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header>
        <Link
          href="/personas/new"
          className="text-xs text-slate-500 hover:text-[var(--es-accent)] hover:underline"
        >
          Skip to create persona →
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-rose-50">
          Welcome — let&apos;s get you set up
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          One quick pass is enough: create a persona first, then the rest of EchoSoul opens up.
          You can always change things later in Personas or Settings.
        </p>
      </header>

      <TrustStrip className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3" />

      <ol className="space-y-6">
        <li className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/90">
            Step 1
          </p>
          <h2 className="mt-1 text-lg font-medium text-rose-50">Create a persona</h2>
          <p className="mt-2 text-sm text-slate-400">
            A persona is the voice you chat with — name, tone, and a short description are enough
            to start.
          </p>
          <Link
            href="/personas/new"
            className="mt-4 inline-flex rounded-xl bg-rose-500/90 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-rose-400"
          >
            New persona
          </Link>
        </li>
        <li className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-300/90">
            Step 2
          </p>
          <h2 className="mt-1 text-lg font-medium text-rose-50">Say hello in chat</h2>
          <p className="mt-2 text-sm text-slate-400">
            From the dashboard, pick your persona and open a conversation. Short messages are
            enough for EchoSoul to learn your rhythm.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-rose-100 transition hover:border-rose-400/40 hover:bg-white/5"
          >
            Go to dashboard
          </Link>
        </li>
        <li className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300/90">
            Step 3
          </p>
          <h2 className="mt-1 text-lg font-medium text-rose-50">Save a memory or journal line</h2>
          <p className="mt-2 text-sm text-slate-400">
            Memories hold moments you want to keep. Journal entries are private reflections — both
            feed your dashboard insights over time.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/memories/new"
              className="inline-flex rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-rose-100 transition hover:border-rose-400/40 hover:bg-white/5"
            >
              New memory
            </Link>
            <Link
              href="/journal/new"
              className="inline-flex rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-violet-100 transition hover:border-violet-400/40 hover:bg-white/5"
            >
              New journal
            </Link>
          </div>
        </li>
      </ol>
    </div>
  );
}
