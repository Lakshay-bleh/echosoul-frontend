import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Journal",
  description: "Your private writing space — reflect, process, and grow with EchoSoul.",
};

export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
