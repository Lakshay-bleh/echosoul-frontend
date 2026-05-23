/**
 * Chat segment — full-bleed shell. Negative margins cancel the parent <main>'s
 * padding so the inner page can use h-[100dvh] and own its own scroll region
 * (sticky header + sticky composer; only the message list scrolls).
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chat",
  description: "Start a guided conversation with your AI companion on EchoSoul.",
};

export const dynamic = "force-dynamic";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="-mx-4 -my-6 flex h-[100dvh] flex-col sm:-mx-6 sm:-my-8 lg:-mx-10 xl:-mx-12 2xl:-mx-16"
      data-chat-shell="true"
    >
      {children}
    </div>
  );
}
