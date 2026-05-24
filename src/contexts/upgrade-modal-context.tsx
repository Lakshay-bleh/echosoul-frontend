"use client";

import { createContext, useCallback, useContext, useState } from "react";

type BillingPlan = "monthly" | "annual";

interface UpgradeModalCtx {
  isOpen: boolean;
  defaultPlan: BillingPlan;
  open: (defaultPlan?: BillingPlan) => void;
  close: () => void;
}

const Ctx = createContext<UpgradeModalCtx | null>(null);

export function UpgradeModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [defaultPlan, setDefaultPlan] = useState<BillingPlan>("monthly");

  const open = useCallback((plan: BillingPlan = "monthly") => {
    setDefaultPlan(plan);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => setIsOpen(false), []);

  return (
    <Ctx.Provider value={{ isOpen, defaultPlan, open, close }}>
      {children}
    </Ctx.Provider>
  );
}

export function useUpgradeModal(): UpgradeModalCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useUpgradeModal must be used inside UpgradeModalProvider");
  return ctx;
}
