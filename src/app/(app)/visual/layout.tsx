import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Visual Studio",
  description: "Generate memory-grounded images with your personas using AI.",
};

export default function VisualLayout({ children }: { children: React.ReactNode }) {
  return children;
}
