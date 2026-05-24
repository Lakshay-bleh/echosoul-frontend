"use client";

import Link from "next/link";
import { useState } from "react";
import { RazorpayPremiumCard } from "@/components/pricing/razorpay-premium-card";

/* ── feature lists ──────────────────────────────────────────── */

const freeFeatures = [
  { text: "Up to 20 messages per day", included: true },
  { text: "Up to 20 saved memories", included: true },
  { text: "Journal & dashboard insights", included: true },
  { text: "Connection map & activity heatmap", included: true },
  { text: "Fast, caring model routing", included: true },
  { text: "Unlimited conversations", included: false },
  { text: "Image & audio generation", included: false },
  { text: "Priority AI model access", included: false },
  { text: "Early access to new features", included: false },
];

const premiumFeatures = [
  { text: "Unlimited chat (fair-use)", included: true },
  { text: "Unlimited saved memories & intelligence", included: true },
  { text: "AI image & audio generation", included: true },
  { text: "Journal & dashboard insights", included: true },
  { text: "Connection map & activity heatmap", included: true },
  { text: "Richer emotional model tier", included: true },
  { text: "Priority AI model access", included: true },
  { text: "Early access to new wellbeing tools", included: true },
  { text: "Priority support", included: true },
];

const faqs = [
  {
    q: "Can I stay on Free forever?",
    a: "Yes. Free stays generous — it's designed so you can genuinely experience EchoSoul. Premium is only if you want the extra headroom.",
  },
  {
    q: "How does billing work?",
    a: "Premium is a monthly or annual subscription billed in INR (₹) through Razorpay — India's most trusted payment gateway. Cards, UPI, netbanking and wallets are all supported.",
  },
  {
    q: "What happens when I cancel?",
    a: "Your Premium access continues until the end of the current billing period. After that, your account reverts to Free — your data is never deleted.",
  },
  {
    q: "Can I switch between monthly and annual?",
    a: "Yes. You can upgrade to annual from your Settings at any time and we'll prorate the difference.",
  },
  {
    q: "Refunds?",
    a: "Contact support within 7 days of a charge with your Razorpay payment ID and we'll make it right.",
  },
  {
    q: "Is my payment information safe?",
    a: "All payments are processed directly by Razorpay — EchoSoul never stores your card or bank details. Razorpay is PCI DSS compliant and RBI regulated.",
  },
];

