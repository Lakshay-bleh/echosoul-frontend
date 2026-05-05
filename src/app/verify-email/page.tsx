"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/auth-context";

export default function VerifyEmailPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Poll Firebase every 4 seconds to check if the email was verified
  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace("/login"); return; }
    if (user.emailVerified || user.phoneNumber) { router.replace("/dashboard"); return; }

    pollRef.current = setInterval(async () => {
      try {
        const [{ getAuth }, { getFirebaseApp }] = await Promise.all([
          import("firebase/auth"),
          import("@/lib/firebase"),
        ]);
        await getAuth(getFirebaseApp()).currentUser?.reload();
        if (getAuth(getFirebaseApp()).currentUser?.emailVerified) {
          clearInterval(pollRef.current!);
          router.replace("/dashboard");
        }
      } catch {
        // silent — will retry
      }
    }, 4000);

    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [user, loading, router]);

  async function resendVerification() {
    setResendError(null);
    setResending(true);
    try {
      const [{ sendEmailVerification, getAuth }, { getFirebaseApp }] = await Promise.all([
        import("firebase/auth"),
        import("@/lib/firebase"),
      ]);
      const current = getAuth(getFirebaseApp()).currentUser;
      if (current) await sendEmailVerification(current);
      setResent(true);
    } catch (e) {
      setResendError(e instanceof Error ? e.message : "Failed to resend.");
    } finally {
      setResending(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--es-bg)]">
        <p className="text-sm text-[var(--es-text-soft)]">Loading…</p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 text-[var(--es-text)]">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(80% 60% at 0% 0%, rgba(168,85,247,0.18), transparent 60%), radial-gradient(70% 50% at 100% 0%, rgba(217,70,239,0.12), transparent 60%), linear-gradient(180deg, #0a0612 0%, #0a0612 60%, #120b1f 100%)",
        }}
      />
      <div className="mx-auto w-full max-w-md es-card-strong rounded-2xl p-8 shadow-2xl shadow-violet-950/50 text-center sm:p-10">
        {/* envelope icon */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10 ring-1 ring-rose-500/20">
          <svg className="h-7 w-7 text-rose-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5H4.5a2.25 2.25 0 00-2.25 2.25m19.5 0l-9.75 6.75L2.25 6.75" />
          </svg>
        </div>

        <h1 className="es-text-gradient text-xl font-semibold tracking-tight sm:text-2xl">
          Verify your email
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--es-text-soft)]">
          We sent a verification link to{" "}
          <span className="font-medium text-[var(--es-text)]">{user.email}</span>.
          Open it to activate your account.
        </p>
        <p className="mt-2 text-xs text-[var(--es-text-muted)]">
          This page will redirect automatically once verified.
        </p>

        {resendError ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-sm text-rose-100">
            {resendError}
          </p>
        ) : resent ? (
          <p className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
            Email resent — check your inbox.
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => void resendVerification()}
            disabled={resending || resent}
            className="es-btn-ghost w-full rounded-xl py-2.5 text-sm font-medium disabled:opacity-40"
          >
            {resending ? "Sending…" : resent ? "Email sent" : "Resend verification email"}
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="text-xs text-[var(--es-text-muted)] underline-offset-4 hover:text-[var(--es-text-soft)] hover:underline"
          >
            Sign out and use a different account
          </button>
        </div>
      </div>
    </div>
  );
}
