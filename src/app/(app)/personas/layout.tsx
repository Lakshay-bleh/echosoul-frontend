import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personas",
  description: "Create and manage your AI personas for personalised conversations on EchoSoul.",
};

export default function PersonasLayout({ children }: { children: React.ReactNode }) {
  return children;
}
