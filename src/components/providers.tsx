"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AnalyticsRuntime } from "@/components/analytics-runtime";
import { AuthProvider } from "@/contexts/auth-context";
import { RbacProvider } from "@/contexts/rbac-context";
import { UpgradeModalProvider } from "@/contexts/upgrade-modal-context";
import { UpgradeModal } from "@/components/pricing/upgrade-modal";
import { ErrorBoundary } from "@/components/error-boundary";
import { BugReportButton } from "@/components/bug-report-button";
import { FocusGuardian } from "@/components/focus-guardian";
import { ToastProvider } from "@/components/ui/toast";
import { attachGlobalListeners } from "@/lib/error-reporter";

/** Attaches window.onerror + unhandledrejection listeners once at startup. */
function GlobalMonitoring() {
  useEffect(() => {
    attachGlobalListeners();
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <RbacProvider>
          <UpgradeModalProvider>
            <AnalyticsRuntime>
              <ErrorBoundary>
                <GlobalMonitoring />
                <ToastProvider>
                  {children}
                </ToastProvider>
              </ErrorBoundary>
            </AnalyticsRuntime>
            <UpgradeModal />
          </UpgradeModalProvider>
        </RbacProvider>
      </AuthProvider>
      <BugReportButton />
      <FocusGuardian />
    </QueryClientProvider>
  );
}
