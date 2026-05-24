import Link from "next/link";

export const metadata = {
  title: "Terms of Service — EchoSoul",
  description:
    "EchoSoul Terms of Service — your rights, our obligations, and the rules that keep this community safe.",
};

const LAST_UPDATED = "May 2026";
const EFFECTIVE_DATE = "June 1, 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="scroll-mt-24">
      <h2 className="mb-3 text-lg font-semibold text-white">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-[#b4b8cc]">{children}</div>
    </section>
  );
}

function Ul({ items }: { items: string[] }) {
  return (
    <ul className="ml-1 space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0d0e14] text-[#e2e4f0]">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#0d0e14]/90 px-6 py-4 backdrop-blur sm:px-12">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-white">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-rose-500">
              <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </div>
            EchoSoul
          </Link>
          <div className="flex gap-4 text-xs text-[#8b8fa8]">
            <Link href="/privacy" className="hover:text-white transition">Privacy</Link>
            <Link href="/ai-ethics" className="hover:text-white transition">AI Ethics</Link>
            <Link href="/security" className="hover:text-white transition">Security</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-12">
        {/* Title */}
        <div className="mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">Legal</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">Terms of Service</h1>
          <p className="mt-3 text-sm text-[#8b8fa8]">
            Last updated: {LAST_UPDATED} · Effective: {EFFECTIVE_DATE}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[#b4b8cc]">
            These Terms of Service (&quot;Terms&quot;) govern your access to and use of EchoSoul, operated by
            NeuroNerp Technologies (&quot;EchoSoul&quot;, &quot;we&quot;, &quot;us&quot;). By creating an account or using our
            service, you agree to these Terms. Please read them carefully.
          </p>
          <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/[0.05] px-5 py-4 text-sm text-[#b4b8cc]">
            <strong className="text-amber-300">Not legal or medical advice:</strong> EchoSoul is a
            technology product. Nothing on this platform constitutes medical, psychological, legal,
            or financial advice. Always consult a qualified professional for those needs.
          </div>
        </div>

        <div className="space-y-10">
          <Section title="1. Eligibility">
            <p>
              You must be at least <strong className="text-white">18 years old</strong> to use EchoSoul.
              By using the service, you represent that you meet this requirement. Users in jurisdictions
              where this service is not available are prohibited from accessing it.
            </p>
          </Section>

          <Section title="2. Account Registration">
            <Ul items={[
              "You must provide accurate and current information when registering",
              "You are responsible for maintaining the confidentiality of your account credentials",
              "You must notify us immediately at privacy@echosoul.app if you suspect unauthorised access",
              "One person, one account — creating multiple accounts to circumvent limits is prohibited",
              "Accounts created on behalf of organisations require our written approval",
            ]} />
          </Section>

          <Section title="3. Acceptable Use">
            <p>You agree not to use EchoSoul to:</p>
            <ul className="ml-1 space-y-2">
              {[
                "Harass, threaten, stalk, or harm any person",
                "Generate content that sexualises minors (CSAM) — any such use results in immediate permanent ban and law enforcement referral",
                "Spread misinformation designed to cause real-world harm",
                "Impersonate living individuals with the intent to deceive or damage their reputation",
                "Scrape, reverse-engineer, or attempt to extract training data from the system",
                "Probe or attack our infrastructure, other users' accounts, or any third-party systems",
                "Circumvent rate limits, usage caps, or payment requirements",
                "Use the service to generate spam, phishing content, or malware",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="4. Personas & User-Generated Content">
            <p>
              You retain ownership of content you create on EchoSoul (persona descriptions, messages,
              journal entries). By creating content, you grant EchoSoul a limited, non-exclusive,
              royalty-free licence to store, process, and display that content solely to provide the service.
            </p>
            <p>
              You are solely responsible for content you generate. Content involving real people must
              not be defamatory, sexually explicit without consent, or intended to harass. We may remove
              content that violates these Terms without notice.
            </p>
            <p>
              Creating a persona based on a deceased loved one is a supported use case. You represent
              that you have the right to use any materials (photos, voice samples, text) you provide.
            </p>
          </Section>

          <Section title="5. Premium Plans & Billing">
            <p>
              EchoSoul offers free and premium tiers. For premium subscribers:
            </p>
            <Ul items={[
              "Payments are processed by Razorpay in Indian Rupees (INR); prices are shown at checkout",
              "Subscriptions auto-renew unless cancelled before the renewal date",
              "You may cancel your subscription at any time from Settings; access continues until the end of the billing period",
              "Refunds are not provided for partial periods except where required by applicable Indian consumer law",
              "We reserve the right to change pricing with 30 days' notice to existing subscribers",
              "Free-tier limits are subject to change; we will notify registered users before reducing free-tier access",
            ]} />
          </Section>

          <Section title="6. Intellectual Property">
            <p>
              The EchoSoul name, logo, product design, and underlying technology are the intellectual
              property of NeuroNerp Technologies. You may not use our branding without written permission.
            </p>
            <p>
              AI-generated outputs in your conversations are provided for your personal use. We make no
              claim of copyright over outputs generated in response to your prompts.
            </p>
          </Section>

          <Section title="7. Disclaimers">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 text-sm">
              <p>
                <strong className="text-white">Not a medical or mental health device.</strong> EchoSoul
                is not a licensed medical device, mental health app, or crisis service. It does not provide
                clinical diagnoses, therapy, or treatment. Do not rely on EchoSoul in emergencies — call
                your local emergency services.
              </p>
              <p className="mt-3">
                <strong className="text-white">Service availability.</strong> We aim for high availability
                but do not guarantee uninterrupted service. Planned and unplanned maintenance, third-party
                API failures, and force majeure events may cause outages.
              </p>
              <p className="mt-3">
                <strong className="text-white">AI limitations.</strong> AI-generated responses may be
                inaccurate, outdated, or contextually inappropriate. We are not liable for decisions you
                make based on AI outputs.
              </p>
            </div>
          </Section>

          <Section title="8. Limitation of Liability">
            <p>
              To the maximum extent permitted by applicable law, EchoSoul and NeuroNerp Technologies shall
              not be liable for any indirect, incidental, special, consequential, or punitive damages
              arising from your use of the service, including but not limited to emotional distress, loss
              of data, or business losses.
            </p>
            <p>
              Our total aggregate liability for any claim shall not exceed the amount you paid us in the
              12 months preceding the claim, or INR 1,000 (whichever is greater).
            </p>
          </Section>

          <Section title="9. Indemnification">
            <p>
              You agree to indemnify and hold EchoSoul and its officers, directors, and employees harmless
              from any claims, damages, or expenses (including legal fees) arising from your use of the
              service, your User Content, or your violation of these Terms.
            </p>
          </Section>

          <Section title="10. Termination">
            <p>
              We may suspend or terminate your account for violations of these Terms, extended inactivity
              (12+ months with free plan), or at our discretion with reasonable notice. You may delete
              your account at any time from Settings; data will be removed per our Privacy Policy.
            </p>
          </Section>

          <Section title="11. Governing Law & Dispute Resolution">
            <p>
              These Terms are governed by the laws of India. Any dispute shall first be attempted to be
              resolved through good-faith negotiation. If unresolved within 30 days, disputes shall be
              subject to the exclusive jurisdiction of the courts in Delhi, India.
            </p>
          </Section>

          <Section title="12. Changes to These Terms">
            <p>
              We will provide 30 days&apos; notice before material changes to these Terms, via email and
              in-app notification. Continued use after the effective date constitutes acceptance.
            </p>
          </Section>

          <Section title="13. Contact">
            <div className="mt-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <p className="font-semibold text-white">NeuroNerp Technologies — EchoSoul Legal</p>
              <p className="mt-1">
                Email:{" "}
                <a href="mailto:legal@echosoul.app" className="text-violet-400 hover:underline">
                  legal@echosoul.app
                </a>
              </p>
              <p className="mt-0.5">
                Privacy:{" "}
                <a href="mailto:privacy@echosoul.app" className="text-violet-400 hover:underline">
                  privacy@echosoul.app
                </a>
              </p>
            </div>
          </Section>
        </div>

        {/* Footer links */}
        <div className="mt-16 flex flex-wrap gap-5 border-t border-white/[0.06] pt-8 text-xs text-[#8b8fa8]">
          <Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link>
          <Link href="/ai-ethics" className="hover:text-white transition">AI Ethics</Link>
          <Link href="/security" className="hover:text-white transition">Security</Link>
          <Link href="/" className="hover:text-white transition">Back to home</Link>
        </div>
      </main>
    </div>
  );
}
