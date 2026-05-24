"use client";

import { useUpgradeModal } from "@/contexts/upgrade-modal-context";

interface UpgradeButtonProps {
  children?: React.ReactNode;
  className?: string;
  plan?: "monthly" | "annual";
  asLink?: boolean;
}

/**
 * Drop-in replacement for <a href="/pricing"> / <Link href="/pricing">.
 * Opens the in-app UpgradeModal instead of navigating away.
 */
export function UpgradeButton({
  children = "Upgrade →",
  className = "",
  plan,
  asLink = false,
}: UpgradeButtonProps) {
  const { open } = useUpgradeModal();
  if (asLink) {
    return (
      <button
        type="button"
        onClick={() => open(plan)}
        className={className}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => open(plan)}
      className={className}
    >
      {children}
    </button>
  );
}
