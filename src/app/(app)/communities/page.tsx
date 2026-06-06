/**
 * Communities ("Circles") — Reddit / Twitter / Instagram-flavored feed.
 *
 * Layout: two columns on lg+ — feed (left) + sidebar (right). On mobile the
 * sidebar collapses below the feed. Header is sticky to the page scroller.
 *
 * Wire-up:
 *  GET    /v1/community/posts?space=&scope=&sort=&q=&page=&limit=
 *  POST   /v1/community/posts
 *  POST   /v1/community/posts/:id/like        (toggle, returns { liked, likeCount })
 *  GET    /v1/community/posts/:id/comments
 *  POST   /v1/community/posts/:id/comments
 *  DELETE /v1/community/posts/:id
 */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { apiJson } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { useAuth } from "@/contexts/auth-context";
import { useRbac } from "@/contexts/rbac-context";
import { Permission } from "@/rbac/permissions";
import type {
  CommunityComment,
  CommunityLikeResponse,
  CommunityPost,
  PaginatedCommunityComments,
  PaginatedCommunityPosts,
} from "@/types/api";

type Space = { key: string; label: string; blurb: string; emoji: string };
const SPACES: Space[] = [
  { key: "lounge", label: "Lounge", blurb: "Daily check-ins & small wins", emoji: "☕" },
  { key: "stories", label: "Stories", blurb: "Long-form reflections", emoji: "📖" },
  { key: "wellbeing", label: "Wellbeing", blurb: "Mood, sleep, body", emoji: "🌿" },
  { key: "support", label: "Support", blurb: "Ask for or offer help", emoji: "🤝" },
  { key: "memories", label: "Memories", blurb: "Share gentle moments", emoji: "🫧" },
  { key: "creative", label: "Creative", blurb: "Art, words, sound", emoji: "🎨" },
];

type Sort = "new" | "top";
type Scope = "all" | "me";

function Ic({ d, size = 18, fill = "none" }: { d: string; size?: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const ICON_HEART = "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z";
const ICON_COMMENT = "M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z";
const ICON_SHARE = "M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8 M16 6l-4-4-4 4 M12 2v13";
const ICON_TRASH = "M3 6h18 M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2 M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6";
const ICON_X = "M18 6L6 18M6 6l12 12";
const ICON_SEARCH = "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35";

function relTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7);
  if (w < 5) return `${w}w`;
  return new Date(iso).toLocaleDateString();
}

