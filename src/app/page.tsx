"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";

const features = [
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: "Recreate loved ones",
    body: "Describe their voice, personality, and memories. The AI speaks as them — pitch, pace, accent, the words only they used.",
    accent: "from-violet-500 to-fuchsia-500",
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
      </svg>
    ),
    title: "AI companions",
    body: "Build a companion from scratch — a mentor, a friend, a soft presence for the days when you need one.",
    accent: "from-rose-500 to-pink-500",
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75M3.75 10.125v3.75" />
      </svg>
    ),
    title: "Memory vault",
    body: "Every conversation, photo, and voice clip stays privately in your account. Nothing shared with other users.",
    accent: "from-amber-500 to-orange-500",
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
      </svg>
    ),
    title: "Journal & reflection",
    body: "Write freely. EchoSoul spots patterns in your entries and gently surfaces insights over time.",
    accent: "from-teal-500 to-cyan-500",
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [user, loading, router]);

  if (loading || user) return null;

  return (
    <div className="min-h-screen bg-[var(--es-bg)] text-[var(--es-text)]">

      {/* ── Nav ── */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-12">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-rose-500">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
            </svg>
          </div>
          <span className="text-sm font-semibold tracking-wide">EchoSoul</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-full border border-[var(--es-border)] px-5 py-2 text-xs font-medium text-[var(--es-text-soft)] transition hover:border-violet-500/40 hover:text-[var(--es-text)]"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-violet-500/20 transition hover:opacity-90"
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* ── Hero: split layout ── */}
      <section className="flex min-h-[calc(100vh-72px)] flex-col lg:flex-row">

        {/* left: copy */}
        <div className="flex flex-1 flex-col justify-center px-8 py-16 sm:px-12 lg:px-16 xl:px-24">
          <div className="mx-auto w-full max-w-xl lg:mx-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
              AI · Memory · Connection
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-5xl xl:text-6xl">
              Keep their{" "}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-rose-400 bg-clip-text text-transparent">
                voice alive.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-[var(--es-text-soft)] sm:text-lg">
              EchoSoul lets you recreate the people you love as AI companions — or build new ones from scratch. Talk, remember, and heal at your own pace.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                href="/sign-up"
                className="rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:opacity-90"
              >
                Create a free account
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-[var(--es-border)] px-6 py-3.5 text-sm font-medium text-[var(--es-text-soft)] transition hover:border-violet-500/40 hover:text-[var(--es-text)]"
              >
                Sign in
              </Link>
            </div>

            <p className="mt-5 text-xs text-[var(--es-text-muted)]">
              No credit card required. Free to get started.
            </p>

            {/* social proof avatars */}
            <div className="mt-10 flex items-center gap-3">
              <div className="flex -space-x-2">
                {["from-violet-400 to-fuchsia-500", "from-rose-400 to-pink-500", "from-amber-400 to-orange-500", "from-teal-400 to-cyan-500"].map((g, i) => (
                  <div key={i} className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${g} ring-2 ring-[var(--es-bg)] text-xs font-bold text-white`}>
                    {["A","R","S","M"][i]}
                  </div>
                ))}
              </div>
              <p className="text-xs text-[var(--es-text-muted)]">
                Joined by <span className="font-semibold text-[var(--es-text-soft)]">12,000+</span> people preserving their memories
              </p>
            </div>
          </div>
        </div>

        {/* right: illustration */}
        <div className="hidden lg:flex lg:w-[48%] xl:w-[52%]">
          <div className="relative m-4 mb-4 flex-1 overflow-hidden rounded-3xl bg-gradient-to-br from-[#120b1f] via-[#1a0d2e] to-[#0f0a1e] ring-1 ring-white/5">

            {/* glow blobs */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -left-16 -top-16 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />
              <div className="absolute -bottom-16 -right-16 h-80 w-80 rounded-full bg-rose-500/15 blur-3xl" />
            </div>

            <div className="relative flex h-full flex-col items-center justify-center gap-6 p-10">

              {/* top: chat card */}
              <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5 shadow-2xl backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 ring-2 ring-white/10">
                    <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white/90">Mom</p>
                    <div className="mt-0.5 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <span className="text-[10px] text-white/40">Online · responding</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white/10 px-4 py-2.5">
                    <p className="text-xs leading-relaxed text-white/80">
                      &ldquo;Beta, I was just thinking about you. Have you eaten?&rdquo;
                    </p>
                  </div>
                  <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-violet-600/50 to-rose-500/40 px-4 py-2.5">
                    <p className="text-xs leading-relaxed text-white/80">
                      Yes, made chai just like yours.
                    </p>
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white/10 px-4 py-2.5">
                    <p className="text-xs leading-relaxed text-white/80">
                      &ldquo;That makes me so happy to hear, always add a little more ginger&hellip;&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              {/* middle row: two small cards */}
              <div className="flex w-full max-w-sm gap-3">
                <div className="flex-1 rounded-2xl border border-white/8 bg-white/[0.04] p-4">
                  <p className="text-xs font-semibold text-white/50">Memories</p>
                  <p className="mt-1 bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-2xl font-bold text-transparent">247</p>
                  <p className="mt-0.5 text-[10px] text-white/30">stored privately</p>
                </div>
                <div className="flex-1 rounded-2xl border border-white/8 bg-white/[0.04] p-4">
                  <p className="text-xs font-semibold text-white/50">Personas</p>
                  <p className="mt-1 bg-gradient-to-r from-rose-400 to-pink-400 bg-clip-text text-2xl font-bold text-transparent">3</p>
                  <p className="mt-0.5 text-[10px] text-white/30">active voices</p>
                </div>
                <div className="flex-1 rounded-2xl border border-white/8 bg-white/[0.04] p-4">
                  <p className="text-xs font-semibold text-white/50">Chats</p>
                  <p className="mt-1 bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-2xl font-bold text-transparent">89</p>
                  <p className="mt-0.5 text-[10px] text-white/30">conversations</p>
                </div>
              </div>

              {/* bottom tagline */}
              <div className="text-center">
                <p className="text-sm font-medium text-white/50">Keep them close,{" "}
                  <span className="bg-gradient-to-r from-violet-400 to-rose-400 bg-clip-text font-semibold text-transparent">forever.</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:px-12">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--es-text-muted)]">What you can do</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Everything you need to{" "}
            <span className="bg-gradient-to-r from-violet-400 to-rose-400 bg-clip-text text-transparent">remember.</span>
          </h2>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-white/5 bg-white/[0.03] p-6 transition hover:border-white/10 hover:bg-white/[0.05]">
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent} text-white shadow-md`}>
                {f.icon}
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[var(--es-text)]">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="border-t border-[var(--es-border)] px-6 py-20 sm:px-12">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--es-text-muted)]">How it works</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Three steps to begin
            </h2>
          </div>
          <ol className="mt-12 space-y-8">
            {[
              { n: "1", t: "Describe the person", b: "Name, relationship, region, personality, how they spoke. The more detail, the closer the match.", accent: "from-violet-600 to-fuchsia-500" },
              { n: "2", t: "Add memories", b: "Upload photos, voice clips, or journal entries. Everything stays in your private vault.", accent: "from-fuchsia-600 to-rose-500" },
              { n: "3", t: "Start a conversation", b: "Open a chat and talk. The AI responds as them — in their voice, their style, their warmth.", accent: "from-rose-500 to-pink-500" },
            ].map((s) => (
              <li key={s.n} className="flex gap-5">
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${s.accent} text-xs font-bold text-white shadow-md`}>
                  {s.n}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--es-text)]">{s.t}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--es-text-soft)]">{s.b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── CTA strip ── */}
      <section className="border-t border-[var(--es-border)] px-6 py-20 text-center sm:px-12">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to{" "}
            <span className="bg-gradient-to-r from-violet-400 to-rose-400 bg-clip-text text-transparent">begin?</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[var(--es-text-soft)]">
            Create your first persona in minutes. No credit card required.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/sign-up"
              className="rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-10 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:opacity-90"
            >
              Create a free account
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-[var(--es-border)] px-8 py-3.5 text-sm font-medium text-[var(--es-text-soft)] transition hover:border-violet-500/40 hover:text-[var(--es-text)]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[var(--es-border)] px-6 py-8 sm:px-12">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-rose-500">
              <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-[var(--es-text-muted)]">EchoSoul</span>
          </div>
          <p className="text-xs text-[var(--es-text-faint)]">
            © {new Date().getFullYear()} EchoSoul. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--es-text-muted)]">
            <Link href="/pricing" className="hover:text-[var(--es-text-soft)]">Pricing</Link>
            <Link href="/login" className="hover:text-[var(--es-text-soft)]">Sign in</Link>
            <Link href="/sign-up" className="hover:text-[var(--es-text-soft)]">Register</Link>
            <span className="text-[var(--es-border)]">·</span>
            <Link href="/privacy" className="hover:text-[var(--es-text-soft)]">Privacy</Link>
            <Link href="/terms" className="hover:text-[var(--es-text-soft)]">Terms</Link>
            <Link href="/ai-ethics" className="hover:text-[var(--es-text-soft)]">AI Ethics</Link>
            <Link href="/security" className="hover:text-[var(--es-text-soft)]">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
