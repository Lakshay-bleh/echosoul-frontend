/**
 * Dashboard route segment config: avoid serving a stale statically prerendered shell for this
 * heavy client page (reduces odd RSC / chunk issues after hot reload in dev).
 */
export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