function avatarInitials(name: string): string {
  return (
    name.replace(/^@/, "").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "•"
  );
}
function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue},70%,55%), hsl(${(hue + 35) % 360},70%,45%))`;
}


function MediaUploader({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-1.5">
      {value ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="attachment" className="h-24 w-full rounded-xl border border-[var(--es-border)] object-cover" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-1 top-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white"
          >
            Remove
          </button>
        </div>
      ) : null}
      <label className="es-btn-ghost flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setError(null);
            setBusy(true);
            try {
              const m = await uploadFile(f, "image");
              onChange(m.url);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Upload failed");
            } finally {
              setBusy(false);
            }
          }}
        />
        {busy ? "Uploading…" : value ? "Replace image" : "Attach image from PC (optional)"}
      </label>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

function Composer({ onCreated, defaultSpace }: { onCreated: () => void; defaultSpace: string | null }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [space, setSpace] = useState<string>(defaultSpace ?? "lounge");
  const [error, setError] = useState<string | null>(null);

  const m = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = { body: body.trim() };
      if (title.trim()) payload.title = title.trim();
      if (space) payload.space = space;
      if (tags.trim()) payload.tags = tags.trim();
      if (mediaUrl.trim()) payload.mediaUrl = mediaUrl.trim();
      return apiJson<CommunityPost>("/community/posts", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      setBody(""); setTitle(""); setTags(""); setMediaUrl(""); setOpen(false); onCreated();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not post."),
  });

  return (
    <div className="es-card-strong rounded-2xl p-3 sm:p-4">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="es-btn-ghost flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-[var(--es-text-muted)] hover:text-[var(--es-text)]">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full text-xs font-semibold text-white" style={{ background: "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-3))" }}>+</span>
          Share something with the circle…
        </button>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setError(null); if (!body.trim()) { setError("Write something first."); return; } m.mutate(); }} className="space-y-3">
          <div className="flex items-center gap-2">
            <select value={space} onChange={(e) => setSpace(e.target.value)} className="rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-1.5 text-xs text-[var(--es-text-soft)]">
              {SPACES.map((s) => (<option key={s.key} value={s.key}>{s.label}</option>))}
            </select>
            <button type="button" onClick={() => setOpen(false)} className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-[var(--es-text-muted)] hover:bg-white/5" aria-label="Close composer"><Ic d={ICON_X} /></button>
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" maxLength={280} className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What's on your mind?" rows={4} maxLength={20000} className="w-full resize-y rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm leading-relaxed text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tags (comma separated)" maxLength={280} className="rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-xs text-[var(--es-text-soft)] outline-none focus:border-[var(--es-border-accent)]" />
            <MediaUploader value={mediaUrl} onChange={setMediaUrl} />
          </div>
          {error ? <p className="text-xs text-rose-300">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="es-btn-ghost rounded-full px-4 py-2 text-xs font-medium">Cancel</button>
            <button type="submit" disabled={m.isPending || !body.trim()} className="es-btn-brand rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40">{m.isPending ? "Posting…" : "Post"}</button>
          </div>
        </form>
      )}
    </div>
  );
}

function Comments({ post, canModerate }: { post: CommunityPost; canModerate: boolean }) {
  const qc = useQueryClient();
  const key = ["community-comments", post.id] as const;
  const list = useQuery({
    queryKey: key,
    queryFn: () => apiJson<PaginatedCommunityComments>(`/community/posts/${post.id}/comments?page=1&limit=50`, { method: "GET" }),
  });
  const [draft, setDraft] = useState("");
  const post404 = list.error instanceof Error && /not found|404/i.test(list.error.message);

  const create = useMutation({
    mutationFn: () => apiJson<CommunityComment>(`/community/posts/${post.id}/comments`, { method: "POST", body: JSON.stringify({ body: draft.trim() }) }),
    onSuccess: async () => {
      setDraft("");
      await qc.invalidateQueries({ queryKey: key });
      qc.setQueriesData<PaginatedCommunityPosts>({ queryKey: ["community-feed"] }, (old) => old ? { ...old, items: old.items.map((p) => p.id === post.id ? { ...p, commentCount: (p.commentCount ?? 0) + 1 } : p) } : old);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiJson<{ ok: true }>(`/community/comments/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });

  return (
    <div className="space-y-2 border-t border-[var(--es-border)] px-4 py-3 sm:px-5">
      <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim() || create.isPending) return; create.mutate(); }} className="flex items-center gap-2">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a thoughtful comment…" maxLength={4000} className="flex-1 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]" />
        <button type="submit" disabled={!draft.trim() || create.isPending} className="es-btn-brand rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40">Reply</button>
      </form>
      {list.isLoading ? <p className="text-xs text-[var(--es-text-muted)]">Loading comments…</p> : null}
      {post404 ? <p className="text-xs text-amber-200/80">Comments need the latest backend. Restart the API to pick up the new endpoints.</p> : null}
      {!list.isLoading && list.data && list.data.items.length === 0 ? <p className="text-xs text-[var(--es-text-muted)]">No comments yet — be the first.</p> : null}
      <ul className="space-y-2">
        {(list.data?.items ?? []).map((c) => (
          <li key={c.id} className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white" style={{ background: avatarColor(c.author.displayName) }}>{avatarInitials(c.author.displayName)}</span>
            <div className="es-card min-w-0 flex-1 rounded-xl px-3 py-2">
              <div className="flex items-center gap-2 text-[11px] text-[var(--es-text-muted)]">
                <span className="font-medium text-[var(--es-text)]">{c.author.displayName}</span>
                <span>· {relTime(c.createdAt)}</span>
                {(c.isMine || canModerate) ? (
                  <button
                    type="button"
                    onClick={() => remove.mutate(c.id)}
                    disabled={remove.isPending}
                    className={`ml-auto text-[10px] font-medium disabled:opacity-40 ${canModerate && !c.isMine ? "text-amber-300 hover:underline" : "text-rose-300 hover:underline"}`}
                    title={canModerate && !c.isMine ? "Remove (mod action)" : "Delete"}
                  >
                    {canModerate && !c.isMine ? "Remove" : "Delete"}
                  </button>
                ) : null}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--es-text-soft)]">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PostCard({ p, onChanged, canModerate }: { p: CommunityPost; onChanged: () => void; canModerate: boolean }) {
  const qc = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [optimistic, setOptimistic] = useState<{ liked: boolean; likeCount: number } | null>(null);

  const liked = optimistic?.liked ?? p.likedByMe ?? false;
  const likeCount = optimistic?.likeCount ?? p.likeCount ?? 0;

  const like = useMutation({
    mutationFn: () => apiJson<CommunityLikeResponse>(`/community/posts/${p.id}/like`, { method: "POST" }),
    onMutate: () => setOptimistic({ liked: !liked, likeCount: Math.max(0, likeCount + (liked ? -1 : 1)) }),
    onSuccess: (res) => {
      setOptimistic(res);
      qc.setQueriesData<PaginatedCommunityPosts>({ queryKey: ["community-feed"] }, (old) => old ? { ...old, items: old.items.map((x) => x.id === p.id ? { ...x, likedByMe: res.liked, likeCount: res.likeCount } : x) } : old);
    },
    onError: () => setOptimistic(null),
  });
  const remove = useMutation({
    mutationFn: () => apiJson<{ ok: true }>(`/community/posts/${p.id}`, { method: "DELETE" }),
    onSuccess: () => onChanged(),
  });

  const author = p.author?.displayName ?? p.authorDisplayName;
  const handle = p.author?.handle ?? null;
  const tags = p.tags ?? [];
  const space = p.space ?? null;

  function shareLink() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/communities#post-${p.id}`;
    if (navigator.clipboard) void navigator.clipboard.writeText(url);
  }

  return (
    <article id={`post-${p.id}`} className="es-card-strong overflow-hidden rounded-2xl">
      <div className="flex items-start gap-3 px-4 pb-2 pt-4 sm:px-5">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-semibold text-white" style={{ background: avatarColor(author) }}>{avatarInitials(author)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
            <span className="truncate font-semibold text-[var(--es-text)]">{author}</span>
            {handle ? <span className="text-[var(--es-text-muted)]">@{handle}</span> : null}
            <span className="text-[var(--es-text-muted)]">·</span>
            <span className="text-[var(--es-text-muted)]">{relTime(p.createdAt)}</span>
          </div>
          {space ? <span className="mt-0.5 inline-block rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">{space}</span> : null}
        </div>
        {(p.isMine || canModerate) ? (
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => {
              const msg = canModerate && !p.isMine
                ? "Remove this post as a moderator action?"
                : "Delete this post? This cannot be undone.";
              if (window.confirm(msg)) remove.mutate();
            }}
            className={`disabled:opacity-40 ${canModerate && !p.isMine ? "text-amber-400/70 hover:text-amber-300" : "text-[var(--es-text-muted)] hover:text-rose-300"}`}
            title={canModerate && !p.isMine ? "Remove post (mod)" : "Delete post"}
            aria-label="Delete post"
          >
            <Ic d={ICON_TRASH} />
          </button>
        ) : null}
      </div>
      <div className="px-4 pb-2 sm:px-5">
        {p.title ? <h3 className="mb-1 text-base font-semibold leading-tight text-[var(--es-text)]">{p.title}</h3> : null}
        <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[var(--es-text-soft)]">{p.body}</p>
        {tags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((t) => (<span key={t} className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[11px] text-[var(--es-text-muted)]">#{t}</span>))}
          </div>
        ) : null}
      </div>
      {p.mediaUrl ? (
        <a href={p.mediaUrl} target="_blank" rel="noreferrer" className="block border-y border-[var(--es-border)] bg-black/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.mediaUrl} alt={p.title ?? "post media"} className="mx-auto max-h-[480px] w-full object-cover" loading="lazy" />
        </a>
      ) : null}
      <div className="flex items-center gap-1 px-2 py-1.5 text-[var(--es-text-muted)] sm:px-3">
        <button type="button" onClick={() => like.mutate()} disabled={like.isPending} className={`group flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition hover:bg-rose-500/10 hover:text-rose-300 ${liked ? "text-rose-300" : ""}`} aria-pressed={liked}>
          <Ic d={ICON_HEART} fill={liked ? "currentColor" : "none"} />
          <span className="tabular-nums">{likeCount}</span>
        </button>
        <button type="button" onClick={() => setShowComments((s) => !s)} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium hover:bg-white/5 hover:text-[var(--es-text)]">
          <Ic d={ICON_COMMENT} />
          <span className="tabular-nums">{p.commentCount ?? 0}</span>
        </button>
        <button type="button" onClick={shareLink} className="ml-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium hover:bg-white/5 hover:text-[var(--es-text)]" title="Copy link">
          <Ic d={ICON_SHARE} />
          <span className="hidden sm:inline">Share</span>
        </button>
      </div>
      {showComments ? <Comments post={p} canModerate={canModerate} /> : null}
    </article>
  );
}

