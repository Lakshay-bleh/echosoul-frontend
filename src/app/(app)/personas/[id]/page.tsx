"use client";

/**
 * Persona profile — strictly read-only display of everything you have on this
 * persona. All editing happens at /personas/[id]/edit (linked from the hero).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { VoiceProfileEditor } from "@/components/voice-profile-editor";
import type { ConversationWithPersona, Persona } from "@/types/api";

function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue},70%,55%), hsl(${(hue + 35) % 360},70%,45%))`;
}
function avatarInitials(name: string): string {
  return (
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "·"
  );
}

function Stat({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="es-card rounded-xl p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
        {label}
      </p>
      <p className="mt-1 text-sm text-[var(--es-text)]">{value}</p>
    </div>
  );
}

function Block({
  title,
  children,
  empty,
}: {
  title: string;
  children?: React.ReactNode;
  empty?: string;
}) {
  return (
    <section className="es-card-strong rounded-2xl p-5 sm:p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
        {title}
      </p>
      <div className="mt-3 text-[14.5px] leading-relaxed text-[var(--es-text-soft)]">
        {children ? children : <p className="text-[var(--es-text-muted)]">{empty ?? "Not set."}</p>}
      </div>
    </section>
  );
}

function Para({ value }: { value: string | null | undefined }) {
  if (!value || !value.trim()) return null;
  return <p className="whitespace-pre-wrap">{value.trim()}</p>;
}

export default function PersonaHubPage() {
  const params = useParams<{ id: string }>();
  const personaId = typeof params.id === "string" ? params.id : "";
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const router = useRouter();
  const qc = useQueryClient();

  const personaQuery = useQuery({
    queryKey: ["persona", personaId, uid],
    queryFn: () => apiJson<Persona>(`/personas/${personaId}`, { method: "GET" }),
    enabled: !!uid && !!personaId,
  });

  const [chatErr, setChatErr] = useState<string | null>(null);
  const [showVoiceStudio, setShowVoiceStudio] = useState(false);
  const startChat = useMutation({
    mutationFn: () =>
      apiJson<ConversationWithPersona>("/conversations", {
        method: "POST",
        body: JSON.stringify({ personaId }),
      }),
    onMutate: () => setChatErr(null),
    onSuccess: (conv) => {
      void qc.invalidateQueries({ queryKey: ["conversations", uid] });
      router.push(`/chat/${conv.id}`);
    },
    onError: (e: Error) => setChatErr(e.message),
  });

  if (!personaId) return <p className="text-sm text-amber-200">Invalid persona.</p>;
  if (personaQuery.isError) {
    return (
      <div className="space-y-3">
        <Link href="/personas" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">← Personas</Link>
        <p className="text-sm text-rose-200">
          {personaQuery.error instanceof Error ? personaQuery.error.message : "Could not load persona."}
        </p>
      </div>
    );
  }
  if (personaQuery.isLoading || !personaQuery.data) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-40 animate-pulse rounded-lg bg-white/10" />
        <div className="es-card h-48 animate-pulse rounded-2xl" />
      </div>
    );
  }

  const p = personaQuery.data;
  const voiceLine = [p.voicePitch, p.voicePace].filter(Boolean).join(" · ");
  const tags = (p.voiceLanguages ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-12">
      <Link href="/personas" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
        ← Personas
      </Link>

      {/* HERO */}
      <section className="es-card-strong overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
          {p.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatarUrl} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
          ) : (
            <span
              aria-hidden
              className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl text-xl font-semibold text-white"
              style={{ background: avatarColor(p.id) }}
            >
              {avatarInitials(p.name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
              {p.kind.replace("_", " ").toLowerCase()}
              {p.companionStyle ? ` · ${String(p.companionStyle).replace(/_/g, " ").toLowerCase()}` : ""}
              {p.isArchived ? " · archived" : ""}
            </p>
            <h1 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{p.name}</h1>
            <p className="mt-1 text-xs text-[var(--es-text-muted)]">
              {[p.relationship, p.voiceRegion].filter(Boolean).join(" · ") || "—"}
            </p>
            {p.description ? (
              <p className="mt-3 max-w-2xl text-sm text-[var(--es-text-soft)]">{p.description}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={startChat.isPending}
                onClick={() => void startChat.mutate()}
                className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40"
              >
                {startChat.isPending ? "Starting…" : "Talk"}
              </button>
              <Link
                href={`/personas/${personaId}/training`}
                className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium"
              >
                Train
              </Link>
              <Link href={`/personas/${personaId}/edit`} className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium">
                Edit details
              </Link>
              <Link
                href={`/memories?personaId=${encodeURIComponent(personaId)}`}
                className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium"
              >
                Memories
              </Link>
              <Link
                href={`/memories/timeline?personaId=${encodeURIComponent(personaId)}`}
                className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium"
              >
                &#x1F4C5; Timeline
              </Link>
              <button
                type="button"
                onClick={() => setShowVoiceStudio((v) => !v)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                  showVoiceStudio
                    ? "bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/30"
                    : "es-btn-ghost"
                }`}
              >
                🎙 Voice Studio
              </button>
            </div>
            {chatErr ? <p className="mt-2 text-xs text-rose-300">{chatErr}</p> : null}
          </div>
        </div>
      </section>

      {/* QUICK FACTS */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Relationship" value={p.relationship} />
        <Stat label="Region" value={p.voiceRegion} />
        <Stat label="Voice" value={voiceLine || null} />
        <Stat label="Accent" value={p.voiceAccent} />
      </div>
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
            Languages
          </span>
          {tags.map((t) => (
            <span key={t} className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[11px] text-[var(--es-text-soft)]">
              {t}
            </span>
          ))}
        </div>
      ) : null}

      {/* VOICE SAMPLE — read-only player only */}
      {p.voiceSampleUrl ? (
        <section className="es-card-strong rounded-2xl p-5 sm:p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
            Voice sample
          </p>
          <audio controls src={p.voiceSampleUrl} className="mt-3 w-full" />
          <p className="mt-2 text-[11px] text-[var(--es-text-faint)]">
            Replace it from the Edit screen.
          </p>
        </section>
      ) : null}

      {/* VOICE STUDIO — collapsible adaptive voice editor */}
      {showVoiceStudio ? (
        <VoiceProfileEditor
          personaId={personaId}
          personaName={p.name}
          onClose={() => setShowVoiceStudio(false)}
        />
      ) : null}

      {/* PROFILE BLOCKS */}
      <Block title="Vocabulary & cadence"><Para value={p.vocabularyCadence} /></Block>
      <Block title="Speech patterns"><Para value={p.speechPatterns} /></Block>
      <Block title="Humor, warmth & emotional range"><Para value={p.humorEmotionalTone} /></Block>
      <Block title="Topics & values"><Para value={p.topicsValues} /></Block>
      <Block title="Boundaries (never do / say)"><Para value={p.avoidBoundaries} /></Block>
      <Block title="Sample phrases">
        {p.samplePhrases ? (
          <ul className="space-y-1.5">
            {p.samplePhrases.split("\n").map((line, i) => {
              const t = line.trim();
              if (!t) return null;
              return (
                <li key={i} className="rounded-xl border border-[var(--es-border)] bg-white/[0.03] px-3 py-2 text-sm">
                  {t}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[var(--es-text-muted)]">Not set.</p>
        )}
      </Block>
      <Block title="Greeting" empty="No opening line yet."><Para value={p.initialGreeting} /></Block>

      <p className="pt-2 text-center text-[11px] text-[var(--es-text-muted)]">
        Want to change anything? Open the{" "}
        <Link href={`/personas/${personaId}/edit`} className="font-medium text-rose-300 hover:underline">
          editor
        </Link>
        .
      </p>
    </div>
  );
}
