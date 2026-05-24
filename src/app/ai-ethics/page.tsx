import Link from "next/link";

export const metadata = {
  title: "AI Ethics — EchoSoul",
  description:
    "EchoSoul's principles for responsible, safe, and honest AI in mental health and emotional support contexts.",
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

function PrincipleCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
        {icon}
      </div>
      <p className="mb-2 font-semibold text-white">{title}</p>
      <p className="text-sm leading-relaxed text-[#8b8fa8]">{children}</p>
    </div>
  );
}

export default function AiEthicsPage() {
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
            <Link href="/security" className="hover:text-white transition">Security</Link>
            <Link href="/terms" className="hover:text-white transition">Terms</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-12">
        {/* Title */}
        <div className="mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">Responsibility</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">AI Ethics</h1>
          <p className="mt-3 text-sm text-[#8b8fa8]">Last updated: {LAST_UPDATED}</p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#b4b8cc]">
            EchoSoul is not a toy and not a therapist. It is a companion — a thoughtful conversational
            presence designed to help you reflect, feel heard, and engage with your emotional world.
            That purpose demands a strong ethical foundation. This document describes how we think
            about responsible AI and the specific commitments we make to you.
          </p>
        </div>

        {/* Critical disclaimer */}
        <div className="mb-12 rounded-2xl border border-rose-500/25 bg-rose-500/[0.05] p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">Important Disclaimer</p>
          <p className="mt-3 text-sm leading-relaxed text-[#b4b8cc]">
            <strong className="text-white">EchoSoul is not a mental health provider, therapist, counsellor, or medical device.</strong>{" "}
            It cannot diagnose, treat, cure, or prevent any mental health condition. Conversations with
            EchoSoul are not a substitute for professional mental health care, medication, or crisis
            intervention. If you are in distress or danger, please contact a trained professional.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { label: "iCall (India)", detail: "9152987821 · Mon–Sat 8 am–10 pm" },
              { label: "Vandrevala Foundation", detail: "1860-2662-345 · 24/7" },
              { label: "Snehi", detail: "+91 44 24640050 · Mon–Sat 8 am–10 pm" },
              { label: "International Association", detail: "findahelpline.com for your country" },
            ].map((r) => (
              <div key={r.label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
                <p className="text-xs font-semibold text-white">{r.label}</p>
                <p className="mt-0.5 text-xs text-[#8b8fa8]">{r.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Core principles grid */}
        <div className="mb-12">
          <h2 className="mb-6 text-lg font-semibold text-white">Our Core Principles</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <PrincipleCard
              icon={
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
                </svg>
              }
              title="Honesty about limitations"
            >
              EchoSoul always tells users it is an AI. It never pretends to be a human, a licensed
              therapist, or a crisis service. It actively encourages professional support when needed.
            </PrincipleCard>

            <PrincipleCard
              icon={
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.955 11.955 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              }
              title="Safety first"
            >
              Responses involving self-harm, suicide, or crisis are guided by safe-messaging
              guidelines. EchoSoul directs users to emergency resources immediately and does not
              offer advice on dangerous actions.
            </PrincipleCard>

            <PrincipleCard
              icon={
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
              }
              title="Privacy by design"
            >
              Conversations are scoped to the individual user. Emotional data is never sold or used
              for advertising. Users can delete all their data at any time.
            </PrincipleCard>

            <PrincipleCard
              icon={
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                </svg>
              }
              title="No manipulation"
            >
              EchoSoul is designed to empower, not to create unhealthy dependency. It does not use
              dark patterns to maximise engagement, exploit emotional vulnerability, or push users
              toward compulsive use.
            </PrincipleCard>

            <PrincipleCard
              icon={
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
                </svg>
              }
              title="Fairness & inclusivity"
            >
              We test for harmful bias across gender, religion, caste, ethnicity, and language. We
              are committed to equitable performance for Indian users and continuously improve coverage
              for regional languages and cultural contexts.
            </PrincipleCard>

            <PrincipleCard
              icon={
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
              }
              title="Human oversight"
            >
              Automated systems are never the final word on moderation. Human reviewers address
              escalated safety issues. We maintain clear channels to flag AI behaviour you find
              harmful, biased, or incorrect.
            </PrincipleCard>
          </div>
        </div>

        <div className="space-y-10">
          <Section title="What EchoSoul Does Not Do">
            <ul className="ml-1 space-y-2">
              {[
                "Diagnose or treat mental health conditions — only licensed clinicians can do this",
                "Replace crisis intervention — always refer to hotlines and emergency services",
                "Claim to be human — it is always transparent about being an AI",
                "Store or share emotional data for advertising — your wellbeing data is not for sale",
                "Generate responses that encourage self-harm, eating disorders, or dangerous behaviour",
                "Impersonate real individuals without that person's consent (e.g. creating a persona of a living public figure to mislead)",
                "Make medical, legal, or financial recommendations",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Safe Messaging Guidelines">
            <p>
              EchoSoul follows the{" "}
              <strong className="text-white">Safe Messaging Guidelines for Suicide and Mental Health</strong>{" "}
              published by Reporting on Suicide (reportingonsuicide.org) and adapted for conversational AI
              by clinical advisors. In practice this means:
            </p>
            <ul className="ml-1 space-y-2">
              {[
                "Discussions of suicide or self-harm are met with empathy, not technical instructions",
                "The AI prompts users to contact a helpline when distress signals are detected",
                "It does not describe methods, locations, or means in detail",
                "It validates feelings without validating the idea that suicide is a solution",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="How We Handle Persona Creation">
            <p>
              Users can create AI personas based on loved ones (deceased or living), fictional characters,
              or custom companions. We recognise the emotional sensitivity here. Our policies:
            </p>
            <ul className="ml-1 space-y-2">
              {[
                "Personas of deceased loved ones are built from user-supplied descriptions — we do not scrape external data",
                "Users must not create personas intended to deceive, harass, or impersonate others maliciously",
                "Content that sexualises minors, incites violence, or promotes self-harm is strictly prohibited and will result in immediate account termination",
                "We include a reminder in persona creation that the AI is a simulation, not the real person",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="AI Models We Use">
            <p>
              EchoSoul routes conversations to carefully selected language models based on context and
              user need:
            </p>
            <div className="overflow-x-auto">
              <table className="mt-2 w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-left">
                    <th className="pb-2 pr-6 font-semibold text-white">Model</th>
                    <th className="pb-2 pr-6 font-semibold text-white">Provider</th>
                    <th className="pb-2 font-semibold text-white">Use case</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {[
                    ["Llama 3 / Qwen3", "Groq", "Primary conversation & voice intelligence"],
                    ["Claude (Anthropic)", "Anthropic API", "Nuanced, safety-sensitive conversations"],
                    ["Gemini Flash", "Google", "Fast lightweight responses"],
                  ].map(([model, provider, use]) => (
                    <tr key={model} className="text-[#8b8fa8]">
                      <td className="py-2 pr-6 font-medium text-[#b4b8cc]">{model}</td>
                      <td className="py-2 pr-6">{provider}</td>
                      <td className="py-2">{use}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              All models are bound by our content policy. Responses undergo input/output filtering
              before being shown to users.
            </p>
          </Section>

          <Section title="Transparency & Accountability">
            <p>
              We publish this ethics document and update it with every significant change to how our
              AI behaves. We welcome feedback from mental health professionals, researchers, and users.
              If you observe AI behaviour you believe is harmful, biased, or unsafe:
            </p>
            <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <p className="font-semibold text-white">Report an AI safety concern</p>
              <p className="mt-1 text-sm">
                Email{" "}
                <a href="mailto:safety@echosoul.app" className="text-violet-400 hover:underline">
                  safety@echosoul.app
                </a>{" "}
                with a description of the concern. We investigate all reports within 7 days and will
                update you on the outcome.
              </p>
            </div>
          </Section>
        </div>

        {/* Footer links */}
        <div className="mt-16 flex flex-wrap gap-5 border-t border-white/[0.06] pt-8 text-xs text-[#8b8fa8]">
          <Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link>
          <Link href="/security" className="hover:text-white transition">Security</Link>
          <Link href="/terms" className="hover:text-white transition">Terms of Service</Link>
          <Link href="/" className="hover:text-white transition">Back to home</Link>
        </div>
      </main>
    </div>
  );
}
