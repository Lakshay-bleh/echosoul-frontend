"use client";

/**
 * Persona Templates picker — first stop for new users.
 *
 * Shows the predefined persona library (Mother, Daughter, Girlfriend, Boyfriend,
 * Best Friend, Spouse, Therapist, Mentor, Supportive Companion) as cards.
 * Selecting one lets the user rename, then instantiates a persona via
 * POST /v1/persona-templates/:key/instantiate and routes them to its training page.
 *
 * Users who want to author a persona from scratch can still use /personas/new.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { apiJson, friendlyApiError } from "@/lib/api";
import type { Persona, PersonaTemplate } from "@/types/api";

const CATEGORY_LABEL: Record<PersonaTemplate["category"], string> = {
  family: "Family",
  romantic: "Romantic",
  friend: "Friendship",
  support: "Support",
  mentor: "Mentor",
};

export default function PersonaTemplatesPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customRelationship, setCustomRelationship] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: templates, isLoading } = useQuery({
    queryKey: ["persona-templates"],
    queryFn: () => apiJson<PersonaTemplate[]>("/persona-templates", { method: "GET" }),
  });

  const grouped = useMemo(() => {
    const out: Record<string, PersonaTemplate[]> = {};
    for (const t of templates ?? []) {
      if (!out[t.category]) out[t.category] = [];
      out[t.category].push(t);
    }
    return out;
  }, [templates]);

  const selectedTemplate = useMemo(
    () => (templates ?? []).find((t) => t.key === selectedKey) ?? null,
    [templates, selectedKey],
  );

  const instantiate = useMutation({
    mutationFn: (vars: { key: string; name?: string; relationship?: string }) =>
      apiJson<Persona>(`/persona-templates/${vars.key}/instantiate`, {
        method: "POST",
        body: JSON.stringify({
          name: vars.name?.trim() || undefined,
          relationship: vars.relationship?.trim() || undefined,
        }),
      }),
    onSuccess: (persona) => {
      void qc.invalidateQueries({ queryKey: ["personas"] });
      router.push(`/personas/${persona.id}/training`);
    },
    onError: (err) => setError(friendlyApiError(err)),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-16">
      <header>
        <h1 className="text-2xl font-bold text-[var(--es-text)] sm:text-3xl">
          Pick a starting persona
        </h1>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          These nine personas come with carefully tuned voices, behaviors, and emotional defaults.
          You can train, customize, and rename them after you choose.
        </p>
      </header>

      {error ? (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]"
            />
          ))}
        </div>
      ) : null}

      {Object.keys(grouped).map((cat) => (
        <section key={cat} className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--es-text-soft)]">
            {CATEGORY_LABEL[cat as PersonaTemplate["category"]] ?? cat}
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {grouped[cat].map((t) => (
              <li key={t.key}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKey(t.key);
                    setCustomName(t.defaultName);
                    setCustomRelationship(t.relationship);
                    setError(null);
                  }}
                  className={`w-full rounded-2xl border bg-white/[0.03] p-5 text-left transition hover:border-violet-500/40 ${
                    selectedKey === t.key
                      ? "border-violet-500/70 ring-2 ring-violet-500/30"
                      : "border-[var(--es-border)]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500/40 to-rose-500/40 text-2xl"
                    >
                      {t.avatarEmoji ?? "✦"}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-[var(--es-text)]">
                        {t.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--es-text-soft)]">{t.tagline}</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-1">
                    {t.traits.slice(0, 3).map((trait, i) => (
                      <li
                        key={i}
                        className="text-xs leading-relaxed text-[var(--es-text-muted)]"
                      >
                        · {trait}
                      </li>
                    ))}
                  </ul>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {selectedTemplate ? (
        <div className="sticky bottom-0 -mx-4 border-t border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase tracking-wider text-[var(--es-text-soft)]">
                Selected
              </p>
              <p className="text-sm font-semibold text-[var(--es-text)]">
                {selectedTemplate.label}
              </p>
            </div>
            <label className="flex-1 min-w-0">
              <span className="block text-xs text-[var(--es-text-soft)]">Name</span>
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="mt-1 w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60"
              />
            </label>
            <label className="flex-1 min-w-0">
              <span className="block text-xs text-[var(--es-text-soft)]">Relationship</span>
              <input
                value={customRelationship}
                onChange={(e) => setCustomRelationship(e.target.value)}
                className="mt-1 w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60"
              />
            </label>
            <button
              type="button"
              disabled={instantiate.isPending}
              onClick={() =>
                instantiate.mutate({
                  key: selectedTemplate.key,
                  name: customName,
                  relationship: customRelationship,
                })
              }
              className="shrink-0 rounded-full bg-gradient-to-r from-violet-600 to-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:opacity-90 disabled:opacity-60"
            >
              {instantiate.isPending ? "Creating…" : "Use this persona"}
            </button>
          </div>
        </div>
      ) : null}

      <footer className="pt-4 text-center text-xs text-[var(--es-text-soft)]">
        Want to start from scratch instead?{" "}
        <Link href="/personas/new" className="text-violet-300 underline">
          Build a custom persona
        </Link>
        .
      </footer>
    </div>
  );
}
