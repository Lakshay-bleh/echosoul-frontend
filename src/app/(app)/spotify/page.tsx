"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiJson } from "@/lib/api";
import type { Persona, SpotifyIntegrationStatus } from "@/types/api";

// ── Spotify API types ──────────────────────────────────────────────────────────

type SpotifyImage = { url: string; width: number | null; height: number | null };
type SpotifyArtist = { id: string; name: string; uri: string };
type SpotifyAlbum = { id: string; name: string; uri: string; images: SpotifyImage[]; artists: SpotifyArtist[]; release_date: string; total_tracks: number; tracks?: { items: SpotifyTrack[] } };
type SpotifyTrack = { id: string; name: string; uri: string; duration_ms: number; artists: SpotifyArtist[]; album: SpotifyAlbum; explicit: boolean; external_urls: { spotify: string } };
type SpotifyDevice = { id: string; name: string; type: string; is_active: boolean; volume_percent: number | null };
type PlayerState = { is_playing: boolean; progress_ms: number; item: SpotifyTrack | null; device: SpotifyDevice; repeat_state: string; shuffle_state: boolean } | null;
type SearchResults = { tracks?: { items: SpotifyTrack[] }; albums?: { items: SpotifyAlbum[] }; artists?: { items: Array<{ id: string; name: string; uri: string; images: SpotifyImage[]; genres: string[] }> } };
type SavedTracksPage = { items: Array<{ added_at: string; track: SpotifyTrack }>; total: number; next: string | null };
type RecentlyPlayed = { items: Array<{ played_at: string; track: SpotifyTrack }> };

type Tab = "search" | "library" | "recent";

function msToTime(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function trackImage(track: SpotifyTrack, size: "sm" | "md" | "lg" = "md") {
  const imgs = track.album?.images ?? [];
  return size === "sm" ? imgs[2]?.url ?? imgs[0]?.url : size === "md" ? imgs[1]?.url ?? imgs[0]?.url : imgs[0]?.url;
}

function albumImage(album: SpotifyAlbum, size: "sm" | "md" | "lg" = "md") {
  const imgs = album.images ?? [];
  return size === "sm" ? imgs[2]?.url ?? imgs[0]?.url : size === "md" ? imgs[1]?.url ?? imgs[0]?.url : imgs[0]?.url;
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function SpotifyPage() {
  const status = useQuery({
    queryKey: ["spotify-status"],
    queryFn: () => apiJson<SpotifyIntegrationStatus>("/integrations/spotify/status"),
    staleTime: 30_000,
  });

  if (status.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 py-12">
        {[1, 2, 3].map((i) => <div key={i} className="es-card h-16 animate-pulse rounded-2xl" />)}
      </div>
    );
  }

  if (!status.data?.connected) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <div className="text-5xl">🎵</div>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--es-text)]">Connect Spotify</h1>
        <p className="mt-2 text-sm text-[var(--es-text-soft)]">
          Link your Spotify account to search, play music, and add songs to persona memories.
        </p>
        <Link href="/settings" className="es-btn-brand mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold text-white">
          Go to Settings →
        </Link>
      </div>
    );
  }

  return <SpotifyPlayer status={status.data} />;
}

// ── Player shell ───────────────────────────────────────────────────────────────

