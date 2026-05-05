"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";

const features = [
  {
    icon: "✦",
    title: "Recreate loved ones",
    body: "Describe their voice, personality, and memories. The AI speaks as them — pitch, pace, accent, the words only they used.",
  },
  {
    icon: "◈",
    title: "AI companions",
    body: "Build a companion from scratch — a mentor, a friend, a soft presence for the days when you need one.",
  },
  {
    icon: "◉",
    title: "Memory vault",
    body: "Every conversation, photo, and voice clip you share is stored privately in your account. Nothing is shared with other users.",
  },
  {
    icon: "◌",
    title: "Journal & reflection",
    body: "Write freely. EchoSoul spots patterns in your entries and gently surfaces insights over time.",
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  // Show nothing while checking auth (prevents flash)
  if (loading || user) return null;

  return (
    <div className="min-h-screen" style={{ background: "var(--es-bg)" }}>
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 sm:px-12">
        <span className="es-text-gradient text-lg font-semibold tracking-tight">EchoSoul</span>
        <Link
          href="/login"
          className="es-btn-ghost rounded-full px-5 py-2 text-xs font-medium"
        >
          Sign in
        </Link>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-4xl px-6 pb-16 pt-16 text-center sm:px-12 sm:pt-24">
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--es-text-muted)]">
          AI · Memory · Connection
        </p>
        <h1 className="es-text-gradient mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          Keep their voice alive.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[var(--es-text-soft)] sm:text-lg">
          EchoSoul lets you recreate the people you love as AI companions — or build new ones from scratch. Talk, remember, and heal at your own pace.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/login"
            className="es-btn-brand rounded-full px-8 py-3 text-sm font-semibold"
          >
            Get started free
          </Link>
          <Link
            href="/pricing"
            className="es-btn-ghost rounded-full px-6 py-3 text-sm font-medium"
          >
            See pricing
          </Link>
        </div>
      </section>

      {/* Divider glow */}
      <div
        className="mx-auto h-px max-w-3xl"
        style={{ background: "linear-gradient(90deg, transparent, var(--es-brand-2), transparent)", opacity: 0.3 }}
      />

      {/* Features */}
      <section className="mx-auto max-w-5xl px-6 py-20 sm:px-12">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--es-text-muted)]">
          What you can do
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="es-card-strong rounded-2xl p-6 space-y-3">
              <span
                className="block text-xl"
                style={{ color: "var(--es-brand-2)" }}
              >
                {f.icon}
              </span>
              <h3 className="text-sm font-semibold text-[var(--es-text)]">{f.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--es-text-soft)]">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-3xl px-6 pb-20 sm:px-12">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--es-text-muted)]">
          How it works
        </p>
        <ol className="mt-10 space-y-6">
          {[
            { n: "1", t: "Describe the person", b: "Name, relationship, region, personality, how they spoke. The more detail, the closer the match." },
            { n: "2", t: "Add memories", b: "Upload photos, voice clips, or journal entries. Everything stays in your private vault." },
            { n: "3", t: "Start a conversation", b: "Open a chat and talk. The AI responds as them — in their voice, their style, their warmth." },
          ].map((s) => (
            <li key={s.n} className="flex gap-5">
              <span
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                style={{ background: "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-3))" }}
              >
                {s.n}
              </span>
              <div>
                <p className="text-sm font-medium text-[var(--es-text)]">{s.t}</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">{s.b}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA strip */}
      <section className="border-t border-[var(--es-border)] px-6 py-16 text-center sm:px-12">
        <h2 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">
          Ready to begin?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-[var(--es-text-soft)]">
          Create your first persona in minutes. No credit card required to get started.
        </p>
        <Link
          href="/login"
          className="es-btn-brand mt-8 inline-block rounded-full px-10 py-3 text-sm font-semibold"
        >
          Create a free account
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--es-border)] px-6 py-8 text-center sm:px-12">
        <p className="text-xs text-[var(--es-text-faint)]">
          © {new Date().getFullYear()} EchoSoul. All rights reserved.
          {" · "}
          <Link href="/pricing" className="hover:text-[var(--es-text-muted)]">Pricing</Link>
          {" · "}
          <Link href="/login" className="hover:text-[var(--es-text-muted)]">Sign in</Link>
        </p>
      </footer>
    </div>
  );
}
