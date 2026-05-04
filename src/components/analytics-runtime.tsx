"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  clearSessionMarkers,
  flush,
  markSessionStart,
  track,
  trackSessionDuration,
  trackSignupIfEligible,
} from "@/lib/analytics";
import { useAuth } from "@/contexts/auth-context";

/**
 * Session timing, signup detection, screen views, and unload flush.
 */
export function AnalyticsRuntime({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const prevPath = useRef<string | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    markSessionStart();
    trackSignupIfEligible(user.uid, user.metadata?.creationTime);
  }, [user, loading]);

  useEffect(() => {
    if (!user || loading) return;
    if (prevPath.current && prevPath.current !== pathname) {
      track("navigation", { from: prevPath.current, to: pathname });
    }
    prevPath.current = pathname;
    track("screen_view", { path: pathname });
  }, [pathname, user, loading]);

  useEffect(() => {
    if (!user) return;
    const onPageHide = () => {
      trackSessionDuration();
      void flush(true);
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      clearSessionMarkers();
    }
  }, [user]);

  return <>{children}</>;
}
