"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ConfirmationResult } from "firebase/auth";
import { useAuth } from "@/contexts/auth-context";

function friendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Sign-in failed.";
  if (/configuration-not-found|CONFIGURATION_NOT_FOUND/i.test(raw))
    return "Firebase Authentication is not configured. Enable sign-in providers in Firebase Console → Authentication → Sign-in method.";
  if (/invalid-phone-number/i.test(raw)) return "Invalid phone number. Use international format, e.g. +91 98765 43210.";
  if (/too-many-requests/i.test(raw)) return "Too many attempts. Please wait a few minutes and try again.";
  if (/invalid-verification-code/i.test(raw)) return "Incorrect OTP. Check the code and try again.";
  if (/code-expired/i.test(raw)) return "OTP expired. Request a new one.";
  if (/user-not-found|INVALID_LOGIN_CREDENTIALS/i.test(raw)) return "No account found with that email.";
  if (/wrong-password/i.test(raw)) return "Incorrect password.";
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
    if (pathOnly === p || pathOnly.startsWith(`${p}/`))
      return query ? `${pathOnly}?${query}` : pathOnly;
  }
  return "/dashboard";
}

type Tab = "email" | "phone";

// ── Right panel illustration ───────────────────────────────────────────────────

function RightPanel() {
  return (
    <div className="relative flex h-full flex-col items-center justify-between overflow-hidden px-10 py-14">
      {/* background glow blobs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-rose-500/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-600/10 blur-2xl" />
      </div>

      {/* top: floating avatar bubbles + swirl */}
      <div className="relative flex w-full items-center justify-center" style={{ height: 260 }}>
        {/* swirl SVG */}
        <svg
          className="absolute inset-0 h-full w-full opacity-20"
          viewBox="0 0 400 260"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M200 130 C200 80 260 60 300 100 C340 140 320 200 270 210 C220 220 160 190 150 140 C140 90 180 50 230 60"
            stroke="url(#swirl1)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M200 130 C200 180 140 200 100 160 C60 120 80 60 130 50 C180 40 240 70 250 120"
            stroke="url(#swirl2)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="swirl1" x1="200" y1="60" x2="340" y2="220" gradientUnits="userSpaceOnUse">
              <stop stopColor="#a855f7" />
              <stop offset="1" stopColor="#ec4899" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="swirl2" x1="200" y1="200" x2="60" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f43f5e" />
              <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* center persona avatar */}
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-rose-500 shadow-lg shadow-violet-500/30 ring-4 ring-white/10">
          <svg className="h-10 w-10 text-white/90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm4.875 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75z" />
          </svg>
          {/* pulse ring */}
          <span className="absolute inset-0 animate-ping rounded-full bg-violet-500/20" />
        </div>

        {/* floating avatar top-left */}
        <div className="absolute left-8 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-400 to-violet-600 ring-2 ring-white/10 shadow-md">
          <svg className="h-6 w-6 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
          </svg>
        </div>

        {/* floating avatar bottom-right */}
        <div className="absolute bottom-4 right-8 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-pink-600 ring-2 ring-white/10 shadow-md">
          <svg className="h-6 w-6 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
          </svg>
        </div>

        {/* floating avatar top-right */}
        <div className="absolute right-12 top-8 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 ring-2 ring-white/10 shadow-md">
          <svg className="h-5 w-5 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
        </div>
      </div>

      {/* middle: floating chat card */}
      <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-white/5 p-4 shadow-xl backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-white/90">Mom</p>
            <p className="text-[11px] text-white/50">Just now</p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-white/70">
          &ldquo;Beta, I was just thinking about you. How are you doing today?&rdquo;
        </p>
        <div className="mt-3 flex items-center gap-1.5">
          <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[10px] font-medium text-violet-300">Memory</span>
          <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-medium text-rose-300">Warmth</span>
        </div>
      </div>

      {/* bottom: tagline */}
      <div className="text-center">
        <p className="text-lg font-semibold leading-snug text-white/90">
          Keep them close,{" "}
          <span className="bg-gradient-to-r from-violet-400 to-rose-400 bg-clip-text text-transparent">
            forever.
          </span>
        </p>
        <p className="mt-1.5 text-sm text-white/40">
          Your memories. Their voice. Always with you.
        </p>

        {/* dot indicators */}
        <div className="mt-5 flex justify-center gap-1.5">
          <span className="h-1.5 w-4 rounded-full bg-violet-400" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const { user, loading, authInitError, signInEmail, signInGoogle } = useAuth();
  const router = useRouter();

  const [afterLogin, setAfterLogin] = useState("/dashboard");
  const [tab, setTab] = useState<Tab>("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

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
      router.replace(user.phoneNumber || user.emailVerified ? afterLogin : "/verify-email");
    }
  }, [user, loading, router, afterLogin]);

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

  async function onSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const [{ RecaptchaVerifier, signInWithPhoneNumber, getAuth }, { getFirebaseApp }] =
        await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
      const auth = getAuth(getFirebaseApp());
      const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current!, { size: "invisible" });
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--es-bg)]">
        <p className="text-sm text-[var(--es-text-soft)]">Loading…</p>
      </div>
    );
  }

  if (authInitError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--es-bg)] px-6 text-center">
        <p className="max-w-2xl text-sm leading-relaxed text-amber-200/95">{authInitError}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--es-bg)] text-[var(--es-text)]">
      {/* invisible reCAPTCHA mount */}
      <div ref={recaptchaContainerRef} />

      {/* ── Left: form ── */}
      <div className="flex flex-1 flex-col justify-center px-8 py-14 sm:px-12 lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-sm">

          {/* logo */}
          <div className="mb-10 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-rose-500">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-wide text-[var(--es-text)]">EchoSoul</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[var(--es-text)] sm:text-4xl">
            Welcome back!
          </h1>
          <p className="mt-2 text-sm text-[var(--es-text-soft)]">
            Sign in to reconnect with your memories and personas.
          </p>

          {/* tabs */}
          <div className="mt-8 flex gap-1 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] p-1">
            {(["email", "phone"] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setTab(t); setError(null); resetPhone(); }}
                className={`flex-1 rounded-full py-1.5 text-xs font-medium capitalize transition ${
                  tab === t
                    ? "bg-gradient-to-r from-violet-600 to-rose-500 text-white shadow"
                    : "text-[var(--es-text-muted)] hover:text-[var(--es-text-soft)]"
                }`}
              >
                {t === "email" ? "Email" : "Phone"}
              </button>
            ))}
          </div>

          {error ? (
            <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-950/40 px-4 py-2.5 text-center text-xs text-rose-200">
              {error}
            </p>
          ) : null}

          {/* ── Email form ── */}
          {tab === "email" && (
            <form onSubmit={onEmailSubmit} className="mt-6 space-y-3">
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                placeholder="Email address"
                required
              />
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 pr-12 text-sm text-[var(--es-text)] outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                  placeholder="Password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--es-text-muted)] hover:text-[var(--es-text-soft)]"
                  tabIndex={-1}
                >
                  {showPw ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>
              <div className="flex justify-end">
                <Link href="/forgot-password" className="text-xs text-[var(--es-text-muted)] underline-offset-4 hover:text-violet-400 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-gradient-to-r from-violet-600 to-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Please wait…" : "Sign in"}
              </button>
            </form>
          )}

          {/* ── Phone form ── */}
          {tab === "phone" && !otpSent && (
            <form onSubmit={onSendOtp} className="mt-6 space-y-3">
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                placeholder="+91 98765 43210"
                required
              />
              <p className="px-1 text-[11px] text-[var(--es-text-muted)]">Include country code, e.g. +1, +91, +44</p>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-gradient-to-r from-violet-600 to-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Sending OTP…" : "Send OTP"}
              </button>
            </form>
          )}

          {tab === "phone" && otpSent && (
            <form onSubmit={onVerifyOtp} className="mt-6 space-y-3">
              <p className="text-xs text-[var(--es-text-soft)]">
                OTP sent to <span className="font-medium text-[var(--es-text)]">{phone}</span>
              </p>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-center text-2xl font-bold tracking-[0.5em] text-[var(--es-text)] outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                placeholder="000000"
                maxLength={6}
                required
              />
              <button
                type="submit"
                disabled={busy || otp.length < 6}
                className="w-full rounded-full bg-gradient-to-r from-violet-600 to-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Verifying…" : "Verify OTP"}
              </button>
              <button type="button" onClick={resetPhone} className="w-full text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text-soft)] underline-offset-4 hover:underline">
                Use a different number
              </button>
            </form>
          )}

          {/* divider */}
          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--es-border)]" />
            </div>
            <div className="relative flex justify-center text-xs text-[var(--es-text-muted)]">
              <span className="bg-[var(--es-bg)] px-3">or continue with</span>
            </div>
          </div>

          {/* social buttons */}
          <div className="flex justify-center gap-4">
            <button
              type="button"
              onClick={() => void onGoogle()}
              disabled={busy}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] transition hover:border-violet-500/40 hover:bg-white/5 disabled:opacity-50"
              title="Continue with Google"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            </button>

            <button
              type="button"
              disabled
              title="Apple sign-in coming soon"
              className="flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] opacity-40"
            >
              <svg className="h-5 w-5 text-[var(--es-text)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
            </button>

            <button
              type="button"
              disabled
              title="Facebook sign-in coming soon"
              className="flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] opacity-40"
            >
              <svg className="h-5 w-5 text-[#1877F2]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </button>
          </div>

          <p className="mt-8 text-center text-sm text-[var(--es-text-soft)]">
            Not a member?{" "}
            <Link href="/sign-up" className="font-semibold text-violet-400 underline-offset-4 hover:underline">
              Register now
            </Link>
          </p>
        </div>
      </div>

      {/* ── Right: illustration panel (hidden on mobile) ── */}
      <div className="hidden lg:block lg:w-[48%] xl:w-[52%]">
        <div className="relative h-full rounded-l-[2.5rem] bg-gradient-to-br from-[#120b1f] via-[#1a0d2e] to-[#0f0a1e] ring-1 ring-white/5">
          <RightPanel />
        </div>
      </div>
    </div>
  );
}
