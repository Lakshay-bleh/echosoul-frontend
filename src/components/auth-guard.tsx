"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, authInitError } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (authInitError) return;
    if (!user) { router.replace("/login"); return; }
    // phone users are verified via OTP; only email-signup users need emailVerified
    if (!user.emailVerified && !user.phoneNumber) { router.replace("/verify-email"); return; }
  }, [user, loading, authInitError, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-950/40 via-slate-950 to-slate-950">
        <p className="text-sm tracking-wide text-rose-100/70">Preparing your space…</p>
      </div>
    );
  }

  if (authInitError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-950/40 via-slate-950 to-slate-950 px-6 text-center">
        <p className="max-w-md text-sm text-amber-100/95">{authInitError}</p>
        <a
          href="/login"
          className="rounded-full border border-white/15 px-4 py-2 text-sm text-rose-100/90 transition hover:border-rose-400/40 hover:bg-white/5"
        >
          Back to sign in
        </a>
      </div>
    );
  }

  if (!user || (!user.emailVerified && !user.phoneNumber)) {
    return null;
  }

  return <>{children}</>;
}
