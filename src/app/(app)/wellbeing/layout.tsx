import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wellbeing",
  description: "Track your emotional wellbeing and access calm daily support with EchoSoul.",
};

export default function WellbeingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
