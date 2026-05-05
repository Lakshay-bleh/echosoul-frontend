"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-context";

function friendlySignUpError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Sign-up failed.";
  if (/email-already-in-use/i.test(raw)) return "An account with that email already exists. Try signing in instead.";
  if (/weak-password/i.test(raw)) return "Password is too weak — use at least 6 characters.";
  if (/invalid-email/i.test(raw)) return "That email address doesn't look valid.";
  if (/configuration-not-found|CONFIGURATION_NOT_FOUND/i.test(raw))
    return "Firebase Authentication is not configured. Enable Email/Password in Firebase Console → Authentication → Sign-in method.";
  return raw;
}

export default function SignUpPage() {
  const { user, loading, authInitError, signUpEmail, signInGoogle } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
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
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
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
      router.replace("/dashboard");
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--es-bg)] px-6 text-center text-[var(--es-text)]">
        <p className="max-w-2xl text-sm leading-relaxed text-amber-200/95">{authInitError}</p>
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
      <div className="mx-auto w-full max-w-2xl es-card-strong rounded-2xl p-8 shadow-2xl shadow-violet-950/50 sm:p-10 lg:max-w-3xl">
        <h1 className="es-text-gradient text-2xl font-semibold tracking-tight sm:text-3xl">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)] sm:text-base">
          A verification email will be sent after sign-up.
        </p>

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-center text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <label className="block text-xs font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
            Name
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-muted)] focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
              placeholder="Your name"
            />
          </label>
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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
              placeholder="At least 6 characters"
              required
            />
          </label>
          <label className="block text-xs font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
            Confirm password
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition focus:border-[var(--es-border-accent)] focus:ring-2 focus:ring-rose-500/20"
              placeholder="Re-enter password"
              required
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="es-btn-brand w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
          >
            {busy ? "Creating account…" : "Create account"}
          </button>
        </form>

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

        <p className="mt-6 text-center text-sm text-[var(--es-text-soft)]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-rose-300 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      <div className="mx-auto mt-10 w-full max-w-2xl text-left text-xs leading-relaxed text-[var(--es-text-soft)] lg:max-w-3xl">
        <p>By creating an account you agree to use this workspace responsibly.</p>
      </div>
    </div>
  );
}
