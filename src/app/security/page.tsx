import Link from "next/link";

export const metadata = {
  title: "Security — EchoSoul",
  description:
    "How EchoSoul protects your data: encryption, infrastructure security, authentication, and responsible disclosure.",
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

function SecurityPill({ label, ok }: { label: string; ok?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        ok !== false
          ? "bg-emerald-500/10 text-emerald-300"
          : "bg-rose-500/10 text-rose-300"
      }`}
    >
      <span
        className={`inline-block h-1.5 w-1.5 rounded-full ${
          ok !== false ? "bg-emerald-400" : "bg-rose-400"
        }`}
      />
      {label}
    </span>
  );
}

export default function SecurityPage() {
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
            <Link href="/terms" className="hover:text-white transition">Terms</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-12">
        {/* Title */}
        <div className="mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">Trust & Safety</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">Security</h1>
          <p className="mt-3 text-sm text-[#8b8fa8]">Last updated: {LAST_UPDATED}</p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#b4b8cc]">
            EchoSoul handles sensitive emotional data. We build security into every layer — from
            authentication to database encryption — so you can share freely without worry.
          </p>

          {/* Quick status pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              "TLS 1.2+ everywhere",
              "Encryption at rest",
              "Zero-knowledge passwords",
              "Scoped JWT tokens",
              "No plaintext PII in logs",
              "Rate limiting on all endpoints",
              "CORS & CSRF protections",
              "Responsible disclosure program",
            ].map((label) => (
              <SecurityPill key={label} label={label} />
            ))}
          </div>
        </div>

        <div className="space-y-10">
          <Section title="Authentication">
            <p>
              EchoSoul uses <strong className="text-white">Firebase Authentication</strong> for all
              user identity management. This means:
            </p>
            <ul className="ml-1 space-y-2">
              {[
                "We never store raw passwords — Firebase handles credential hashing and salting",
                "Email/password accounts use bcrypt-derived key storage managed by Google",
                "Google OAuth (SSO) is available — no password needed",
                "All API requests are authenticated with short-lived Firebase ID tokens (JWT, typically 1-hour expiry)",
                "Tokens are verified server-side on every request using Firebase Admin SDK",
                "No long-lived session cookies — tokens refresh silently via the Firebase client SDK",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Data Encryption">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: "In transit",
                  items: [
                    "All traffic uses TLS 1.2 or 1.3",
                    "HTTP Strict Transport Security (HSTS) enforced",
                    "No unencrypted HTTP endpoints in production",
                    "Spotify & third-party OAuth flows use HTTPS-only redirect URIs",
                  ],
                },
                {
                  title: "At rest",
                  items: [
                    "NeonDB (PostgreSQL) data encrypted at rest via AES-256 (AWS EBS encryption)",
                    "Backups encrypted with the same keys",
                    "Media/file storage encrypted at object level",
                    "Encryption keys managed by AWS KMS — not accessible to application code",
                  ],
                },
              ].map((col) => (
                <div
                  key={col.title}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5"
                >
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#8b8fa8]">
                    {col.title}
                  </p>
                  <ul className="space-y-1.5">
                    {col.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-[#b4b8cc]">
                        <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Infrastructure">
            <p>
              The EchoSoul backend is a NestJS application deployed on a cloud provider with the
              following controls:
            </p>
            <ul className="ml-1 space-y-2">
              {[
                "Production and development environments are strictly isolated",
                "Environment secrets (API keys, DB credentials) are managed via secret manager — never committed to source code",
                "Database access is restricted to application servers via allow-list; no public database endpoint",
                "Rate limiting is applied at the API gateway level (global) and per-endpoint level (e.g. auth, AI generation)",
                "CORS is configured to only accept requests from the official EchoSoul frontend domain",
                "Dependency updates are reviewed and applied on a rolling basis; automated scanning for known CVEs",
                "Prisma ORM is used for all database access — parameterised queries prevent SQL injection",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Access Controls">
            <p>
              EchoSoul operates a Role-Based Access Control (RBAC) system with four privilege levels:
            </p>
            <div className="overflow-x-auto">
              <table className="mt-2 w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-left">
                    <th className="pb-2 pr-6 font-semibold text-white">Role</th>
                    <th className="pb-2 font-semibold text-white">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {[
                    ["USER", "Own account data only — scoped by userId on every query"],
                    ["MODERATOR", "Content review tools — read access to flagged content, no PII access"],
                    ["ADMIN", "Platform administration — no direct database access to user conversations"],
                    ["SUPERADMIN", "Infrastructure-level access — restricted to founding team, MFA required"],
                  ].map(([role, access]) => (
                    <tr key={role} className="text-[#8b8fa8]">
                      <td className="py-2 pr-6 font-mono font-medium text-[#b4b8cc]">{role}</td>
                      <td className="py-2">{access}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Every data query includes a <code className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-xs">userId</code> scope
              check enforced at the ORM layer — a user cannot read another user&apos;s data even through
              direct API manipulation.
            </p>
          </Section>

          <Section title="Third-Party Integrations">
            <p>
              Integrations with external services (Spotify, Razorpay, Firebase) use OAuth 2.0 with
              minimal scopes:
            </p>
            <ul className="ml-1 space-y-2">
              {[
                "Spotify tokens are encrypted and stored per-user; revocable at any time from Settings",
                "Razorpay processes payments on their PCI-DSS compliant infrastructure — we never touch raw card data",
                "Firebase OAuth tokens are never logged or stored beyond the in-memory request lifecycle",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Logging & Monitoring">
            <p>
              We log application events for reliability and abuse detection. What we log and don&apos;t log:
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                <p className="mb-2 text-xs font-semibold text-emerald-300">We do log</p>
                <ul className="space-y-1 text-xs text-[#8b8fa8]">
                  {[
                    "Request timestamps and HTTP status codes",
                    "User IDs and endpoint paths (for rate limiting)",
                    "Error stack traces (no PII in traces)",
                    "API latency metrics",
                  ].map((i) => <li key={i}>· {i}</li>)}
                </ul>
              </div>
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-4">
                <p className="mb-2 text-xs font-semibold text-rose-300">We never log</p>
                <ul className="space-y-1 text-xs text-[#8b8fa8]">
                  {[
                    "Conversation content in application logs",
                    "OAuth tokens or API keys",
                    "IP addresses tied to user identities",
                    "Journal entries or memory content",
                  ].map((i) => <li key={i}>· {i}</li>)}
                </ul>
              </div>
            </div>
          </Section>

          <Section title="Responsible Disclosure">
            <p>
              We welcome security researchers and responsible disclosure. If you discover a vulnerability:
            </p>
            <div className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
              <p className="font-semibold text-white">How to report</p>
              <ol className="mt-3 ml-1 space-y-2 text-sm text-[#b4b8cc]">
                {[
                  "Email security@echosoul.app with a clear description and steps to reproduce",
                  "Include impact assessment if possible (CVSS score, affected endpoints)",
                  "Give us 90 days to investigate and patch before public disclosure",
                  "Do not access, modify, or delete other users' data as part of testing",
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-[9px] font-bold text-violet-300">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm">
                We acknowledge all reports within 3 business days. For critical vulnerabilities, we aim
                to patch within 7 days. We recognise responsible reporters in our security acknowledgements.
              </p>
              <a
                href="mailto:security@echosoul.app"
                className="mt-4 inline-block text-sm font-semibold text-violet-400 hover:underline"
              >
                security@echosoul.app
              </a>
            </div>
          </Section>
        </div>

        {/* Footer links */}
        <div className="mt-16 flex flex-wrap gap-5 border-t border-white/[0.06] pt-8 text-xs text-[#8b8fa8]">
          <Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link>
          <Link href="/ai-ethics" className="hover:text-white transition">AI Ethics</Link>
          <Link href="/terms" className="hover:text-white transition">Terms of Service</Link>
          <Link href="/" className="hover:text-white transition">Back to home</Link>
        </div>
      </main>
    </div>
  );
}
