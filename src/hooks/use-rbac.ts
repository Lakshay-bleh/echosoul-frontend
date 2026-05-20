"use client";

import { useRbac } from "@/contexts/rbac-context";
import type { Permission, UserRole } from "@/rbac/permissions";

/** Returns the current user's role, or null while loading. */
export function useRole(): UserRole | null {
  return useRbac().role;
}

/** Returns true if the current user holds `permission`. */
export function usePermission(permission: Permission): boolean {
  return useRbac().can(permission);
}

/** Returns true if the current user's role is at least `minRole`. */
export function useAtLeastRole(minRole: UserRole): boolean {
  return useRbac().atLeast(minRole);
}

/** Returns true if the RBAC profile is still loading. */
export function useRbacLoading(): boolean {
  return useRbac().loading;
}