function SpotifyPlayer({ status }: { status: SpotifyIntegrationStatus }) {
  const [tab, setTab] = useState<Tab>("search");
  const [selectedAlbum, setSelectedAlbum] = useState<SpotifyAlbum | null>(null);
  const [addingTrack, setAddingTrack] = useState<SpotifyTrack | null>(null);

  const player = useQuery({
    queryKey: ["spotify-player"],
    queryFn: () => apiJson<PlayerState>("/integrations/spotify/player"),
    refetchInterval: 5_000,
    staleTime: 3_000,
  });

  return (
    <div className="mx-auto max-w-5xl pb-16">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-xs text-[var(--es-text-muted)] hover:text-rose-300">← Home</Link>
          <h1 className="es-text-gradient mt-2 text-2xl font-semibold tracking-tight">Spotify</h1>
          <p className="text-xs text-[var(--es-text-muted)]">
            {status.displayName ?? status.spotifyUserId}
          </p>
        </div>
        <Link href="/settings" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]">Settings</Link>
      </header>

      {/* Now playing bar */}
      <NowPlayingBar state={player.data ?? null} />

      {/* Tabs */}
      <nav className="mt-5 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {(["search", "library", "recent"] as Tab[]).map((t) => (
          <button key={t} type="button" onClick={() => { setTab(t); setSelectedAlbum(null); }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
              tab === t ? "es-btn-brand text-white" : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
            }`}>
            {t === "search" ? "Search" : t === "library" ? "My Library" : "Recently Played"}
          </button>
        ))}
      </nav>

      <div className="mt-4">
        {selectedAlbum ? (
          <AlbumView album={selectedAlbum} onBack={() => setSelectedAlbum(null)} onAddToMemory={setAddingTrack} />
        ) : tab === "search" ? (
          <SearchPanel onAlbum={setSelectedAlbum} onAddToMemory={setAddingTrack} />
        ) : tab === "library" ? (
          <LibraryPanel onAddToMemory={setAddingTrack} />
        ) : (
          <RecentPanel onAddToMemory={setAddingTrack} />
        )}
      </div>

      {addingTrack && <AddToMemoryModal track={addingTrack} onClose={() => setAddingTrack(null)} />}
    </div>
  );
}

// ── Now Playing Bar ────────────────────────────────────────────────────────────

function NowPlayingBar({ state }: { state: PlayerState }) {
  const qc = useQueryClient();

  const cmd = useMutation({
    mutationFn: ({ action, body }: { action: string; body?: unknown }) =>
      apiJson(`/integrations/spotify/player/${action}`, { method: action === "play" || action === "pause" ? "PUT" : "POST", body: body ? JSON.stringify(body) : undefined }),
    onSuccess: () => setTimeout(() => void qc.invalidateQueries({ queryKey: ["spotify-player"] }), 600),
  });

  const track = state?.item;
  const isPlaying = state?.is_playing ?? false;

  return (
    <div className="es-card-strong rounded-2xl p-4">
      {track ? (
        <div className="flex items-center gap-4">
          {/* Art */}
          <img src={trackImage(track, "sm")} alt={track.album.name} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
          {/* Info */}
          <div className="min-w-0 flex-1">
            <a href={track.external_urls.spotify} target="_blank" rel="noopener noreferrer"
              className="truncate text-sm font-semibold text-[var(--es-text)] hover:underline">
              {track.name}
            </a>
            <p className="truncate text-xs text-[var(--es-text-muted)]">
              {track.artists.map((a) => a.name).join(", ")} · {track.album.name}
            </p>
            <p className="mt-0.5 text-[10px] text-[var(--es-text-muted)]">
              {state?.device?.name ?? "Unknown device"}
              {state?.device?.volume_percent != null ? ` · ${state.device.volume_percent}%` : ""}
            </p>
          </div>
          {/* Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" disabled={cmd.isPending} onClick={() => cmd.mutate({ action: "previous" })}
              className="rounded-full p-2 text-[var(--es-text-soft)] hover:bg-white/10 disabled:opacity-40">
              ⏮
            </button>
            <button type="button" disabled={cmd.isPending}
              onClick={() => cmd.mutate({ action: isPlaying ? "pause" : "play" })}
              className="rounded-full bg-white/10 p-2.5 text-lg text-[var(--es-text)] hover:bg-white/20 disabled:opacity-40">
              {isPlaying ? "⏸" : "▶"}
            </button>
            <button type="button" disabled={cmd.isPending} onClick={() => cmd.mutate({ action: "next" })}
              className="rounded-full p-2 text-[var(--es-text-soft)] hover:bg-white/10 disabled:opacity-40">
              ⏭
            </button>
          </div>
          <div className="hidden text-xs text-[var(--es-text-muted)] sm:block">
            {msToTime(state?.progress_ms ?? 0)} / {msToTime(track.duration_ms)}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 text-sm text-[var(--es-text-muted)]">
          <span className="text-2xl">🎵</span>
          <span>Nothing playing — open Spotify on any device and hit play.</span>
        </div>
      )}
    </div>
  );
}

// ── Search Panel ───────────────────────────────────────────────────────────────

function SearchPanel({ onAlbum, onAddToMemory }: { onAlbum: (a: SpotifyAlbum) => void; onAddToMemory: (t: SpotifyTrack) => void }) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length >= 2) timer.current = setTimeout(() => setDebouncedQ(q.trim()), 400);
    else setDebouncedQ("");
  }, [q]);

  const results = useQuery({
    queryKey: ["spotify-search", debouncedQ],
    queryFn: () => apiJson<SearchResults>(`/integrations/spotify/search?q=${encodeURIComponent(debouncedQ)}&type=track,album,artist&limit=10`),
    enabled: debouncedQ.length >= 2,
    staleTime: 30_000,
  });

  return (
    <div className="space-y-4">
      <input
        type="search"
        placeholder="Search songs, albums, artists…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[var(--es-border-accent)]"
        autoFocus
      />

      {results.isLoading && <div className="es-card h-20 animate-pulse rounded-2xl" />}

      {results.data && (
        <div className="space-y-5">
          {/* Tracks */}
          {(results.data.tracks?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Tracks</p>
              <ul className="space-y-1">
                {results.data.tracks!.items.map((t) => (
                  <TrackRow key={t.id} track={t} onAddToMemory={onAddToMemory} />
                ))}
              </ul>
            </section>
          )}
          {/* Albums */}
          {(results.data.albums?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Albums</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {results.data.albums!.items.map((a) => (
                  <AlbumCard key={a.id} album={a} onClick={() => onAlbum(a)} />
                ))}
              </div>
            </section>
          )}
          {/* Artists */}
          {(results.data.artists?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Artists</p>
              <div className="flex flex-wrap gap-2">
                {results.data.artists!.items.map((a) => (
                  <a key={a.id} href={`https://open.spotify.com/artist/${a.id}`} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-2xl border border-[var(--es-border)] bg-white/5 px-3 py-2 text-sm text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]">
                    {a.images[0] && <img src={a.images[0].url} alt={a.name} className="h-8 w-8 rounded-full object-cover" />}
                    <span className="font-medium text-[var(--es-text)]">{a.name}</span>
                    {a.genres[0] && <span className="text-xs text-[var(--es-text-muted)]">{a.genres[0]}</span>}
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {!debouncedQ && (
        <p className="py-8 text-center text-sm text-[var(--es-text-muted)]">Type to search Spotify…</p>
      )}
    </div>
  );
}

