/**
 * First-run routing: when the user has no personas, only /onboarding, /personas/new, and
 * /settings are reachable; all other (app) routes redirect to /onboarding. Once at least one
 * persona exists, /onboarding redirects to the dashboard. "Setup" is not a sidebar item.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { Persona } from "@/types/api";

function isOnboardingExempt(pathname: string): boolean {
  if (pathname === "/onboarding" || pathname.startsWith("/onboarding/")) return true;
  if (pathname === "/personas/new" || pathname.startsWith("/personas/new/")) return true;
  if (pathname === "/settings" || pathname.startsWith("/settings/")) return true;
  // Reachable while the persona gate runs or before first persona exists (no dead spinner → 404).
  if (pathname === "/resources" || pathname.startsWith("/resources/")) return true;
  if (pathname === "/crisis" || pathname.startsWith("/crisis/")) return true;
  if (pathname === "/communities" || pathname.startsWith("/communities/")) return true;
  if (pathname === "/memory-capsules" || pathname.startsWith("/memory-capsules/")) return true;
  return false;
}

function GateLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-violet-950/80 via-slate-950 to-slate-950">
      <p className="text-sm tracking-wide text-slate-400">Preparing your workspace…</p>
    </div>
  );
}

export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const uid = user?.uid ?? null;

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 45_000,
    refetchOnWindowFocus: false,
  });

  const exempt = isOnboardingExempt(pathname);
  const resolved = !!uid && !personasQuery.isLoading && !personasQuery.isError;
  const hasPersonas = (personasQuery.data?.length ?? 0) > 0;

  useEffect(() => {
    if (!resolved) return;
    if (!hasPersonas && !isOnboardingExempt(pathname)) {
      router.replace("/onboarding");
      return;
    }
    if (hasPersonas && (pathname === "/onboarding" || pathname.startsWith("/onboarding/"))) {
      router.replace("/dashboard");
    }
  }, [resolved, hasPersonas, pathname, router]);

  if (personasQuery.isError) {
    return <AppShell>{children}</AppShell>;
  }

  if (uid && personasQuery.isLoading && !exempt) {
    return <GateLoading />;
  }

  if (uid && resolved && !hasPersonas && !exempt) {
    return <GateLoading />;
  }

  return <AppShell>{children}</AppShell>;
}
