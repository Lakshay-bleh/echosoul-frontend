import { AuthGuard } from "@/components/auth-guard";
import { OnboardingGate } from "@/components/onboarding-gate";
import { PersonalizationProvider } from "@/contexts/personalization-context";

export default function AppSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <PersonalizationProvider>
        <OnboardingGate>{children}</OnboardingGate>
      </PersonalizationProvider>
    </AuthGuard>
  );
}