// ── Library Panel ──────────────────────────────────────────────────────────────

function LibraryPanel({ onAddToMemory }: { onAddToMemory: (t: SpotifyTrack) => void }) {
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const saved = useQuery({
    queryKey: ["spotify-saved", offset],
    queryFn: () => apiJson<SavedTracksPage>(`/integrations/spotify/tracks/saved?limit=${limit}&offset=${offset}`),
    staleTime: 30_000,
  });

  const totalPages = saved.data ? Math.ceil(saved.data.total / limit) : 1;
  const page = Math.floor(offset / limit) + 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--es-text-muted)]">{saved.data ? `${saved.data.total} saved tracks` : null}</p>
      </div>
      {saved.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      <ul className="space-y-1">
        {(saved.data?.items ?? []).map(({ track, added_at }) => (
          <TrackRow key={track.id} track={track} sub={`Saved ${new Date(added_at).toLocaleDateString()}`} onAddToMemory={onAddToMemory} />
        ))}
      </ul>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button type="button" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - limit))}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40">← Prev</button>
          <span className="text-xs text-[var(--es-text-muted)]">{page} / {totalPages}</span>
          <button type="button" disabled={!saved.data?.next} onClick={() => setOffset((o) => o + limit)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40">Next →</button>
        </div>
      )}
    </div>
  );
}

// ── Recently Played Panel ──────────────────────────────────────────────────────