/* ── page ───────────────────────────────────────────────────── */

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--es-bg)] px-4 pb-[max(4rem,env(safe-area-inset-bottom,0px))] pt-12 text-[var(--es-text)] sm:py-16">
      <div className="mx-auto max-w-5xl">

        {/* ── Hero ─────────────────────────────────────────── */}
        <div className="text-center">
          <span className="inline-block rounded-full border border-[var(--es-accent)]/30 bg-[var(--es-accent)]/10 px-3 py-1 text-[10px] font-semibold tracking-[0.25em] text-[var(--es-accent)] uppercase">
            EchoSoul Pricing
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--es-text)] sm:text-4xl lg:text-5xl">
            Simple, honest pricing
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[var(--es-text-soft)] sm:text-base">
            Free is intentionally real — enough to know if EchoSoul fits you.
            Premium quietly removes the limits when you&apos;re ready for more room.
          </p>
        </div>

        {/* ── Billing toggle ───────────────────────────────── */}
        <div className="mt-10 flex items-center justify-center gap-3">
          <span className={`text-sm transition ${!annual ? "text-[var(--es-text)]" : "text-[var(--es-text-muted)]"}`}>
            Monthly
          </span>
          <button
            type="button"
            onClick={() => setAnnual((v) => !v)}
            className={`relative h-6 w-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--es-accent)] ${
              annual ? "bg-[var(--es-accent)]" : "bg-white/20"
            }`}
            aria-pressed={annual}
            aria-label="Toggle annual billing"
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                annual ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
          <span className={`flex items-center gap-1.5 text-sm transition ${annual ? "text-[var(--es-text)]" : "text-[var(--es-text-muted)]"}`}>
            Annual
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
              Save 33%
            </span>
          </span>
        </div>

        {/* ── Pricing cards ────────────────────────────────── */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">

          {/* Free */}
          <div className="flex flex-col rounded-3xl border border-[var(--es-border)] bg-[var(--es-bg-2)]/60 p-8 backdrop-blur-sm">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--es-border)] bg-white/5">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 text-[var(--es-text-soft)]">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                </div>
                <h2 className="text-base font-semibold text-[var(--es-text)]">Free</h2>
              </div>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-semibold tabular-nums text-[var(--es-text)]">₹0</span>
                <span className="mb-1.5 text-sm text-[var(--es-text-muted)]">/ month</span>
              </div>
              <p className="mt-1 text-xs text-[var(--es-text-muted)]">
                No credit card required. Start now.
              </p>
            </div>

            <ul className="mt-8 flex-1 space-y-3">
              {freeFeatures.map((f) => (
                <li key={f.text} className="flex items-start gap-2.5 text-sm">
                  {f.included ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400">
                      <path d="M20 6L9 17l-5-5"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0 text-[var(--es-text-faint)]">
                      <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                  )}
                  <span className={f.included ? "text-[var(--es-text-soft)]" : "text-[var(--es-text-muted)] line-through decoration-[var(--es-text-faint)]"}>
                    {f.text}
                  </span>
                </li>
              ))}
            </ul>

            <Link
              href="/sign-up"
              className="mt-8 block rounded-2xl border border-[var(--es-border-strong)] py-3 text-center text-sm font-medium text-[var(--es-text)] transition hover:border-[var(--es-border-accent)] hover:bg-white/5"
            >
              Get started free
            </Link>
          </div>

          {/* Premium */}
          <div className="relative flex flex-col overflow-hidden rounded-3xl border border-[var(--es-accent)]/40 bg-[var(--es-bg-2)]/60 p-8 shadow-[0_0_60px_-20px_var(--es-accent)] backdrop-blur-sm">
            {/* Glow */}
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[var(--es-accent)]/15 blur-3xl" aria-hidden />

            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--es-accent)]/30 bg-[var(--es-accent)]/15">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 text-[var(--es-accent)]">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    </svg>
                  </div>
                  <h2 className="text-base font-semibold text-[var(--es-text)]">Premium</h2>
                </div>
                <span className="rounded-full border border-[var(--es-accent)]/30 bg-[var(--es-accent)]/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--es-accent)]">
                  MOST POPULAR
                </span>
              </div>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-4xl font-semibold tabular-nums text-[var(--es-text)]">
                  {annual ? "₹167" : "₹249"}
                </span>
                <span className="mb-1.5 text-sm text-[var(--es-text-muted)]">/ month</span>
              </div>
              {annual ? (
                <p className="mt-1 text-xs text-emerald-400">
                  Billed as ₹1,999 / year — save ₹989
                </p>
              ) : (
                <p className="mt-1 text-xs text-[var(--es-text-muted)]">
                  Billed monthly · cancel anytime · paid in INR
                </p>
              )}
            </div>

            <ul className="relative mt-8 flex-1 space-y-3">
              {premiumFeatures.map((f) => (
                <li key={f.text} className="flex items-start gap-2.5 text-sm">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="mt-0.5 h-4 w-4 shrink-0 text-[var(--es-accent)]">
                    <path d="M20 6L9 17l-5-5"/>
                  </svg>
                  <span className="text-[var(--es-text-soft)]">{f.text}</span>
                </li>
              ))}
            </ul>

            <div className="relative mt-8">
              <RazorpayPremiumCard plan={annual ? "annual" : "monthly"} />
            </div>
          </div>
        </div>

        {/* ── Trust row ────────────────────────────────────── */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--es-text-muted)]">
          {[
            { icon: "🔒", text: "Secure INR payments via Razorpay" },
            { icon: "✦", text: "Cancel any time from Settings" },
            { icon: "🇮🇳", text: "Made for India · Priced for India" },
            { icon: "💬", text: "Responsive human support" },
          ].map((t) => (
            <span key={t.text} className="flex items-center gap-1.5">
              <span>{t.icon}</span>
              <span>{t.text}</span>
            </span>
          ))}
        </div>

        {/* ── FAQ ──────────────────────────────────────────── */}
        <section className="mt-16 rounded-3xl border border-[var(--es-border)] bg-[var(--es-bg-2)]/40 p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-[var(--es-text)]">
            Common questions
          </h2>
          <dl className="mt-6 space-y-6">
            {faqs.map((faq) => (
              <div key={faq.q} className="border-t border-[var(--es-border)] pt-5 first:border-0 first:pt-0">
                <dt className="text-sm font-medium text-[var(--es-text)]">{faq.q}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-[var(--es-text-soft)]">
                  {faq.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── Footer links ─────────────────────────────────── */}
        <p className="mt-12 text-center text-xs text-[var(--es-text-faint)]">
          <Link href="/dashboard" className="text-[var(--es-accent)] transition hover:underline">
            ← Back to app
          </Link>
          {" · "}
          <Link href="/sign-up" className="text-[var(--es-text-muted)] transition hover:text-[var(--es-text)]">
            Create account
          </Link>
          {" · "}
          <Link href="/login" className="text-[var(--es-text-muted)] transition hover:text-[var(--es-text)]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
