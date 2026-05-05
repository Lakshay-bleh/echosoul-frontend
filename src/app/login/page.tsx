"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ConfirmationResult } from "firebase/auth";
import { useAuth } from "@/contexts/auth-context";

function friendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Sign-in failed.";
  if (/configuration-not-found|CONFIGURATION_NOT_FOUND/i.test(raw))
    return "Firebase Authentication is not configured. Enable the sign-in providers in Firebase Console → Authentication → Sign-in method.";
  if (/invalid-phone-number/i.test(raw)) return "Invalid phone number. Use international format, e.g. +91 98765 43210.";
  if (/too-many-requests/i.test(raw)) return "Too many attempts. Please wait a few minutes and try again.";
  if (/invalid-verification-code/i.test(raw)) return "Incorrect OTP. Check the code and try again.";
  if (/code-expired/i.test(raw)) return "OTP has expired. Request a new one.";
  return raw;
}

function safeReturnPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  const [pathOnly, query] = raw.split("?", 2);
  if (!pathOnly || pathOnly === "/") return "/dashboard";
  const prefixes = [
    "/dashboard", "/memories", "/journal", "/chat", "/personas",
    "/settings", "/wellbeing", "/pricing", "/onboarding", "/resources",
    "/crisis", "/communities", "/memory-capsules", "/diagnostics",
  ];
  for (const p of prefixes) {
    if (pathOnly === p || pathOnly.startsWith(`${p}/`)) {
      return query ? `${pathOnly}?${query}` : pathOnly;
    }
  }
  return "/dashboard";
}

type Tab = "email" | "phone";

