"use client";

/**
 * Razorpay checkout button used on the /pricing page.
 * Accepts the currently-selected billing plan (monthly | annual)
 * and passes it to the order endpoint.
 */
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ApiHttpError, apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";

// Window.Razorpay declared in src/types/razorpay.d.ts

function loadRazorpayScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Razorpay checkout."));
    document.body.appendChild(s);
  });
}

interface RazorpayPremiumCardProps {
  plan: "monthly" | "annual";
}

export function RazorpayPremiumCard({ plan }: RazorpayPremiumCardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const uid = user?.uid ?? null;

  const pay = useCallback(async () => {
    setMessage(null);
    if (!uid) {
      setMessage("Sign in first to complete checkout.");
      return;
    }
    setBusy(true);
    try {
      await loadRazorpayScript();
      const Razorpay = window.Razorpay;
      if (!Razorpay) {
        throw new Error("Razorpay checkout is unavailable.");
      }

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

      const instance = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "EchoSoul",
        description: `Premium ${plan} — ${fmt}`,
        theme: { color: "#fb7185" },
        prefill: { email: user?.email ?? undefined },
        handler: async (response: RazorpayHandlerResponse) => {
          setBusy(true);
          try {
            await apiJson("/billing/razorpay/verify", {
              method: "POST",
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            await qc.invalidateQueries({ queryKey: ["me"] });
            await qc.invalidateQueries({ queryKey: ["settings", uid] });
            router.push("/settings?upgraded=1");
          } catch (e) {
            const msg =
              e instanceof ApiHttpError
                ? e.message
                : e instanceof Error
                  ? e.message
                  : "Verification failed.";
            setMessage(msg);
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      instance.open();
    } catch (e) {
      const msg =
        e instanceof ApiHttpError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Could not start checkout.";
      setMessage(msg);
      setBusy(false);
    }
  }, [qc, router, uid, user?.email, plan]);

  if (loading) {
    return (
      <div className="h-12 animate-pulse rounded-2xl bg-white/10" aria-hidden />
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-center">
        <p className="text-sm text-slate-300">Sign in to upgrade with Razorpay.</p>
        <Link
          href="/login?next=/pricing"
          className="mt-3 inline-flex rounded-xl bg-rose-500/90 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400"
        >
          Sign in to continue
        </Link>
      </div>
    );
  }

  const amount = plan === "annual" ? "₹1,999 / year" : "₹249 / month";

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => void pay()}
        className="w-full rounded-2xl bg-gradient-to-r from-rose-500 to-rose-400 px-5 py-3.5 text-center text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(244,114,182,0.75)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Opening checkout…" : `Pay ${amount} with Razorpay`}
      </button>
      <p className="text-center text-[10px] leading-relaxed text-slate-500">
        Cards · UPI · Netbanking · Wallets (India) · Secured by Razorpay
      </p>
      {message ? (
        <p className="rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-center text-xs text-amber-100/95">
          {message}
        </p>
      ) : null}
    </div>
  );
}
