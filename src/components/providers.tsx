"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { AnalyticsRuntime } from "@/components/analytics-runtime";
import { AuthProvider } from "@/contexts/auth-context";
import { RbacProvider } from "@/contexts/rbac-context";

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
          <AnalyticsRuntime>{children}</AnalyticsRuntime>
        </RbacProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
