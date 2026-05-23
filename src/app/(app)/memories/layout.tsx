import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Memories",
  description: "Browse and relive your saved memories with EchoSoul.",
};

export default function MemoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
