"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/contexts/auth-context";
import { apiJson } from "@/lib/api";
import type { WhoAmI } from "@/types/api";
import {
  type UserRole,
  type Permission,
  hasPermission,
  isAtLeastRole,
} from "@/rbac/permissions";

type RbacState = {
  profile: WhoAmI | null;
  role: UserRole | null;
  loading: boolean;
  /** True if user holds the given permission. Always false while loading. */
  can: (permission: Permission) => boolean;
  /** True if user's role is at least `minRole`. Always false while loading. */
  atLeast: (minRole: UserRole) => boolean;
  /**
   * True when the user has an active/trialing paid subscription
   * OR has a privileged role (MODERATOR / ADMIN / SUPERADMIN).
   * Always false while loading.
   */
  isPaid: boolean;
  /** Invalidate cached profile (e.g. after a role change). */
  refresh: () => void;
};

const RbacContext = createContext<RbacState | null>(null);

export function RbacProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<WhoAmI | null>(null);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    apiJson<WhoAmI>("/users/me", { method: "GET" })
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, tick]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const role = profile?.role ?? null;

  const can = useCallback(
    (permission: Permission) => {
      if (!role) return false;
      return hasPermission(role, permission);
    },
    [role],
  );

  const atLeast = useCallback(
    (minRole: UserRole) => {
      if (!role) return false;
      return isAtLeastRole(role, minRole);
    },
    [role],
  );

  const isPaid = useMemo<boolean>(() => {
    if (!profile) return false;
    // Privileged roles always count as paid
    if (role && role !== "USER") return true;
    const sub = profile.subscription;
    if (!sub) return false;
    return (
      (sub.plan === "BASIC" || sub.plan === "PREMIUM") &&
      (sub.status === "ACTIVE" || sub.status === "TRIALING")
    );
  }, [profile, role]);

  const value = useMemo<RbacState>(
    () => ({ profile, role, loading: authLoading || loading, can, atLeast, isPaid, refresh }),
    [profile, role, authLoading, loading, can, atLeast, isPaid, refresh],
  );

  return <RbacContext.Provider value={value}>{children}</RbacContext.Provider>;
}

export function useRbac(): RbacState {
  const ctx = useContext(RbacContext);
  if (!ctx) throw new Error("useRbac must be used within RbacProvider");
  return ctx;
}
