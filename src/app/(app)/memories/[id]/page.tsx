"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  acceptForMemoryType,
  memoryTypeExpectsAttachment,
  uploadMemoryAttachment,
} from "@/lib/memory-media";
import {
  memoryWallpaperImageUrl,
  wallpaperPreferencesPayload,
  type WallpaperTarget,
} from "@/lib/memory-wallpaper";
import { apiJson } from "@/lib/api";
import { invalidateDashboardQueries } from "@/lib/dashboard-cache";
import { useAuth } from "@/contexts/auth-context";
import type {
  MemoryInsight,
  MemoryMedia,
  MemoryNote,
  Persona,
  SettingsOverview,
  UserMemory,
  UserMemoryDetail,
  UserMemoryType,
} from "@/types/api";

const MEMORY_TYPES: UserMemoryType[] = [
  "TEXT",
  "NOTE",
  "IMAGE",
  "AUDIO",
  "VIDEO",
  "SCREENSHOT",
  "IMPORTED_CHAT",
];

function MediaPreview({
  media,
  memoryType,
}: {
  media: MemoryMedia;
  memoryType: UserMemoryType;
}) {
  const mime = media.mimeType;
  if (
    memoryType === "VIDEO" ||
    mime.startsWith("video/")
  ) {
    return (
      <video
        src={media.url}
        controls
        className="max-h-[22rem] w-full rounded-2xl border border-[var(--es-border)] bg-black/40"
      />
    );
  }
  if (memoryType === "AUDIO" || mime.startsWith("audio/")) {
    return (
      <audio
        src={media.url}
        controls
        className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-surface)] px-2 py-3"
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- data URLs and remote URLs from API
    <img
      src={media.url}
      alt=""
      className="max-h-[22rem] w-full rounded-2xl border border-[var(--es-border)] object-contain"
    />
  );
}

function MemoryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const trashedView = searchParams.get("trashed") === "1";
  const qc = useQueryClient();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [noteDraft, setNoteDraft] = useState("");

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 30_000,
  });

  const memoryQuery = useQuery({
    queryKey: ["memory", id, uid, trashedView],
    queryFn: () =>
      apiJson<UserMemoryDetail>(
        `/memories/${id}${trashedView ? "?includeDeleted=1" : ""}`,
        { method: "GET" },
      ),
    enabled: !!uid && !!id,
  });

  const favoriteMut = useMutation({
    mutationFn: () =>
      apiJson<UserMemory>(`/memories/${id}/favorite`, { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["memory", id, uid] }),
  });

  const wallpaperMut = useMutation({
    mutationFn: async (target: WallpaperTarget) => {
      const mem = memoryQuery.data;
      if (!mem) throw new Error("Memory not loaded.");
      const url = memoryWallpaperImageUrl(mem);
      if (!url) {
        throw new Error(
          "Add an image or screenshot to this memory to use it as wallpaper.",
        );
      }
      return apiJson<SettingsOverview["preferences"]>("/settings/preferences", {
        method: "PATCH",
        body: JSON.stringify(wallpaperPreferencesPayload(url, target)),
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["settings", uid] });
    },
  });

  const analyzeMut = useMutation({
    mutationFn: () =>
      apiJson<MemoryInsight>(`/memories/${id}/analyze`, { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["memory", id, uid] }),
  });

  const trashMut = useMutation({
    mutationFn: () =>
      apiJson<{ ok: true }>(`/memories/${id}/trash`, { method: "PATCH" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["memories", uid] });
      invalidateDashboardQueries(qc);
      router.replace(`/memories/${id}?trashed=1`);
    },
  });

  const restoreMut = useMutation({
    mutationFn: () =>
      apiJson<UserMemory>(`/memories/${id}/restore`, { method: "PATCH" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["memories", uid] });
      invalidateDashboardQueries(qc);
      router.replace(`/memories/${id}`);
    },
  });

  const permanentMut = useMutation({
    mutationFn: () =>
      apiJson<{ ok: true }>(`/memories/${id}/permanent`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["memories", uid] });
      invalidateDashboardQueries(qc);
      router.push("/memories");
    },
  });

  const addNoteMut = useMutation({
    mutationFn: (noteContent: string) =>
      apiJson<MemoryNote>(`/memories/${id}/notes`, {
        method: "POST",
        body: JSON.stringify({ noteContent }),
      }),
    onSuccess: () => {
      setNoteDraft("");
      void qc.invalidateQueries({ queryKey: ["memory", id, uid] });
    },
  });

  const deleteNoteMut = useMutation({
    mutationFn: (noteId: string) =>
      apiJson<{ ok: true }>(`/memories/${id}/notes/${noteId}`, {
        method: "DELETE",
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["memory", id, uid] }),
  });

  const [editing, setEditing] = useState(false);
  const [editType, setEditType] = useState<UserMemoryType>("TEXT");
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [removeMedia, setRemoveMedia] = useState(false);
  const [editPersonaId, setEditPersonaId] = useState("");

  useEffect(() => {
    if (!memoryTypeExpectsAttachment(editType)) {
      setEditFile(null);
    }
  }, [editType]);

  const updateMut = useMutation({
    mutationFn: async () => {
      if (!m) throw new Error("No memory loaded.");
      const needs = memoryTypeExpectsAttachment(editType);
      const kept = !!(m.mediaId && !removeMedia);
      const added = !!editFile;
      if (needs && !kept && !added) {
        throw new Error("Attach a file for this memory type.");
      }
      let mediaPatch: { mediaId?: string | null } = {};
      if (removeMedia) mediaPatch = { mediaId: null };
      else if (editFile) {
        const up = await uploadMemoryAttachment(editFile, editType);
        mediaPatch = { mediaId: up.id };
      }
      return apiJson<UserMemory>(`/memories/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          type: editType,
          title: editTitle.trim() || null,
          contentText: editContent.trim(),
          memoryDate: new Date(editDate).toISOString(),
          personaId: editPersonaId.trim() ? editPersonaId.trim() : null,
          ...mediaPatch,
        }),
      });
    },
    onSuccess: () => {
      setEditing(false);
      setEditFile(null);
      setRemoveMedia(false);
      void qc.invalidateQueries({ queryKey: ["memory", id, uid] });
      void qc.invalidateQueries({ queryKey: ["memories", uid] });
      invalidateDashboardQueries(qc);
    },
  });

  function beginEdit() {
    if (!m) return;
    updateMut.reset();
    setEditType(m.type);
    setEditTitle(m.title ?? "");
    setEditContent(m.contentText);
    setEditDate(m.memoryDate.slice(0, 10));
    setEditFile(null);
    setRemoveMedia(false);
    setEditPersonaId(m.personaId ?? "");
    setEditing(true);
  }

  const m = memoryQuery.data;
  const notes = m?.notes ?? [];
  const wallpaperCandidate = m ? memoryWallpaperImageUrl(m) : null;

  return (
    <div className="space-y-8 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
      <Link href="/memories" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
        ← Memories
      </Link>

      {memoryQuery.isLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
      ) : null}
      {memoryQuery.isError ? (
        <p className="text-sm text-rose-300">
          Could not load this memory. It may have been deleted or you may not have access.
        </p>
      ) : null}

      {m ? (
        <>
          {m.deletedAt ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-950/25 px-4 py-3 text-sm text-amber-100/95">
              <p className="font-medium text-amber-50">This memory is in trash.</p>
              <p className="mt-1 text-xs text-amber-100/80">
                It is hidden from your gallery until you restore it.
              </p>
              <button
                type="button"
                disabled={restoreMut.isPending}
                onClick={() => void restoreMut.mutateAsync()}
                className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-950/30 px-4 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900/40 disabled:opacity-40"
              >
                {restoreMut.isPending ? "Restoring…" : "Restore memory"}
              </button>
            </div>
          ) : null}
          <header className="flex flex-col gap-4 border-b border-[var(--es-border)] pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
                {m.type} · {new Date(m.memoryDate).toLocaleString()}
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-[var(--es-text)]">
                {m.title?.trim() || "Memory"}
              </h1>
              {m.persona ? (
                <p className="mt-2 text-xs text-[var(--es-text-soft)]">
                  Linked persona:{" "}
                  <Link
                    href={`/personas/${m.persona.id}/edit`}
                    className="font-medium text-rose-300 hover:underline"
                  >
                    {m.persona.name}
                  </Link>
                  <span className="text-[var(--es-text-faint)]">
                    {" "}
                    — Echo can retrieve this in chat with them.
                  </span>
                </p>
              ) : (
                <p className="mt-2 text-xs text-[var(--es-text-faint)]">
                  Not linked to a persona. Edit this memory to attach one so it informs chats.
                </p>
              )}
              {m.description ? (
                <p className="mt-2 text-sm text-[var(--es-text-soft)]">{m.description}</p>
              ) : null}
              <p className="mt-3 max-w-3xl text-xs leading-relaxed text-[var(--es-text-faint)] sm:text-sm">
                Only you can see this memory while you are signed in. You can move it to trash or delete it permanently from EchoSoul.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void favoriteMut.mutateAsync()}
                disabled={favoriteMut.isPending || !!m.deletedAt}
                className="rounded-xl border border-[var(--es-border)] px-3 py-2 text-xs text-[var(--es-text)] hover:border-[var(--es-border-accent)] disabled:opacity-40"
              >
                {favoriteMut.isPending
                  ? "…"
                  : m.isFavorite
                    ? "Unfavorite"
                    : "Favorite"}
              </button>
              {wallpaperCandidate && !m.deletedAt ? (
                <>
                  <span
                    className="hidden h-8 w-px bg-white/10 sm:block"
                    aria-hidden
                  />
                  <div className="flex flex-wrap gap-2">
                    <span className="w-full text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--es-text-muted)] sm:hidden">
                      Wallpaper
                    </span>
                    <button
                      type="button"
                      disabled={wallpaperMut.isPending}
                      onClick={() =>
                        void wallpaperMut.mutateAsync("dashboard")
                      }
                      className="rounded-xl border border-fuchsia-400/35 bg-fuchsia-500/10 px-3 py-2 text-xs text-fuchsia-100 hover:bg-fuchsia-500/20 disabled:opacity-40"
                      title="Use this image behind Home & workspace"
                    >
                      Home wallpaper
                    </button>
                    <button
                      type="button"
                      disabled={wallpaperMut.isPending}
                      onClick={() => void wallpaperMut.mutateAsync("chat")}
                      className="rounded-xl border border-fuchsia-400/35 bg-fuchsia-500/10 px-3 py-2 text-xs text-fuchsia-100 hover:bg-fuchsia-500/20 disabled:opacity-40"
                      title="Use this image behind Chat only"
                    >
                      Chat wallpaper
                    </button>
                    <button
                      type="button"
                      disabled={wallpaperMut.isPending}
                      onClick={() => void wallpaperMut.mutateAsync("both")}
                      className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-100 hover:bg-rose-500/20 disabled:opacity-40"
                      title="Apply to Home and Chat"
                    >
                      Both
                    </button>
                  </div>
                </>
              ) : null}
              <button
                type="button"
                onClick={() => void analyzeMut.mutateAsync()}
                disabled={analyzeMut.isPending || !!m.deletedAt}
                className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-100 hover:bg-violet-500/20 disabled:opacity-40"
              >
                {analyzeMut.isPending ? "Analyzing…" : "Re-analyze"}
              </button>
              {!m.deletedAt ? (
                <button
                  type="button"
                  onClick={() => {
                    if (editing) {
                      setEditing(false);
                      updateMut.reset();
                    } else {
                      beginEdit();
                    }
                  }}
                  disabled={updateMut.isPending}
                  className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-100 hover:bg-sky-500/20 disabled:opacity-40"
                >
                  {editing ? "Cancel edit" : "Edit"}
                </button>
              ) : null}
              {!m.deletedAt ? (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      typeof window !== "undefined" &&
                      window.confirm(
                        "Move this memory to trash? You can restore it from this page or the Trash list.",
                      )
                    ) {
                      void trashMut.mutateAsync();
                    }
                  }}
                  disabled={trashMut.isPending}
                  className="rounded-xl border border-[var(--es-border-strong)] px-3 py-2 text-xs text-[var(--es-text-soft)] hover:border-amber-400/40 disabled:opacity-40"
                >
                  {trashMut.isPending ? "…" : "Move to trash"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  if (
                    typeof window !== "undefined" &&
                    window.confirm(
                      "Permanently delete this memory? This cannot be undone.",
                    )
                  ) {
                    void permanentMut.mutateAsync();
                  }
                }}
                disabled={permanentMut.isPending}
                className="rounded-xl border border-rose-500/30 px-3 py-2 text-xs text-rose-200 hover:bg-rose-950/40 disabled:opacity-40"
              >
                {permanentMut.isPending ? "…" : "Delete forever"}
              </button>
            </div>
          </header>

          {favoriteMut.isError ||
          wallpaperMut.isError ||
          analyzeMut.isError ||
          trashMut.isError ||
          restoreMut.isError ||
          permanentMut.isError ||
          addNoteMut.isError ||
          deleteNoteMut.isError ||
          updateMut.isError ? (
            <p className="rounded-xl border border-amber-500/25 bg-amber-950/30 px-3 py-2 text-sm text-amber-100/95">
              {favoriteMut.isError && favoriteMut.error instanceof Error
                ? favoriteMut.error.message
                : wallpaperMut.isError && wallpaperMut.error instanceof Error
                  ? wallpaperMut.error.message
                  : analyzeMut.isError && analyzeMut.error instanceof Error
                    ? analyzeMut.error.message
                    : trashMut.isError && trashMut.error instanceof Error
                      ? trashMut.error.message
                      : restoreMut.isError && restoreMut.error instanceof Error
                        ? restoreMut.error.message
                        : permanentMut.isError && permanentMut.error instanceof Error
                          ? permanentMut.error.message
                          : addNoteMut.isError && addNoteMut.error instanceof Error
                            ? addNoteMut.error.message
                            : deleteNoteMut.isError && deleteNoteMut.error instanceof Error
                              ? deleteNoteMut.error.message
                              : updateMut.isError && updateMut.error instanceof Error
                                ? updateMut.error.message
                                : "Something went wrong. Try again."}
            </p>
          ) : null}

          {editing && !m.deletedAt ? (
            <section className="rounded-2xl border border-sky-500/25 bg-sky-950/20 p-5">
              <h2 className="text-sm font-medium text-sky-100/90">Edit memory</h2>
              <div className="mt-4 space-y-4">
                <label className="block text-xs text-[var(--es-text-muted)]">
                  Attach to persona
                  <select
                    value={editPersonaId}
                    onChange={(e) => setEditPersonaId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-sky-400/40"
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
                    value={editType}
                    onChange={(e) =>
                      setEditType(e.target.value as UserMemoryType)
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-sky-400/40"
                  >
                    {MEMORY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                {memoryTypeExpectsAttachment(editType) ? (
                  <div className="space-y-2">
                    <label className="block text-xs text-[var(--es-text-muted)]">
                      {m.mediaId && !removeMedia
                        ? "Replace attachment (optional)"
                        : "Attachment (required)"}
                      <input
                        key={`${editType}-${removeMedia ? "r" : "k"}`}
                        type="file"
                        accept={acceptForMemoryType(editType)}
                        onChange={(e) =>
                          setEditFile(e.target.files?.[0] ?? null)
                        }
                        className="mt-1.5 block w-full text-sm text-[var(--es-text-soft)] file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/80 file:px-3 file:py-1.5 file:text-xs file:text-white"
                      />
                    </label>
                    {m.media && !removeMedia ? (
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--es-text-soft)]">
                        <input
                          type="checkbox"
                          checked={removeMedia}
                          onChange={(e) => {
                            setRemoveMedia(e.target.checked);
                            if (e.target.checked) setEditFile(null);
                          }}
                        />
                        Remove current attachment
                      </label>
                    ) : null}
                    <p className="text-[11px] text-[var(--es-text-faint)]">
                      Changing type clears an in-progress file pick — choose the type,
                      then attach.
                    </p>
                  </div>
                ) : null}
                <label className="block text-xs text-[var(--es-text-muted)]">
                  Memory date
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-sky-400/40"
                  />
                </label>
                <label className="block text-xs text-[var(--es-text-muted)]">
                  Title
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-sky-400/40"
                  />
                </label>
                <label className="block text-xs text-[var(--es-text-muted)]">
                  What happened
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={8}
                    className="mt-1.5 w-full resize-y rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-sky-400/40"
                  />
                </label>
                <button
                  type="button"
                  disabled={
                    updateMut.isPending ||
                    !editContent.trim() ||
                    (memoryTypeExpectsAttachment(editType) &&
                      !(m.mediaId && !removeMedia) &&
                      !editFile)
                  }
                  onClick={() => updateMut.mutate()}
                  className="rounded-xl bg-sky-500/90 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  {updateMut.isPending ? "Saving…" : "Save changes"}
                </button>
              </div>
            </section>
          ) : null}

          {!editing && m.media ? (
            <div className="overflow-hidden rounded-2xl border border-[var(--es-border)] bg-black/20">
              <MediaPreview media={m.media} memoryType={m.type} />
            </div>
          ) : null}

          {!editing ? (
            <article>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--es-text)]">
                {m.contentText}
              </p>
            </article>
          ) : null}

          {m.insights?.[0] ? (
            <section className="rounded-2xl border border-violet-500/20 bg-violet-950/20 p-5">
              <h2 className="text-sm font-medium text-violet-100">Latest insight</h2>
              <p className="mt-2 text-sm text-[var(--es-text-soft)]">{m.insights[0].summary}</p>
              {m.insights[0].keywords?.length ? (
                <p className="mt-3 text-xs text-[var(--es-text-muted)]">
                  Keywords: {m.insights[0].keywords.join(", ")}
                </p>
              ) : null}
              <p className="mt-3 text-[10px] leading-relaxed text-[var(--es-text-faint)]">
                Insights are supportive reflections only — not facts about you or others, and not clinical advice.
              </p>
            </section>
          ) : null}

          <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
            <h2 className="text-sm font-medium text-rose-100/90">Your notes</h2>
            <p className="mt-1 text-xs text-[var(--es-text-muted)]">
              Private annotations on this memory — used for your reflection, not sent to the model automatically.
            </p>
            <ul className="mt-4 space-y-3">
              {notes.map((n) => (
                <li
                  key={n.id}
                  className="rounded-xl border border-[var(--es-border)] bg-[var(--es-surface)] px-3 py-2 text-sm text-[var(--es-text-soft)]"
                >
                  <p className="whitespace-pre-wrap">{n.content}</p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--es-text-faint)]">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("Remove this note?")) {
                          void deleteNoteMut.mutateAsync(n.id);
                        }
                      }}
                      className="text-rose-400/90 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
              {notes.length === 0 ? (
                <li className="text-sm text-[var(--es-text-muted)]">No notes yet.</li>
              ) : null}
            </ul>
            {!m.deletedAt ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={3}
                  className="min-h-[5rem] flex-1 rounded-xl border border-[var(--es-border)] bg-[var(--es-surface)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-rose-400/40"
                  placeholder="Add a note…"
                />
                <button
                  type="button"
                  disabled={addNoteMut.isPending || !noteDraft.trim()}
                  onClick={() => addNoteMut.mutate(noteDraft.trim())}
                  className="rounded-xl bg-rose-500/90 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  {addNoteMut.isPending ? "Saving…" : "Save note"}
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[var(--es-text-muted)]">
                Notes are read-only while this memory is in trash.
              </p>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

export default function MemoryDetailPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-6 w-32 animate-pulse rounded bg-white/10" />
          <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
        </div>
      }
    >
      <MemoryDetailPage />
    </Suspense>
  );
}
