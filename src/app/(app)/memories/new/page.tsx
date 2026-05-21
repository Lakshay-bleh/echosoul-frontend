"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { TrustStrip } from "@/components/trust-strip";
import {
  acceptForMemoryType,
  memoryTypeExpectsAttachment,
  uploadMemoryAttachment,
} from "@/lib/memory-media";
import { ApiHttpError, apiJson } from "@/lib/api";
import { invalidateDashboardQueries } from "@/lib/dashboard-cache";
import { useAuth } from "@/contexts/auth-context";
import type { Persona, UserMemory, UserMemoryType } from "@/types/api";

const types: UserMemoryType[] = [
  "TEXT",
  "NOTE",
  "IMAGE",
  "AUDIO",
  "VIDEO",
  "SCREENSHOT",
  "IMPORTED_CHAT",
];

function NewMemoryForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const prefillPersonaId = searchParams.get("personaId")?.trim() ?? "";
  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 30_000,
  });
  const [personaId, setPersonaId] = useState("");
  const [title, setTitle] = useState("");
  const [contentText, setContentText] = useState("");
  const [type, setType] = useState<UserMemoryType>("TEXT");
  const [memoryDate, setMemoryDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillPersonaId) setPersonaId(prefillPersonaId);
  }, [prefillPersonaId]);

  useEffect(() => {
    if (!memoryTypeExpectsAttachment(type)) {
      setFile(null);
    }
  }, [type]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      let mediaId: string | undefined;
      if (memoryTypeExpectsAttachment(type)) {
        if (!file) {
          setError("Choose a file for this memory type.");
          setSaving(false);
          return;
        }
        const media = await uploadMemoryAttachment(file, type);
        mediaId = media.id;
      }

      const body: Record<string, unknown> = {
        title: title.trim() || undefined,
        contentText: contentText.trim(),
        type,
        memoryDate: new Date(memoryDate).toISOString(),
      };
      if (mediaId) body.mediaId = mediaId;
      if (personaId.trim()) body.personaId = personaId.trim();

      const created = await apiJson<UserMemory>("/memories", {
        method: "POST",
        body: JSON.stringify(body),
      });
      invalidateDashboardQueries(qc);
      void qc.invalidateQueries({ queryKey: ["memories"] });
      router.push(`/memories/${created.id}`);
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 403) {
        setError(
          `${err.message} You can remove older memories or upgrade when Premium opens — see Settings → Plans.`,
        );
        return;
      }
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  const showAttach = memoryTypeExpectsAttachment(type);

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
      <header>
        <Link
          href={
            prefillPersonaId
              ? `/memories?personaId=${encodeURIComponent(prefillPersonaId)}`
              : "/memories"
          }
          className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]"
        >
          ← Back to memories
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-[var(--es-text)]">New memory</h1>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Text memories are words only. Image, video, audio, screenshot, and imported
          chat types need a file — pick the type first, then attach. Optionally attach a
          persona so Echo can retrieve this memory during chats with them.
        </p>
        <TrustStrip compact className="mt-5" />
      </header>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-3xl border border-[var(--es-border)] bg-white/[0.03] p-6"
      >
        <label className="block text-xs text-[var(--es-text-muted)]">
          Attach to persona{" "}
          <span className="text-[var(--es-text-faint)]">(optional — trains chat retrieval)</span>
          <select
            value={personaId}
            onChange={(e) => setPersonaId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
          >
            <option value="">None — gallery only</option>
            {(personasQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-[var(--es-text-muted)]">
          Type
          <select
            value={type}
            onChange={(e) => setType(e.target.value as UserMemoryType)}
            className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        {showAttach ? (
          <label className="block text-xs text-[var(--es-text-muted)]">
            Attachment <span className="text-rose-400/90">(required)</span>
            <input
              key={type}
              type="file"
              accept={acceptForMemoryType(type)}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="mt-1.5 block w-full text-sm text-[var(--es-text-soft)] file:mr-3 file:rounded-lg file:border-0 file:bg-rose-500/80 file:px-3 file:py-1.5 file:text-xs file:text-white"
            />
            {file ? (
              <p className="mt-1 text-[11px] text-[var(--es-text-muted)]">{file.name}</p>
            ) : (
              <p className="mt-1 text-[11px] text-[var(--es-text-faint)]">
                Changing type clears the file — attach again after switching.
              </p>
            )}
          </label>
        ) : null}
        <label className="block text-xs text-[var(--es-text-muted)]">
          Memory date
          <input
            type="date"
            value={memoryDate}
            onChange={(e) => setMemoryDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
          />
        </label>
        <label className="block text-xs text-[var(--es-text-muted)]">
          Title <span className="text-[var(--es-text-faint)]">(optional)</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
          />
        </label>
        <label className="block text-xs text-[var(--es-text-muted)]">
          What happened
          <textarea
            required
            value={contentText}
            onChange={(e) => setContentText(e.target.value)}
            rows={8}
            className="mt-1.5 w-full resize-y rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
            placeholder="Write in your own words…"
          />
        </label>
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        <button
          type="submit"
          disabled={
            saving ||
            !contentText.trim() ||
            (showAttach && !file)
          }
          className="w-full rounded-xl bg-rose-500/90 py-2.5 text-sm font-medium text-white transition hover:bg-rose-400 disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save memory"}
        </button>
      </form>
    </div>
  );
}

export default function NewMemoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-6 pb-8">
          <div className="h-8 w-32 animate-pulse rounded-lg bg-white/10" />
          <div className="h-64 animate-pulse rounded-3xl bg-white/5" />
        </div>
      }
    >
      <NewMemoryForm />
    </Suspense>
  );
}