export default function CommunitiesPage() {
  const { user } = useAuth();
  const { can } = useRbac();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();
  const canModerate = can(Permission.COMMUNITY_MODERATE);

  const [activeSpace, setActiveSpace] = useState<string | null>(null);
  const [scope, setScope] = useState<Scope>("all");
  const [sort, setSort] = useState<Sort>("new");
  const [q, setQ] = useState("");

  // Only send filter params the user explicitly chose. This way the old backend
  // (which strips unknown query keys) still accepts the request — and the new
  // backend honors the filters.
  const params = useMemo(() => {
    const sp = new URLSearchParams();
    if (activeSpace) sp.set("space", activeSpace);
    if (scope === "me") sp.set("scope", "me");
    if (sort === "top") sp.set("sort", "top");
    if (q.trim()) sp.set("q", q.trim());
    sp.set("page", "1");
    sp.set("limit", "30");
    return sp.toString();
  }, [activeSpace, scope, sort, q]);

  const feedKey = ["community-feed", params, uid] as const;
  const feed = useQuery({
    queryKey: feedKey,
    queryFn: () => apiJson<PaginatedCommunityPosts>(`/community/posts?${params}`, { method: "GET" }),
    enabled: !!uid,
  });
  const reload = () => qc.invalidateQueries({ queryKey: ["community-feed"] });

  return (
    <div className="mx-auto w-full max-w-6xl">
      <header className="sticky top-0 z-10 -mx-4 mb-4 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">CIRCLES</p>
            <h1 className="es-text-gradient text-xl font-semibold sm:text-2xl">Community</h1>
          </div>
          <div className="relative">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts, tags…" className="w-44 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] py-2 pl-9 pr-3 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)] sm:w-64" />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--es-text-muted)]"><Ic d={ICON_SEARCH} size={16} /></span>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button type="button" onClick={() => setActiveSpace(null)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${activeSpace === null ? "es-btn-brand text-white" : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"}`}>All</button>
          {SPACES.map((s) => (
            <button key={s.key} type="button" onClick={() => setActiveSpace(s.key)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${activeSpace === s.key ? "es-btn-brand text-white" : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"}`}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
          <div className="flex rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] p-0.5">
            {(["new", "top"] as Sort[]).map((s) => (
              <button key={s} type="button" onClick={() => setSort(s)} className={`rounded-full px-3 py-1 font-medium ${sort === s ? "bg-white/10 text-[var(--es-text)]" : "text-[var(--es-text-muted)]"}`}>{s === "new" ? "New" : "Top"}</button>
            ))}
          </div>
          <div className="flex rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] p-0.5">
            {(["all", "me"] as Scope[]).map((s) => (
              <button key={s} type="button" onClick={() => setScope(s)} className={`rounded-full px-3 py-1 font-medium ${scope === s ? "bg-white/10 text-[var(--es-text)]" : "text-[var(--es-text-muted)]"}`}>{s === "all" ? "Everyone" : "Mine"}</button>
            ))}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-3">
          <Composer onCreated={reload} defaultSpace={activeSpace} />
          {feed.isLoading ? (
            <div className="space-y-3">{[0, 1, 2].map((i) => (<div key={i} className="es-card h-40 animate-pulse rounded-2xl" />))}</div>
          ) : null}
          {feed.isError ? (
            <div className="es-card rounded-2xl p-4 text-sm text-amber-200/90">{feed.error instanceof Error ? feed.error.message : "Could not load the feed."}</div>
          ) : null}
          {feed.data && feed.data.items.length === 0 ? (
            <div className="es-card rounded-2xl px-6 py-10 text-center">
              <p className="text-sm text-[var(--es-text-muted)]">No posts here yet.</p>
              <p className="mt-1 text-xs text-[var(--es-text-faint)]">Be the first to share something.</p>
            </div>
          ) : null}
          <div className="space-y-3">
            {(feed.data?.items ?? []).map((p) => (<PostCard key={p.id} p={p} onChanged={reload} canModerate={canModerate} />))}
          </div>
        </div>
        <aside className="space-y-3 lg:sticky lg:top-44 lg:self-start">
          <div className="es-card rounded-2xl p-4">
            <p className="text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">SPACES</p>
            <ul className="mt-2 grid grid-cols-2 gap-1.5 lg:grid-cols-3 lg:gap-2">
              {SPACES.map((s) => (
                <li key={s.key}>
                  <button type="button" onClick={() => setActiveSpace(s.key)} className={`flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left transition hover:bg-white/5 ${activeSpace === s.key ? "bg-white/5" : ""}`}>
                    <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-[var(--es-border)] bg-white/5 text-[10px] font-semibold uppercase text-[var(--es-text-muted)]">{s.label.slice(0,1)}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[var(--es-text)]">{s.label}</span>
                      <span className="hidden truncate text-[11px] text-[var(--es-text-muted)] lg:block">{s.blurb}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="es-card rounded-2xl p-4 text-xs text-[var(--es-text-muted)]">
            <p className="text-[10px] font-semibold tracking-[0.25em]">SHORTCUTS</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <Link href="/chat" className="es-btn-ghost rounded-lg px-3 py-2 text-center text-[11px] font-medium">Chat</Link>
              <Link href="/memories" className="es-btn-ghost rounded-lg px-3 py-2 text-center text-[11px] font-medium">Memories</Link>
              <Link href="/journal" className="es-btn-ghost rounded-lg px-3 py-2 text-center text-[11px] font-medium">Journal</Link>
              <Link href="/wellbeing" className="es-btn-ghost rounded-lg px-3 py-2 text-center text-[11px] font-medium">Wellbeing</Link>
            </div>
          </div>
          <div className="es-card rounded-2xl p-4 text-xs text-[var(--es-text-muted)]">
            <p className="font-medium text-[var(--es-text)]">Be kind here.</p>
            <p className="mt-1 leading-relaxed">Posts are visible to other members in this workspace. Avoid sharing identifying details about others without consent.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
