import type { QueryClient } from "@tanstack/react-query";

/**
 * After memories (or other primary content) change, invalidate dashboard queries by prefix
 * so every `["dashboard-…", uid]` client query refetches on next visit or while mounted.
 */
export function invalidateDashboardQueries(qc: QueryClient): void {
  void qc.invalidateQueries({ queryKey: ["dashboard-connection-map"] });
  void qc.invalidateQueries({ queryKey: ["dashboard-overview"] });
  void qc.invalidateQueries({ queryKey: ["dashboard-heatmap"] });
  void qc.invalidateQueries({ queryKey: ["usage-summary"] });
}
