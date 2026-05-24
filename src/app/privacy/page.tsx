import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — EchoSoul",
  description:
    "How EchoSoul collects, uses, and protects your personal data. Compliant with India's DPDP Act 2023 and GDPR principles.",
};

const LAST_UPDATED = "May 2026";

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

export default function PrivacyPage() {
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
            <Link href="/ai-ethics" className="hover:text-white transition">AI Ethics</Link>
            <Link href="/security" className="hover:text-white transition">Security</Link>
            <Link href="/terms" className="hover:text-white transition">Terms</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-12">
        {/* Title */}
        <div className="mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">Legal</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">Privacy Policy</h1>
          <p className="mt-3 text-sm text-[#8b8fa8]">Last updated: {LAST_UPDATED}</p>
          <p className="mt-4 text-sm leading-relaxed text-[#b4b8cc]">
            EchoSoul is an emotionally intelligent AI companion platform built for people seeking
            meaningful conversation, self-reflection, and mental wellness support. We handle sensitive
            personal data — conversations, memories, emotional signals — and take that responsibility
            seriously. This policy explains what we collect, why, and how you stay in control.
          </p>
          <div className="mt-4 rounded-2xl border border-violet-500/20 bg-violet-500/[0.06] px-5 py-4 text-sm text-[#b4b8cc]">
            <strong className="font-semibold text-violet-300">Applicable law:</strong> This policy is
            written to comply with India&apos;s <strong className="text-white">Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and
            draws on principles from the EU <strong className="text-white">General Data Protection Regulation (GDPR)</strong>. If you
            are a resident of the European Economic Area, additional rights described below apply to you.
          </div>
        </div>

        <div className="space-y-10">
          <Section title="1. Who We Are">
            <p>
              EchoSoul is operated by <strong className="text-white">NeuroNerp Technologies</strong>
              &nbsp;(&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;). For privacy inquiries, contact us at{" "}
              <a href="mailto:privacy@echosoul.app" className="text-violet-400 hover:underline">
                privacy@echosoul.app
              </a>.
            </p>
          </Section>

          <Section title="2. Data We Collect">
            <p>We only collect what is necessary to provide the service:</p>
            <Ul items={[
              "Account data — email address, display name, profile photo (via Firebase Authentication)",
              "Conversation data — messages, persona prompts, and AI responses",
              "Memories — semantic summaries extracted from conversations to personalise future chats",
              "Journal entries — text and mood signals you record voluntarily",
              "Wellbeing signals — mood transitions derived locally in your browser",
              "Voice feedback — thumbs-up/down signals on AI speech to improve voice tuning",
              "Spotify connection — OAuth tokens and playback state (only when you opt in)",
              "Usage metadata — message counts, session timestamps (no raw keystroke data)",
              "Device data — browser type and language for SDK compatibility; no fingerprinting",
            ]} />
          </Section>

          <Section title="3. How We Use Your Data">
            <p>We use your data solely to:</p>
            <Ul items={[
              "Deliver and personalise the AI companion experience",
              "Maintain and improve the safety and quality of responses",
              "Process payments and manage billing (via Razorpay; we never store raw card data)",
              "Send product-related emails you opt into (no marketing without consent)",
              "Detect abuse and enforce our Terms of Service",
              "Comply with legal obligations under Indian law",
            ]} />
            <p>
              We do <strong className="text-white">not</strong> use your conversations to build advertising
              profiles, sell data to third parties, or train foundation AI models without your explicit
              opt-in (controlled in Settings &gt; Privacy).
            </p>
          </Section>

          <Section title="4. Legal Basis for Processing">
            <p>
              Under the DPDP Act 2023 and GDPR, we process your personal data on the following grounds:
            </p>
            <Ul items={[
              "Contract performance — processing necessary to provide the service you signed up for",
              "Consent — for optional features such as learning from chats, Spotify integration, and marketing emails",
              "Legitimate interests — abuse prevention, security monitoring, and service analytics (balanced against your rights)",
              "Legal obligation — when required by applicable Indian law",
            ]} />
          </Section>

          <Section title="5. Data Storage and Security">
            <p>
              Your data is stored on NeonDB (serverless PostgreSQL hosted on AWS in a region with
              encryption at rest). Firebase Authentication handles credential management; we never see
              your password. Media files (avatars, voice samples) are stored in encrypted object storage.
            </p>
            <p>
              All API traffic is served over TLS 1.2+. Access to production data is restricted to
              engineers with a demonstrated need. See our{" "}
              <Link href="/security" className="text-violet-400 hover:underline">
                Security page
              </Link>{" "}
              for a full technical overview.
            </p>
          </Section>

          <Section title="6. Data Retention">
            <Ul items={[
              "Active account data — retained while your account is open",
              "Deleted conversations / memories — purged from primary storage within 30 days",
              "Account deletion — all personal data deleted within 30 days of request (backups within 90 days)",
              "Billing records — retained for 7 years as required by Indian tax law",
              "Anonymised analytics — may be retained indefinitely (not linked to you)",
            ]} />
          </Section>

          <Section title="7. Your Rights">
            <p>
              Whether you are in India, the EU, or anywhere else, you have the right to:
            </p>
            <Ul items={[
              "Access — request a copy of all personal data we hold about you",
              "Correction — ask us to fix inaccurate information",
              "Deletion — request erasure of your account and associated data",
              "Portability — receive your data in a machine-readable format (JSON / CSV)",
              "Withdraw consent — revoke any consent-based processing at any time",
              "Object — object to processing based on legitimate interests",
              "Grievance redress — if you are an Indian Data Principal, you have the right to file a complaint with the Data Protection Board of India",
            ]} />
            <p>
              To exercise any right, email{" "}
              <a href="mailto:privacy@echosoul.app" className="text-violet-400 hover:underline">
                privacy@echosoul.app
              </a>
              . We respond within 14 days.
            </p>
          </Section>

          <Section title="8. Third-Party Services">
            <p>We share minimal data with trusted sub-processors:</p>
            <div className="overflow-x-auto">
              <table className="mt-2 w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-left">
                    <th className="pb-2 pr-6 font-semibold text-white">Service</th>
                    <th className="pb-2 pr-6 font-semibold text-white">Purpose</th>
                    <th className="pb-2 font-semibold text-white">Data shared</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {[
                    ["Firebase (Google)", "Authentication, crash reporting", "Email, UID"],
                    ["NeonDB / AWS", "Database hosting", "All stored data (encrypted)"],
                    ["Groq", "LLM inference (Qwen3-32B)", "Conversation messages (in-flight)"],
                    ["Razorpay", "Payment processing", "Name, email, plan selection"],
                    ["Spotify", "Music playback (opt-in)", "OAuth tokens, playback commands"],
                  ].map(([svc, purpose, data]) => (
                    <tr key={svc} className="text-[#8b8fa8]">
                      <td className="py-2 pr-6 font-medium text-[#b4b8cc]">{svc}</td>
                      <td className="py-2 pr-6">{purpose}</td>
                      <td className="py-2">{data}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2">
              We do not use Facebook/Meta, Google Analytics, or any advertising SDK.
            </p>
          </Section>

          <Section title="9. Children's Privacy">
            <p>
              EchoSoul is intended for users aged 18 and above. We do not knowingly collect data from
              anyone under 18. If you believe a minor has created an account, contact us immediately at{" "}
              <a href="mailto:privacy@echosoul.app" className="text-violet-400 hover:underline">
                privacy@echosoul.app
              </a>
              .
            </p>
          </Section>

          <Section title="10. International Transfers">
            <p>
              If you are outside India, your data may be transferred to and processed in India (our
              primary operating jurisdiction). By using EchoSoul, you consent to this transfer. We apply
              appropriate safeguards (contractual data-processing agreements) with all sub-processors.
            </p>
          </Section>

          <Section title="11. Changes to This Policy">
            <p>
              We will post material changes here at least 30 days before they take effect and notify you
              by email. Continued use of EchoSoul after the effective date constitutes acceptance.
            </p>
          </Section>

          <Section title="12. Contact & Grievance Officer">
            <p>
              For any privacy questions, data requests, or grievances:
            </p>
            <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <p className="font-semibold text-white">EchoSoul Privacy Team</p>
              <p className="mt-1">
                Email:{" "}
                <a href="mailto:privacy@echosoul.app" className="text-violet-400 hover:underline">
                  privacy@echosoul.app
                </a>
              </p>
              <p className="mt-0.5">Response time: within 14 days</p>
              <p className="mt-0.5">Grievance redress (DPDP Act): within 30 days</p>
            </div>
          </Section>
        </div>

        {/* Footer links */}
        <div className="mt-16 flex flex-wrap gap-5 border-t border-white/[0.06] pt-8 text-xs text-[#8b8fa8]">
          <Link href="/ai-ethics" className="hover:text-white transition">AI Ethics</Link>
          <Link href="/security" className="hover:text-white transition">Security</Link>
          <Link href="/terms" className="hover:text-white transition">Terms of Service</Link>
          <Link href="/" className="hover:text-white transition">Back to home</Link>
        </div>
      </main>
    </div>
  );
}
