import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log In",
  description: "Sign in to your EchoSoul account.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
