import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing",
  description: "EchoSoul Free and Premium — simple subscription pricing with monthly and annual options.",
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
