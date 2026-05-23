import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign Up",
  description: "Create your free EchoSoul account and start your AI wellness journey.",
};

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