export default function LoginPage() {
  const { user, loading, authInitError, signInEmail, signInGoogle } = useAuth();
  const router = useRouter();

  const [afterLogin, setAfterLogin] = useState("/dashboard");
  const [tab, setTab] = useState<Tab>("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // email state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // phone state
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const confirmRef = useRef<ConfirmationResult | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("next");
    setAfterLogin(safeReturnPath(n));
  }, []);

  useEffect(() => {
    if (!loading && user) {
      // phone users have no emailVerified; email-signup users do
      const dest = user.phoneNumber || user.emailVerified ? afterLogin : "/verify-email";
      router.replace(dest);
    }
  }, [user, loading, router, afterLogin]);

  // ── Email sign-in ──────────────────────────────────────────────────────────────

  async function onEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signInEmail(email, password);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  // ── Google sign-in ─────────────────────────────────────────────────────────────

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  // ── Phone sign-in ──────────────────────────────────────────────────────────────

  async function onSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const [{ RecaptchaVerifier, signInWithPhoneNumber, getAuth }, { getFirebaseApp }] =
        await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
      const auth = getAuth(getFirebaseApp());

      const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current!, {
        size: "invisible",
      });

      confirmRef.current = await signInWithPhoneNumber(auth, phone.trim(), verifier);
      setOtpSent(true);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmRef.current) return;
    setError(null);
    setBusy(true);
    try {
      await confirmRef.current.confirm(otp.trim());
      // useEffect above handles redirect
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  function resetPhone() {
    setOtpSent(false);
    setOtp("");
    confirmRef.current = null;
    setError(null);
  }

  // ── Render ─────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--es-bg)]">
        <p className="text-sm text-[var(--es-text-soft)]">Loading…</p>
      </div>
    );
  }

  if (authInitError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--es-bg)] px-6 text-center text-[var(--es-text)]">
        <p className="max-w-2xl text-sm leading-relaxed text-amber-200/95">{authInitError}</p>
        <p className="max-w-xl text-xs text-[var(--es-text-soft)]">
          Copy values from Firebase Console → Project settings → Your apps → Web app config into{" "}
          <code className="text-[var(--es-text)]">ai-web/.env</code>, then restart the dev server.
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen px-4 py-12 text-[var(--es-text)] sm:px-10 lg:px-16 lg:py-16">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(80% 60% at 0% 0%, rgba(168,85,247,0.18), transparent 60%), radial-gradient(70% 50% at 100% 0%, rgba(217,70,239,0.12), transparent 60%), linear-gradient(180deg, #0a0612 0%, #0a0612 60%, #120b1f 100%)",
        }}
      />

      {/* invisible reCAPTCHA mount point */}
      <div ref={recaptchaContainerRef} />

      <div className="mx-auto w-full max-w-2xl es-card-strong rounded-2xl p-8 shadow-2xl shadow-violet-950/50 sm:p-10 lg:max-w-3xl">
        <h1 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)] sm:text-base">
          Sign in to your EchoSoul workspace.
        </p>

        {/* tabs */}
        <div className="mt-6 flex gap-1 rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] p-1">
          {(["email", "phone"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => { setTab(t); setError(null); resetPhone(); }}
              className={`flex-1 rounded-lg py-2 text-xs font-medium capitalize transition ${
                tab === t
                  ? "bg-[var(--es-overlay)] text-[var(--es-text)] shadow"
                  : "text-[var(--es-text-muted)] hover:text-[var(--es-text-soft)]"
              }`}
            >
              {t === "email" ? "Email" : "Phone"}
            </button>
          ))}
        </div>

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-center text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        {/* ── Email tab ── */}
        {tab === "email" && (
          <form onSubmit={onEmailSubmit} className="mt-6 space-y-4">
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
              Password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
                placeholder="••••••••"
                required
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="es-btn-brand w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
            >
              {busy ? "Please wait…" : "Sign in"}
            </button>
          </form>
        )}

        {/* ── Phone tab ── */}
        {tab === "phone" && !otpSent && (
          <form onSubmit={onSendOtp} className="mt-6 space-y-4">
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
                placeholder="+91 98765 43210"
                required
              />
            </label>
            <p className="text-[11px] text-[var(--es-text-muted)]">
              Include country code, e.g. +1, +91, +44.
            </p>
            <button
              type="submit"
              disabled={busy}
              className="es-btn-brand w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
            >
              {busy ? "Sending OTP…" : "Send OTP"}
            </button>
          </form>
        )}

        {tab === "phone" && otpSent && (
          <form onSubmit={onVerifyOtp} className="mt-6 space-y-4">
            <p className="text-sm text-[var(--es-text-soft)]">
              OTP sent to <span className="font-medium text-[var(--es-text)]">{phone}</span>.
            </p>
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
              Enter OTP
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-center text-xl font-semibold tracking-[0.5em] text-[var(--es-text)] outline-none transition focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
                placeholder="000000"
                maxLength={6}
                required
              />
            </label>
            <button
              type="submit"
              disabled={busy || otp.length < 6}
              className="es-btn-brand w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
            >
              {busy ? "Verifying…" : "Verify OTP"}
            </button>
            <button
              type="button"
              onClick={resetPhone}
              className="w-full text-xs text-[var(--es-text-muted)] underline-offset-4 hover:text-[var(--es-text-soft)] hover:underline"
            >
              Use a different number
            </button>
          </form>
        )}

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[var(--es-border)]" />
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-wider text-[var(--es-text-muted)]">
            <span className="bg-[var(--es-overlay)] px-3">or</span>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void onGoogle()}
          className="es-btn-ghost w-full rounded-xl py-3 text-sm font-medium disabled:opacity-50"
        >
          Continue with Google
        </button>
      </div>

      <div className="mx-auto mt-10 w-full max-w-2xl space-y-3 text-left text-xs leading-relaxed text-[var(--es-text-soft)] lg:max-w-3xl">
        <p>
          Your journal and memories stay on your account. This product is not a substitute for
          professional care — contact local crisis services if you need immediate help.
        </p>
        <p>By continuing you agree to use this workspace responsibly.</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <Link href="/sign-up" className="font-medium text-rose-300 underline-offset-4 hover:underline">
            New here? Create an account
          </Link>
          <Link href="/pricing" className="text-[var(--es-text-soft)] underline-offset-4 hover:text-rose-300 hover:underline">
            See plans & limits
          </Link>
          <Link href="/diagnostics" className="text-[var(--es-text-soft)] underline-offset-4 hover:text-amber-200 hover:underline">
            API not loading? Run diagnostics
          </Link>
        </div>
      </div>
    </div>
  );
}
