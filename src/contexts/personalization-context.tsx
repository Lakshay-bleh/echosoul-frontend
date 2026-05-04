/**
 * Loads appearance preferences (wallpapers, overlay, pattern) from GET /v1/settings for AppShell.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { SettingsOverview } from "@/types/api";

export type AppearancePattern = "none" | "dots" | "grid" | "constellation";

export type PersonalizationState = {
  wallpaperDashboardUrl: string | null;
  wallpaperChatUrl: string | null;
  appearanceOverlay: number;
  appearancePattern: AppearancePattern;
  isLoading: boolean;
  /** Invalidate after PATCH preferences (e.g. from memory detail). */
  refresh: () => Promise<unknown>;
};

const PersonalizationContext = createContext<PersonalizationState | null>(null);

export function PersonalizationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const settingsQuery = useQuery({
    queryKey: ["settings", uid],
    queryFn: () => apiJson<SettingsOverview>("/settings", { method: "GET" }),
    enabled: !!uid,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const prefs = settingsQuery.data?.preferences;

  const refresh = useCallback(
    () => settingsQuery.refetch(),
    [settingsQuery],
  );

  const value = useMemo((): PersonalizationState => {
    const patternRaw = prefs?.appearancePattern?.trim().toLowerCase() ?? "none";
    const pattern: AppearancePattern =
      patternRaw === "dots" ||
      patternRaw === "grid" ||
      patternRaw === "constellation"
        ? patternRaw
        : "none";
    return {
      wallpaperDashboardUrl: prefs?.wallpaperDashboardUrl?.trim() || null,
      wallpaperChatUrl: prefs?.wallpaperChatUrl?.trim() || null,
      appearanceOverlay:
        typeof prefs?.appearanceOverlay === "number"
          ? Math.min(100, Math.max(0, prefs.appearanceOverlay))
          : 52,
      appearancePattern: pattern,
      isLoading: !!uid && settingsQuery.isLoading,
      refresh,
    };
  }, [prefs, uid, settingsQuery.isLoading, refresh]);

  return (
    <PersonalizationContext.Provider value={value}>
      {children}
    </PersonalizationContext.Provider>
  );
}

export function usePersonalization(): PersonalizationState {
  const ctx = useContext(PersonalizationContext);
  if (!ctx) {
    return {
      wallpaperDashboardUrl: null,
      wallpaperChatUrl: null,
      appearanceOverlay: 52,
      appearancePattern: "none",
      isLoading: false,
      refresh: async () => undefined,
    };
  }
  return ctx;
}