function RecentPanel({ onAddToMemory }: { onAddToMemory: (t: SpotifyTrack) => void }) {
  const recent = useQuery({
    queryKey: ["spotify-recent"],
    queryFn: () => apiJson<RecentlyPlayed>("/integrations/spotify/recently-played?limit=30"),
    staleTime: 30_000,
  });

  return (
    <div className="space-y-1">
      {recent.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      {(recent.data?.items ?? []).map(({ track, played_at }, i) => (
        <TrackRow key={`${track.id}-${i}`} track={track} sub={new Date(played_at).toLocaleString()} onAddToMemory={onAddToMemory} />
      ))}
    </div>
  );
}

// ── Album View ─────────────────────────────────────────────────────────────────

function AlbumView({ album, onBack, onAddToMemory }: { album: SpotifyAlbum; onBack: () => void; onAddToMemory: (t: SpotifyTrack) => void }) {
  const qc = useQueryClient();
  const detail = useQuery({
    queryKey: ["spotify-album", album.id],
    queryFn: () => apiJson<SpotifyAlbum>(`/integrations/spotify/albums/${album.id}`),
    staleTime: 60_000,
  });

  const play = useMutation({
    mutationFn: (contextUri?: string) => apiJson("/integrations/spotify/player/play", { method: "PUT", body: JSON.stringify({ contextUri }) }),
    onSuccess: () => setTimeout(() => void qc.invalidateQueries({ queryKey: ["spotify-player"] }), 600),
  });

  const a = detail.data ?? album;

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]">← Back</button>
      <div className="flex gap-4">
        <img src={albumImage(a, "lg")} alt={a.name} className="h-32 w-32 shrink-0 rounded-2xl object-cover sm:h-40 sm:w-40" />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Album</p>
          <h2 className="mt-1 text-xl font-semibold text-[var(--es-text)]">{a.name}</h2>
          <p className="text-sm text-[var(--es-text-soft)]">{a.artists.map((x) => x.name).join(", ")}</p>
          <p className="text-xs text-[var(--es-text-muted)]">{a.release_date?.slice(0, 4)} · {a.total_tracks} tracks</p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={play.isPending} onClick={() => play.mutate(a.uri)}
              className="es-btn-brand rounded-full px-4 py-1.5 text-xs font-semibold text-white">
              ▶ Play Album
            </button>
            <a href={`https://open.spotify.com/album/${a.id}`} target="_blank" rel="noopener noreferrer"
              className="rounded-full border border-[var(--es-border)] bg-white/5 px-4 py-1.5 text-xs font-semibold text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]">
              Open in Spotify ↗
            </a>
          </div>
        </div>
      </div>

      {detail.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}

      <ul className="space-y-1">
        {(a.tracks?.items ?? []).map((t, i) => (
          <TrackRow key={t.id} track={{ ...t, album: a }} index={i + 1} onAddToMemory={onAddToMemory} />
        ))}
      </ul>
    </div>
  );
}

// ── Track Row ──────────────────────────────────────────────────────────────────

function TrackRow({ track, index, sub, onAddToMemory }: { track: SpotifyTrack; index?: number; sub?: string; onAddToMemory: (t: SpotifyTrack) => void }) {
  const qc = useQueryClient();

  const play = useMutation({
    mutationFn: () => apiJson("/integrations/spotify/player/play", { method: "PUT", body: JSON.stringify({ uris: [track.uri] }) }),
    onSuccess: () => setTimeout(() => void qc.invalidateQueries({ queryKey: ["spotify-player"] }), 600),
  });

  const saved = useQuery({
    queryKey: ["spotify-saved-check", track.id],
    queryFn: () => apiJson<boolean[]>(`/integrations/spotify/tracks/saved/check?ids=${track.id}`).then((r) => r[0]),
    staleTime: 60_000,
  });

  const toggleSave = useMutation({
    mutationFn: () =>
      saved.data
        ? apiJson(`/integrations/spotify/tracks/${track.id}/save`, { method: "DELETE" })
        : apiJson(`/integrations/spotify/tracks/${track.id}/save`, { method: "PUT" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["spotify-saved-check", track.id] }),
  });

  return (
    <li className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
      {index != null ? (
        <span className="w-6 shrink-0 text-center text-xs text-[var(--es-text-muted)] group-hover:hidden">{index}</span>
      ) : (
        track.album?.images?.[2]?.url && (
          <img src={track.album.images[2].url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
        )
      )}

      <button type="button" disabled={play.isPending} onClick={() => play.mutate()}
        className="hidden shrink-0 group-hover:block text-[var(--es-text-soft)] hover:text-[var(--es-text)]">
        ▶
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--es-text)]">{track.name}</p>
        <p className="truncate text-xs text-[var(--es-text-muted)]">
          {track.artists.map((a) => a.name).join(", ")}
          {sub ? ` · ${sub}` : ""}
          {track.explicit ? " · E" : ""}
        </p>
      </div>

      <span className="shrink-0 text-xs text-[var(--es-text-muted)]">{msToTime(track.duration_ms)}</span>

      <button type="button" title={saved.data ? "Remove from library" : "Save to library"}
        disabled={toggleSave.isPending}
        onClick={() => toggleSave.mutate()}
        className={`shrink-0 text-sm transition ${saved.data ? "text-emerald-400" : "text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100"}`}>
        {saved.data ? "♥" : "♡"}
      </button>

      <button type="button" title="Add to persona memory" onClick={() => onAddToMemory(track)}
        className="shrink-0 rounded-lg border border-[var(--es-border)] bg-white/5 px-2 py-1 text-[10px] font-semibold text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100 hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]">
        + Memory
      </button>

      <a href={track.external_urls.spotify} target="_blank" rel="noopener noreferrer"
        className="shrink-0 text-[10px] text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--es-text)]">
        ↗
      </a>
    </li>
  );
}

