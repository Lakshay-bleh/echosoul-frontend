"use client";

/**
 * In-app upgrade modal. Opens the Razorpay checkout.js overlay on top.
 * No navigation — success shows an inline confirmation, then closes.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ApiHttpError, apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { useUpgradeModal } from "@/contexts/upgrade-modal-context";

// Window.Razorpay declared in src/types/razorpay.d.ts

function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined" || window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Razorpay checkout."));
    document.body.appendChild(s);
  });
}

// ── Feature lists ──────────────────────────────────────────────────────────────

const FREE_FEATURES = [
  "Up to 20 messages / day",
  "Up to 20 saved memories",
  "Journal & dashboard insights",
  "Connection map & activity heatmap",
];

const PREMIUM_FEATURES = [
  "Unlimited chat (fair-use)",
  "Unlimited saved memories & intelligence",
  "AI image & audio generation",
  "Richer emotional model tier",
  "Priority AI model access",
  "Early access to new wellbeing tools",
  "Priority support",
];

// ── Modal ──────────────────────────────────────────────────────────────────────

export function UpgradeModal() {
  const { isOpen, defaultPlan, close } = useUpgradeModal();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [plan, setPlan] = useState<"monthly" | "annual">(defaultPlan);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Sync plan when modal opens with a different default
  useEffect(() => {
    if (isOpen) {
      setPlan(defaultPlan);
      setSuccess(false);
      setError(null);
    }
  }, [isOpen, defaultPlan]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  // Prevent body scroll while open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  if (!isOpen) return null;

  const monthlyPrice = plan === "monthly" ? "₹249" : "₹167";
  const annualSaving = "₹989";

  async function handlePay() {
    if (!user) { setError("Please sign in first."); return; }
    setError(null);
    setBusy(true);
    try {
      await loadRazorpay();
      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error("Razorpay checkout unavailable.");

      const order = await apiJson<{
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
        plan: string;
      }>("/billing/razorpay/order", {
        method: "POST",
        body: JSON.stringify({ plan }),
      });

      const fmt = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: order.currency,
        maximumFractionDigits: 0,
      }).format(order.amount / 100);

      const rz = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "EchoSoul",
        description: `Premium ${plan} — ${fmt}`,
        theme: { color: "#fb7185" },
        prefill: { email: user.email ?? undefined },
        modal: {
          ondismiss: () => setBusy(false),
          backdropclose: false,
        },
        handler: async (response: RazorpayHandlerResponse) => {
          try {
            await apiJson("/billing/razorpay/verify", {
              method: "POST",
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            // Invalidate so subscription state refreshes everywhere
            await qc.invalidateQueries({ queryKey: ["me"] });
            await qc.invalidateQueries({ queryKey: ["settings", user.uid] });
            setSuccess(true);
          } catch (e) {
            setError(
              e instanceof ApiHttpError ? e.message
              : e instanceof Error ? e.message
              : "Verification failed.",
            );
          } finally {
            setBusy(false);
          }
        },
      });
      rz.open();
    } catch (e) {
      setError(
        e instanceof ApiHttpError ? e.message
        : e instanceof Error ? e.message
        : "Could not start checkout.",
      );
      setBusy(false);
    }
  }

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-[9000] flex items-end justify-center sm:items-center"
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      {/* Blur overlay */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" aria-hidden />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Upgrade to Premium"
        className="relative z-10 w-full max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl sm:max-w-lg bg-[#0f0e13] border border-white/10 shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-[#0f0e13]/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">EchoSoul</p>
            <h2 className="text-lg font-semibold text-[var(--es-text)]">Upgrade to Premium</h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-[var(--es-text-muted)] hover:bg-white/10 hover:text-white transition"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="px-6 pb-8 pt-5 space-y-6">

          {success ? (
            /* ── Success state ────────────────────────── */
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
                <svg viewBox="0 0 24 24" className="h-8 w-8 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <p className="text-xl font-semibold text-[var(--es-text)]">You&apos;re Premium!</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">
                  Your {plan} subscription is active. Enjoy unlimited EchoSoul.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="mt-2 rounded-2xl bg-[var(--es-accent)] px-8 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Continue
              </button>
            </div>
          ) : (
            <>
              {/* ── Billing toggle ───────────────────── */}
              <div className="flex items-center justify-center gap-3">
                <span className={`text-sm transition ${plan === "monthly" ? "text-[var(--es-text)]" : "text-[var(--es-text-muted)]"}`}>
                  Monthly
                </span>
                <button
                  type="button"
                  onClick={() => setPlan((p) => p === "monthly" ? "annual" : "monthly")}
                  className={`relative h-6 w-11 rounded-full transition-colors ${plan === "annual" ? "bg-[var(--es-accent)]" : "bg-white/20"}`}
                  aria-pressed={plan === "annual"}
                  aria-label="Toggle annual billing"
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${plan === "annual" ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
                <span className={`flex items-center gap-1.5 text-sm transition ${plan === "annual" ? "text-[var(--es-text)]" : "text-[var(--es-text-muted)]"}`}>
                  Annual
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                    Save {annualSaving}
                  </span>
                </span>
              </div>

              {/* ── Plan cards ───────────────────────── */}
              <div className="grid grid-cols-2 gap-3">
                {/* Free */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <p className="text-xs font-semibold text-[var(--es-text-muted)]">Free</p>
                  <p className="mt-2 text-2xl font-semibold text-[var(--es-text)]">₹0</p>
                  <p className="mt-0.5 text-[10px] text-[var(--es-text-muted)]">forever</p>
                  <ul className="mt-4 space-y-2">
                    {FREE_FEATURES.map((f) => (
                      <li key={f} className="flex items-start gap-1.5 text-[11px] text-[var(--es-text-soft)]">
                        <svg viewBox="0 0 24 24" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2.5}>
                          <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Premium */}
                <div className="relative overflow-hidden rounded-2xl border border-[var(--es-accent)]/40 bg-[var(--es-bg-2)]/60 p-4 shadow-[0_0_40px_-15px_var(--es-accent)]">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[var(--es-accent)]/15 blur-2xl" aria-hidden />
                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[var(--es-accent)]">Premium</p>
                      <span className="rounded-full bg-[var(--es-accent)]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[var(--es-accent)]">POPULAR</span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold text-[var(--es-text)]">{monthlyPrice}</p>
                    <p className="mt-0.5 text-[10px] text-[var(--es-text-muted)]">
                      {plan === "annual" ? "per month, billed ₹1,999/yr" : "per month"}
                    </p>
                    <ul className="mt-4 space-y-2">
                      {PREMIUM_FEATURES.map((f) => (
                        <li key={f} className="flex items-start gap-1.5 text-[11px] text-[var(--es-text-soft)]">
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--es-accent)]" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* ── Pay button ───────────────────────── */}
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={busy || !user}
                  onClick={() => void handlePay()}
                  className="w-full rounded-2xl bg-gradient-to-r from-rose-500 to-rose-400 px-5 py-3.5 text-center text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(244,114,182,0.75)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy
                    ? "Opening checkout…"
                    : `Pay ₹${plan === "annual" ? "1,999" : "249"} with Razorpay`}
                </button>

                {!user ? (
                  <p className="text-center text-xs text-[var(--es-text-muted)]">
                    <a href="/login?next=/dashboard" className="text-[var(--es-accent)] hover:underline">Sign in</a> to upgrade
                  </p>
                ) : (
                  <p className="text-center text-[11px] text-[var(--es-text-muted)]">
                    Cards · UPI · Netbanking · Wallets &nbsp;·&nbsp; Secured by Razorpay &nbsp;·&nbsp; Cancel anytime
                  </p>
                )}

                {error ? (
                  <p className="rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2.5 text-center text-xs text-amber-100">
                    {error}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
