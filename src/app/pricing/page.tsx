import Link from "next/link";
import type { Metadata } from "next";
import { RazorpayPremiumCard } from "@/components/pricing/razorpay-premium-card";
import { PREMIUM_SOFT_PITCH, TrustStrip } from "@/components/trust-strip";

export const metadata: Metadata = {
  title: "Pricing — EchoSoul",
  description: "EchoSoul Free and Premium — calm companion, clear limits, Razorpay checkout.",
};

const freeFeatures = [
  "Up to 20 messages per day",
  "Up to 20 saved memories",
  "Journal & dashboard insights",
  "Detective connection map & activity heatmap",
  "Fast, caring model routing",
];

const premiumFeatures = [
  "Unlimited chat (fair-use)",
  "Unlimited saved memories & intelligence",
  "Richer emotional model tier when available",
  "Priority for new wellbeing tools",
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_30%_0%,rgba(244,114,182,0.14),transparent_45%),radial-gradient(ellipse_at_70%_40%,rgba(167,139,250,0.1),transparent_40%),linear-gradient(180deg,#0c0a12_0%,#0f172a_45%,#0c0a12_100%)] px-4 pb-[max(3rem,env(safe-area-inset-bottom,0px))] pt-12 text-[var(--es-text)] sm:py-16">
      <div className="mx-auto max-w-6xl px-2 sm:px-4">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.3em] text-rose-200/80">
          EchoSoul
        </p>
        <h1 className="mt-3 text-center text-3xl font-semibold tracking-tight text-[var(--es-text)] sm:text-4xl">
          Pricing that stays human
        </h1>
        <p className="mx-auto mt-4 max-w-3xl text-center text-sm leading-relaxed text-[var(--es-text-soft)] lg:text-base">
          Free is intentionally real — enough to feel if EchoSoul is yours. Premium is a quiet
          expansion when you want more room, not pressure.
        </p>

        <TrustStrip className="mx-auto mt-10 max-w-4xl" />

        <p className="mx-auto mt-6 max-w-3xl text-center text-sm leading-relaxed text-rose-100/85 lg:text-base">
          {PREMIUM_SOFT_PITCH}
        </p>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[var(--es-border)] bg-white/[0.04] p-8 shadow-inner shadow-black/20 backdrop-blur-sm">
            <h2 className="text-lg font-medium text-[var(--es-text)]">Free</h2>
            <p className="mt-2 text-4xl font-light tabular-nums text-rose-100">$0</p>
            <p className="mt-1 text-xs text-[var(--es-text-muted)]">Limits enforced in the API today.</p>
            <ul className="mt-8 space-y-3 text-sm text-[var(--es-text-soft)]">
              {freeFeatures.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="mt-0.5 text-emerald-400" aria-hidden>
                    ✓
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/login"
              className="mt-10 block rounded-2xl border border-[var(--es-border-strong)] py-3 text-center text-sm font-medium text-[var(--es-text)] transition hover:border-rose-400/45 hover:bg-white/[0.04]"
            >
              Start free
            </Link>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-rose-400/35 bg-gradient-to-b from-rose-950/55 via-slate-950/90 to-slate-950 p-8 shadow-[0_0_70px_-24px_rgba(244,114,182,0.55)]">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl" aria-hidden />
            <h2 className="text-lg font-medium text-[var(--es-text)]">Premium</h2>
            <p className="mt-2 text-sm leading-relaxed text-rose-100/80">
              Unlock depth with a single checkout. Billed in INR through Razorpay (cards, UPI,
              netbanking, wallets).
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[var(--es-text)]/90">
              {premiumFeatures.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="mt-0.5 text-rose-300" aria-hidden>
                    ✓
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <RazorpayPremiumCard />
            </div>
            <p className="mt-4 text-[10px] leading-relaxed text-rose-200/60">
              Test keys work in Razorpay test mode. Production keys swap in via the same env names
              on the API host — no code change.
            </p>
          </div>
        </div>

        <section className="mt-16 rounded-3xl border border-[var(--es-border)] bg-white/[0.03] p-6 sm:p-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-rose-200/90">
            Questions
          </h2>
          <dl className="mt-6 space-y-5 text-sm text-[var(--es-text-soft)]">
            <div>
              <dt className="font-medium text-[var(--es-text)]">Can I stay on Free?</dt>
              <dd className="mt-1 leading-relaxed">
                Yes. Free stays generous; Premium is only if you want the extra headroom.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--es-text)]">Where do receipts live?</dt>
              <dd className="mt-1 leading-relaxed">
                Razorpay emails your receipt. EchoSoul also marks your account Premium in Settings
                right after a successful payment.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[var(--es-text)]">Refunds?</dt>
              <dd className="mt-1 leading-relaxed">
                Contact support with your Razorpay payment id — we align with Razorpay&apos;s rules
                for your region.
              </dd>
            </div>
          </dl>
        </section>

        <p className="mt-14 text-center text-xs text-[var(--es-text-faint)]">
          <Link href="/dashboard" className="text-rose-300 hover:underline">
            Back to app
          </Link>
          {" · "}
          <Link href="/login" className="text-[var(--es-text-muted)] hover:text-rose-300">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
