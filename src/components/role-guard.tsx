"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useRbac } from "@/contexts/rbac-context";
import type { Permission, UserRole } from "@/rbac/permissions";

type RoleGuardProps = {
  children: React.ReactNode;
  /** Redirect to this path instead of showing fallback (client-side). */
  redirectTo?: string;
  /** Custom fallback rendered when the check fails (after loading). */
  fallback?: React.ReactNode;
} & (
  | { minRole: UserRole; permission?: never }
  | { permission: Permission; minRole?: never }
);

const DefaultFallback = () => (
  <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
    <p className="text-sm font-semibold text-rose-300">Access denied</p>
    <p className="max-w-xs text-xs text-[var(--es-text-muted)]">
      You don&apos;t have permission to view this content.
    </p>
  </div>
);

/**
 * Renders children only when the current user satisfies either a minimum role
 * or a specific permission. Shows a fallback (or redirects) otherwise.
 *
 * @example
 * <RoleGuard minRole="ADMIN">…</RoleGuard>
 * <RoleGuard permission={Permission.ADMIN_VIEW_USERS} redirectTo="/unauthorized">…</RoleGuard>
 */
export function RoleGuard({
  children,
  minRole,
  permission,
  redirectTo,
  fallback,
}: RoleGuardProps) {
  const { loading, can, atLeast } = useRbac();
  const router = useRouter();

  const allowed = loading
    ? null // undetermined
    : minRole
      ? atLeast(minRole)
      : permission
        ? can(permission)
        : true;

  useEffect(() => {
    if (allowed === false && redirectTo) {
      router.replace(redirectTo);
    }
  }, [allowed, redirectTo, router]);

  if (loading || allowed === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <span className="text-xs text-[var(--es-text-muted)]">
          Checking permissions…
        </span>
      </div>
    );
  }

  if (!allowed) {
    if (redirectTo) return null;
    return <>{fallback ?? <DefaultFallback />}</>;
  }

  return <>{children}</>;
}