// ── Album Card ─────────────────────────────────────────────────────────────────

function AlbumCard({ album, onClick }: { album: SpotifyAlbum; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="group rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-3 text-left transition hover:border-[var(--es-border-accent)] hover:bg-white/5">
      <img src={albumImage(album, "md")} alt={album.name} className="mb-2 w-full rounded-xl object-cover" style={{ aspectRatio: "1/1" }} />
      <p className="truncate text-xs font-semibold text-[var(--es-text)]">{album.name}</p>
      <p className="truncate text-[10px] text-[var(--es-text-muted)]">{album.artists.map((a) => a.name).join(", ")} · {album.release_date?.slice(0, 4)}</p>
    </button>
  );
}

// ── Add to Memory Modal ────────────────────────────────────────────────────────

function AddToMemoryModal({ track, onClose }: { track: SpotifyTrack; onClose: () => void }) {
  const [personaId, setPersonaId] = useState<string>("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  const personas = useQuery({
    queryKey: ["personas"],
    queryFn: () => apiJson<Persona[]>("/personas"),
    staleTime: 60_000,
  });

  const save = useMutation({
    mutationFn: () =>
      apiJson("/integrations/spotify/memory", {
        method: "POST",
        body: JSON.stringify({
          trackId: track.id,
          trackName: track.name,
          artistName: track.artists.map((a) => a.name).join(", "),
          albumName: track.album.name,
          albumArtUrl: track.album.images[0]?.url,
          personaId: personaId || null,
          userNote: note.trim() || null,
        }),
      }),
    onSuccess: () => setDone(true),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="es-card-strong w-full max-w-md rounded-3xl p-6">
        {done ? (
          <div className="py-6 text-center">
            <div className="text-4xl">✅</div>
            <p className="mt-3 font-semibold text-[var(--es-text)]">Added to memories!</p>
            <p className="mt-1 text-sm text-[var(--es-text-muted)]">
              This song is now part of {personaId ? personas.data?.find((p) => p.id === personaId)?.name + "'s" : "your"} memories.
            </p>
            <button type="button" onClick={onClose} className="es-btn-brand mt-4 rounded-full px-5 py-2 text-sm font-semibold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <img src={track.album.images[1]?.url ?? track.album.images[0]?.url} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--es-text)]">{track.name}</p>
                <p className="truncate text-sm text-[var(--es-text-muted)]">{track.artists.map((a) => a.name).join(", ")}</p>
              </div>
            </div>

            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Add to Memory</p>
            <p className="mt-1 text-xs text-[var(--es-text-soft)]">
              This song will be saved as a memory. The AI will use it to understand music preferences when chatting.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--es-text-soft)]">Link to persona (optional)</label>
                <select
                  value={personaId}
                  onChange={(e) => setPersonaId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text-soft)]"
                >
                  <option value="">General memory (no specific persona)</option>
                  {(personas.data ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--es-text-soft)]">Note (optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. She loved this song, played it every evening…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[var(--es-border-accent)] resize-none"
                />
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button type="button" onClick={onClose}
                className="flex-1 rounded-full border border-[var(--es-border)] bg-white/5 py-2 text-sm font-semibold text-[var(--es-text-soft)]">
                Cancel
              </button>
              <button type="button" disabled={save.isPending} onClick={() => save.mutate()}
                className="flex-1 es-btn-brand rounded-full py-2 text-sm font-semibold text-white disabled:opacity-50">
                {save.isPending ? "Saving…" : "Save Memory"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
