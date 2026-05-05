"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-context";

function friendlySignInError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Sign-in failed.";
  if (/configuration-not-found|CONFIGURATION_NOT_FOUND/i.test(raw)) {
    return (
      "Firebase Authentication is not set up for this Firebase project (or sign-in providers are disabled). " +
      "In Firebase Console: Build → Authentication → Get started, then enable Email/Password and Google. " +
      "Confirm every value in ai-web/.env matches Project settings → Your apps → Web app config, then restart the dev server."
    );
  }
  return raw;
}

/** Only in-app paths — avoids `?next=/typo` sending people to Next’s 404 after sign-in. */
function safeReturnPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  const [pathOnly, query] = raw.split("?", 2);
  if (!pathOnly || pathOnly === "/") return "/dashboard";
  const prefixes = [
    "/dashboard",
    "/memories",
    "/journal",
    "/chat",
    "/personas",
    "/settings",
    "/wellbeing",
    "/pricing",
    "/onboarding",
    "/resources",
    "/crisis",
    "/communities",
    "/memory-capsules",
    "/diagnostics",
  ];
  for (const p of prefixes) {
    if (pathOnly === p || pathOnly.startsWith(`${p}/`)) {
      return query ? `${pathOnly}?${query}` : pathOnly;
    }
  }
  return "/dashboard";
}

const loginShell =
  "relative min-h-screen px-4 py-12 text-[var(--es-text)] sm:px-10 lg:px-16 lg:py-16";

export default function LoginPage() {
  const { user, loading, authInitError, signInEmail, signInGoogle } = useAuth();
  const router = useRouter();
  const [afterLogin, setAfterLogin] = useState("/dashboard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("next");
    setAfterLogin(safeReturnPath(n));
  }, []);

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.emailVerified ? afterLogin : "/verify-email");
    }
  }, [user, loading, router, afterLogin]);

  async function onEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signInEmail(email, password);
      // redirect handled by the useEffect watching `user`
    } catch (err) {
      setError(friendlySignInError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      await signInGoogle();
      router.replace(afterLogin);
    } catch (err) {
      setError(friendlySignInError(err));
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
        <p className="max-w-xl text-xs text-[var(--es-text-soft)]">
          Copy values from Firebase Console → Project settings → Your apps → Web app, into{" "}
          <code className="text-[var(--es-text)]">ai-web/.env</code> (see <code className="text-[var(--es-text)]">.env.example</code>
          ), then restart <code className="text-[var(--es-text)]">npm run dev</code>.
        </p>
      </div>
    );
  }

  return (
    <div className={loginShell}>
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
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)] sm:text-base">
          Sign in to your EchoSoul workspace.
        </p>

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-center text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        <form onSubmit={onEmailSubmit} className="mt-8 space-y-4">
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

        <div className="mt-6 rounded-xl border border-dashed border-[var(--es-border-strong)] bg-white/[0.03] px-4 py-3 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--es-text-muted)]">
            Phone sign-in
          </p>
          <button
            type="button"
            disabled
            title="Phone OTP is not wired yet — use email or Google."
            className="mt-2 w-full cursor-not-allowed rounded-lg border border-[var(--es-border)] py-2 text-xs text-[var(--es-text-muted)]"
          >
            Coming soon
          </button>
        </div>
      </div>
      <div className="mx-auto mt-10 w-full max-w-2xl space-y-3 text-left text-xs leading-relaxed text-[var(--es-text-soft)] lg:max-w-3xl">
        <p>
          Your journal and memories stay on your account. This product is not a substitute for
          professional care — contact local crisis services if you need immediate help.
        </p>
        <p>By continuing you agree to use this workspace responsibly.</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
          <Link
            href="/sign-up"
            className="font-medium text-rose-300 underline-offset-4 hover:underline"
          >
            New here? Create an account
          </Link>
          <Link
            href="/pricing"
            className="text-[var(--es-text-soft)] underline-offset-4 hover:text-rose-300 hover:underline"
          >
            See plans & limits
          </Link>
          <Link
            href="/diagnostics"
            className="text-[var(--es-text-soft)] underline-offset-4 hover:text-amber-200 hover:underline"
          >
            API not loading? Run diagnostics
          </Link>
        </div>
      </div>
    </div>
  );
}
