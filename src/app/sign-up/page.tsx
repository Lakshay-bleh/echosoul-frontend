"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-context";

function friendlySignUpError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Sign-up failed.";
  if (/email-already-in-use/i.test(raw)) return "An account with that email already exists. Try signing in.";
  if (/weak-password/i.test(raw)) return "Password is too weak — use at least 6 characters.";
  if (/invalid-email/i.test(raw)) return "That email address doesn't look valid.";
  if (/configuration-not-found|CONFIGURATION_NOT_FOUND/i.test(raw))
    return "Firebase Authentication is not configured. Enable Email/Password in Firebase Console.";
  return raw;
}

// ── Right panel ────────────────────────────────────────────────────────────────

function RightPanel() {
  return (
    <div className="relative flex h-full flex-col items-center justify-between overflow-hidden px-10 py-14">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 top-0 h-96 w-96 rounded-full bg-rose-500/15 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      {/* memory cards stack */}
      <div className="relative mt-6 w-full max-w-xs" style={{ height: 240 }}>
        {/* card behind */}
        <div className="absolute left-6 top-6 w-full rounded-2xl border border-white/5 bg-white/[0.04] p-4 shadow-xl">
          <div className="h-3 w-2/3 rounded-full bg-white/10" />
          <div className="mt-2 h-2 w-full rounded-full bg-white/[0.06]" />
          <div className="mt-1.5 h-2 w-4/5 rounded-full bg-white/[0.06]" />
        </div>
        {/* card front */}
        <div className="absolute inset-0 rounded-2xl border border-white/10 bg-white/5 p-5 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-fuchsia-500">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-white/90">New memory added</p>
              <p className="text-[10px] text-white/40">Garden story · just now</p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-white/60">
            &ldquo;She planted roses along the boundary wall every spring. Said it kept the house feeling alive.&rdquo;
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] text-rose-300">Nostalgia</span>
            <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[10px] text-violet-300">Warmth</span>
          </div>
        </div>
      </div>

      {/* stats row */}
      <div className="grid w-full max-w-xs grid-cols-3 gap-3">
        {[
          { label: "Memories", value: "247+" },
          { label: "Personas", value: "12k+" },
          { label: "Stories", value: "89k+" },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-3 text-center">
            <p className="bg-gradient-to-r from-violet-400 to-rose-400 bg-clip-text text-base font-bold text-transparent">{value}</p>
            <p className="mt-0.5 text-[10px] text-white/40">{label}</p>
          </div>
        ))}
      </div>

      {/* tagline */}
      <div className="text-center">
        <p className="text-lg font-semibold leading-snug text-white/90">
          Start preserving{" "}
          <span className="bg-gradient-to-r from-rose-400 to-violet-400 bg-clip-text text-transparent">
            your story.
          </span>
        </p>
        <p className="mt-1.5 text-sm text-white/40">
          Every memory matters. Every voice deserves to be heard.
        </p>
        <div className="mt-5 flex justify-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
          <span className="h-1.5 w-4 rounded-full bg-rose-400" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function SignUpPage() {
  const { user, loading, authInitError, signUpEmail, signInGoogle } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.emailVerified || user.phoneNumber ? "/dashboard" : "/verify-email");
    }
  }, [user, loading, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) { setError("Passwords don't match."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setBusy(true);
    try {
      await signUpEmail(email, password, name.trim() || email.split("@")[0]);
      router.replace("/verify-email");
    } catch (err) {
      setError(friendlySignUpError(err));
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
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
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

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Create account
          </h1>
          <p className="mt-2 text-sm text-[var(--es-text-soft)]">
            A verification email will be sent after sign-up.
          </p>

          {error ? (
            <p className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-950/40 px-4 py-2.5 text-center text-xs text-rose-200">
              {error}
            </p>
          ) : null}

          <form onSubmit={onSubmit} className="mt-7 space-y-3">
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
              placeholder="Your name"
            />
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
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 pr-12 text-sm text-[var(--es-text)] outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                placeholder="Password (min 6 characters)"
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
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
              placeholder="Confirm password"
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-gradient-to-r from-violet-600 to-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Creating account…" : "Create account"}
            </button>
          </form>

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
              className="flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] opacity-40"
              title="Apple sign-in coming soon"
            >
              <svg className="h-5 w-5 text-[var(--es-text)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
            </button>
            <button
              type="button"
              disabled
              className="flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] opacity-40"
              title="Facebook sign-in coming soon"
            >
              <svg className="h-5 w-5 text-[#1877F2]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </button>
          </div>

          <p className="mt-8 text-center text-sm text-[var(--es-text-soft)]">
            Already a member?{" "}
            <Link href="/login" className="font-semibold text-violet-400 underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* ── Right: illustration panel ── */}
      <div className="hidden lg:block lg:w-[48%] xl:w-[52%]">
        <div className="relative h-full rounded-l-[2.5rem] bg-gradient-to-br from-[#120b1f] via-[#1a0d2e] to-[#0f0a1e] ring-1 ring-white/5">
          <RightPanel />
        </div>
      </div>
    </div>
  );
}
