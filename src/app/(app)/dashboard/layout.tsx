/**
 * Dashboard route segment config: avoid serving a stale statically prerendered shell for this
 * heavy client page (reduces odd RSC / chunk issues after hot reload in dev).
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your EchoSoul home — recent conversations, memories, and wellbeing at a glance.",
};

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
