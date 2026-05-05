"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiJson } from "@/lib/api";
import type { Persona, SpotifyIntegrationStatus } from "@/types/api";

// ── Spotify SDK types ──────────────────────────────────────────────────────────

declare global {
  interface Window {
    Spotify: {
      Player: new (opts: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SpotifySDKPlayer;
    };
    onSpotifyWebPlaybackSDKReady: () => void;
  }
}

type SpotifySDKPlayer = {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(event: string, cb: (data: unknown) => void): void;
  removeListener(event: string): void;
  getCurrentState(): Promise<SDKState | null>;
  setVolume(v: number): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  togglePlay(): Promise<void>;
  seek(ms: number): Promise<void>;
  previousTrack(): Promise<void>;
  nextTrack(): Promise<void>;
};

type SDKTrack = {
  id: string | null;
  uri: string;
  name: string;
  duration_ms: number;
  artists: Array<{ name: string; uri: string }>;
  album: { name: string; uri: string; images: Array<{ url: string }> };
};

type SDKState = {
  paused: boolean;
  position: number;
  duration: number;
  track_window: { current_track: SDKTrack; next_tracks: SDKTrack[]; previous_tracks: SDKTrack[] };
  shuffle: boolean;
  repeat_mode: number;
};

// ── API types ──────────────────────────────────────────────────────────────────

type SpotifyImage = { url: string; width: number | null; height: number | null };
type SpotifyArtist = { id: string; name: string; uri: string };
type SpotifyAlbum = { id: string; name: string; uri: string; images: SpotifyImage[]; artists: SpotifyArtist[]; release_date: string; total_tracks: number; tracks?: { items: SpotifyTrack[] } };
type SpotifyTrack = { id: string; name: string; uri: string; duration_ms: number; artists: SpotifyArtist[]; album: SpotifyAlbum; explicit: boolean; external_urls: { spotify: string } };
type SearchResults = { tracks?: { items: SpotifyTrack[] }; albums?: { items: SpotifyAlbum[] }; artists?: { items: Array<{ id: string; name: string; uri: string; images: SpotifyImage[]; genres: string[] }> } };
type SavedTracksPage = { items: Array<{ added_at: string; track: SpotifyTrack }>; total: number; next: string | null };
type RecentlyPlayed = { items: Array<{ played_at: string; track: SpotifyTrack }> };
type Tab = "search" | "library" | "recent";

function msToTime(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function imgAt(images: SpotifyImage[] | Array<{ url: string }>, size: "sm" | "md" | "lg" = "md") {
  const idx = size === "sm" ? 2 : size === "md" ? 1 : 0;
  return (images[idx] ?? images[0])?.url ?? "";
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
        <h1 className="text-2xl font-semibold text-[var(--es-text)]">Connect Spotify</h1>
        <p className="mt-2 text-sm text-[var(--es-text-soft)]">
          Link your Spotify account to search, play music, and add songs to persona memories.
        </p>
        <Link href="/settings" className="es-btn-brand mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold text-white">
          Go to Settings
        </Link>
      </div>
    );
  }

  return <SpotifyPlayer status={status.data} />;
}

// ── Web Playback SDK hook ──────────────────────────────────────────────────────

function useSpotifySDK() {
  const [sdkState, setSdkState] = useState<SDKState | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const playerRef = useRef<SpotifySDKPlayer | null>(null);
  const tokenRef = useRef<string>("");

  const token = useQuery({
    queryKey: ["spotify-token"],
    queryFn: () => apiJson<{ accessToken: string }>("/integrations/spotify/token"),
    staleTime: 50 * 60 * 1000,
    refetchInterval: 55 * 60 * 1000,
  });

  useEffect(() => {
    if (token.data) tokenRef.current = token.data.accessToken;
  }, [token.data]);

  const initSDK = useCallback(() => {
    if (!tokenRef.current || playerRef.current) return;

    const player = new window.Spotify.Player({
      name: "EchoSoul",
      getOAuthToken: (cb) => {
        apiJson<{ accessToken: string }>("/integrations/spotify/token")
          .then((r) => { tokenRef.current = r.accessToken; cb(r.accessToken); })
          .catch(() => cb(tokenRef.current));
      },
      volume: 0.8,
    });

    player.addListener("ready", (data) => {
      const { device_id } = data as { device_id: string };
      setDeviceId(device_id);
      setSdkReady(true);
      apiJson("/integrations/spotify/player/device", {
        method: "PUT",
        body: JSON.stringify({ deviceId: device_id }),
      }).catch(() => null);
    });

    player.addListener("player_state_changed", (state) => {
      setSdkState(state as SDKState | null);
    });

    player.addListener("not_ready", () => setSdkReady(false));
    player.addListener("initialization_error", (e) => console.warn("Spotify SDK init error", e));
    player.addListener("authentication_error", (e) => console.warn("Spotify SDK auth error", e));
    player.addListener("account_error", () => console.warn("Spotify Premium required for in-browser playback"));

    player.connect();
    playerRef.current = player;
  }, []);

  useEffect(() => {
    if (!token.data) return;
    if (window.Spotify) {
      initSDK();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;
    document.body.appendChild(script);
    window.onSpotifyWebPlaybackSDKReady = initSDK;
    return () => {
      playerRef.current?.disconnect();
      playerRef.current = null;
    };
  }, [token.data, initSDK]);

  return { sdkState, deviceId, sdkReady, player: playerRef };
}

// ── Player shell ───────────────────────────────────────────────────────────────

function SpotifyPlayer({ status }: { status: SpotifyIntegrationStatus }) {
  const [tab, setTab] = useState<Tab>("search");
  const [selectedAlbum, setSelectedAlbum] = useState<SpotifyAlbum | null>(null);
  const [addingTrack, setAddingTrack] = useState<SpotifyTrack | null>(null);
  const { sdkState, sdkReady, player } = useSpotifySDK();

  return (
    <div className="mx-auto max-w-5xl pb-16">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]">Back</Link>
          <h1 className="es-text-gradient mt-2 text-2xl font-semibold tracking-tight">Spotify</h1>
          <p className="text-xs text-[var(--es-text-muted)]">{status.displayName ?? status.spotifyUserId}</p>
        </div>
        <div className="text-right text-xs text-[var(--es-text-muted)]">
          {sdkReady ? (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
              Player ready
            </span>
          ) : (
            <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[var(--es-text-muted)]">
              Connecting...
            </span>
          )}
        </div>
      </header>

      <EmbeddedPlayer sdkState={sdkState} sdkReady={sdkReady} player={player} />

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

// ── Embedded player ────────────────────────────────────────────────────────────

function EmbeddedPlayer({
  sdkState,
  sdkReady,
  player,
}: {
  sdkState: SDKState | null;
  sdkReady: boolean;
  player: React.MutableRefObject<SpotifySDKPlayer | null>;
}) {
  const [vol, setVol] = useState(80);
  const track = sdkState?.track_window.current_track ?? null;
  const isPlaying = sdkState ? !sdkState.paused : false;
  const position = sdkState?.position ?? 0;
  const duration = sdkState?.duration ?? 0;
  const progress = duration > 0 ? (position / duration) * 100 : 0;

  function cmd(fn: () => Promise<void>) {
    fn().catch(() => null);
  }

  return (
    <div className="es-card-strong overflow-hidden rounded-2xl">
      {track ? (
        <div className="flex gap-0 sm:gap-0">
          {/* Album art */}
          <div className="relative hidden shrink-0 sm:block" style={{ width: 160, minHeight: 160 }}>
            <img
              src={imgAt(track.album.images, "md")}
              alt={track.album.name}
              className="h-full w-full object-cover"
              style={{ minHeight: 160 }}
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col p-4">
            {/* Track info */}
            <div className="flex items-start gap-3">
              <img src={imgAt(track.album.images, "sm")} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover sm:hidden" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-[var(--es-text)]">{track.name}</p>
                <p className="truncate text-sm text-[var(--es-text-muted)]">
                  {track.artists.map((a) => a.name).join(", ")} · {track.album.name}
                </p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-3 flex items-center gap-2 text-[10px] text-[var(--es-text-muted)]">
              <span className="w-7 text-right tabular-nums">{msToTime(position)}</span>
              <div
                className="h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/10"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = (e.clientX - rect.left) / rect.width;
                  cmd(() => player.current?.seek(Math.floor(pct * duration)) ?? Promise.resolve());
                }}
              >
                <div className="h-full rounded-full bg-[var(--es-brand-2)] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <span className="w-7 tabular-nums">{msToTime(duration)}</span>
            </div>

            {/* Controls */}
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <CtrlBtn onClick={() => cmd(() => player.current?.previousTrack() ?? Promise.resolve())} label="Prev">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>
                </CtrlBtn>
                <CtrlBtn
                  onClick={() => cmd(() => player.current?.togglePlay() ?? Promise.resolve())}
                  label={isPlaying ? "Pause" : "Play"}
                  primary
                >
                  {isPlaying ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path d="M8 5v14l11-7z"/></svg>
                  )}
                </CtrlBtn>
                <CtrlBtn onClick={() => cmd(() => player.current?.nextTrack() ?? Promise.resolve())} label="Next">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M6 18l8.5-6L6 6v12zm2.5-6 5.5 3.9V8.1L8.5 12zM16 6h2v12h-2z"/></svg>
                </CtrlBtn>
              </div>

              {/* Volume */}
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-[var(--es-text-muted)]"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>
                <input
                  type="range" min={0} max={100} value={vol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVol(v);
                    cmd(() => player.current?.setVolume(v / 100) ?? Promise.resolve());
                  }}
                  className="w-20 accent-[var(--es-brand-2)]"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 text-center">
          {sdkReady ? (
            <>
              <p className="font-medium text-[var(--es-text)]">EchoSoul player ready</p>
              <p className="mt-1 text-sm text-[var(--es-text-muted)]">Click play on any track below to start listening here.</p>
            </>
          ) : (
            <>
              <p className="font-medium text-[var(--es-text)]">Connecting player...</p>
              <p className="mt-1 text-sm text-[var(--es-text-muted)]">
                Spotify Premium is required for in-browser playback.{" "}
                <a href="https://open.spotify.com" target="_blank" rel="noopener noreferrer" className="underline">
                  Open Spotify app
                </a>{" "}
                to use controls without Premium.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function CtrlBtn({ onClick, label, primary, children }: { onClick: () => void; label: string; primary?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`rounded-full p-2 transition ${
        primary
          ? "bg-white/15 text-[var(--es-text)] hover:bg-white/25"
          : "text-[var(--es-text-soft)] hover:bg-white/10 hover:text-[var(--es-text)]"
      }`}
    >
      {children}
    </button>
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
        placeholder="Search songs, albums, artists..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[var(--es-border-accent)]"
        autoFocus
      />

      {results.isLoading && <div className="es-card h-20 animate-pulse rounded-2xl" />}

      {results.data && (
        <div className="space-y-5">
          {(results.data.tracks?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Tracks</p>
              <ul className="space-y-0.5">
                {results.data.tracks!.items.map((t) => (
                  <TrackRow key={t.id} track={t} onAddToMemory={onAddToMemory} />
                ))}
              </ul>
            </section>
          )}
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
          {(results.data.artists?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Artists</p>
              <div className="flex flex-wrap gap-2">
                {results.data.artists!.items.map((a) => (
                  <a key={a.id} href={`https://open.spotify.com/artist/${a.id}`} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-2xl border border-[var(--es-border)] bg-white/5 px-3 py-2 text-sm text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]">
                    {a.images[0] && <img src={a.images[0].url} alt={a.name} className="h-8 w-8 rounded-full object-cover" />}
                    <div>
                      <p className="font-medium text-[var(--es-text)]">{a.name}</p>
                      {a.genres[0] && <p className="text-[10px] text-[var(--es-text-muted)]">{a.genres[0]}</p>}
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {!debouncedQ && (
        <p className="py-8 text-center text-sm text-[var(--es-text-muted)]">Type to search Spotify</p>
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
      <p className="text-xs text-[var(--es-text-muted)]">{saved.data ? `${saved.data.total} saved tracks` : null}</p>
      {saved.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      <ul className="space-y-0.5">
        {(saved.data?.items ?? []).map(({ track, added_at }) => (
          <TrackRow key={track.id} track={track} sub={`Saved ${new Date(added_at).toLocaleDateString()}`} onAddToMemory={onAddToMemory} />
        ))}
      </ul>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button type="button" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - limit))}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40">Prev</button>
          <span className="text-xs text-[var(--es-text-muted)]">{page} / {totalPages}</span>
          <button type="button" disabled={!saved.data?.next} onClick={() => setOffset((o) => o + limit)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40">Next</button>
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
    <div className="space-y-0.5">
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
    mutationFn: (contextUri: string) => apiJson("/integrations/spotify/player/play", { method: "PUT", body: JSON.stringify({ contextUri }) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["spotify-player"] }),
  });

  const a = detail.data ?? album;

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]">Back</button>
      <div className="flex gap-4">
        <img src={imgAt(a.images, "lg")} alt={a.name} className="h-32 w-32 shrink-0 rounded-2xl object-cover sm:h-40 sm:w-40" />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Album</p>
          <h2 className="mt-1 text-xl font-semibold text-[var(--es-text)]">{a.name}</h2>
          <p className="text-sm text-[var(--es-text-soft)]">{a.artists.map((x) => x.name).join(", ")}</p>
          <p className="text-xs text-[var(--es-text-muted)]">{a.release_date?.slice(0, 4)} · {a.total_tracks} tracks</p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={play.isPending} onClick={() => play.mutate(a.uri)}
              className="es-btn-brand rounded-full px-4 py-1.5 text-xs font-semibold text-white">
              Play Album
            </button>
            <a href={`https://open.spotify.com/album/${a.id}`} target="_blank" rel="noopener noreferrer"
              className="rounded-full border border-[var(--es-border)] bg-white/5 px-4 py-1.5 text-xs font-semibold text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]">
              Open in Spotify
            </a>
          </div>
        </div>
      </div>
      {detail.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      <ul className="space-y-0.5">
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
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["spotify-player"] }),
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
        <>
          <span className="w-6 shrink-0 text-center text-xs text-[var(--es-text-muted)] group-hover:hidden">{index}</span>
          <button type="button" disabled={play.isPending} onClick={() => play.mutate()}
            className="hidden w-6 shrink-0 text-center text-[var(--es-text-soft)] group-hover:block hover:text-[var(--es-text)]">
            <svg viewBox="0 0 24 24" fill="currentColor" className="mx-auto h-3.5 w-3.5"><path d="M8 5v14l11-7z"/></svg>
          </button>
        </>
      ) : (
        <>
          {track.album?.images?.[2]?.url && (
            <img src={track.album.images[2].url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover group-hover:hidden" />
          )}
          <button type="button" disabled={play.isPending} onClick={() => play.mutate()}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[var(--es-text)] group-hover:flex">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M8 5v14l11-7z"/></svg>
          </button>
        </>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--es-text)]">{track.name}</p>
        <p className="truncate text-xs text-[var(--es-text-muted)]">
          {track.artists.map((a) => a.name).join(", ")}
          {sub ? ` · ${sub}` : ""}
          {track.explicit ? " · E" : ""}
        </p>
      </div>

      <span className="shrink-0 text-xs text-[var(--es-text-muted)]">{msToTime(track.duration_ms)}</span>

      <button type="button" disabled={toggleSave.isPending} onClick={() => toggleSave.mutate()}
        title={saved.data ? "Remove from library" : "Save"}
        className={`shrink-0 transition ${saved.data ? "text-emerald-400" : "text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100"}`}>
        <svg viewBox="0 0 24 24" fill={saved.data ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} className="h-4 w-4">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
      </button>

      <button type="button" onClick={() => onAddToMemory(track)}
        className="shrink-0 rounded-lg border border-[var(--es-border)] bg-white/5 px-2 py-1 text-[10px] font-semibold text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100 hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]">
        + Memory
      </button>
    </li>
  );
}

// ── Album Card ─────────────────────────────────────────────────────────────────

function AlbumCard({ album, onClick }: { album: SpotifyAlbum; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="group rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-3 text-left transition hover:border-[var(--es-border-accent)] hover:bg-white/5">
      <img src={imgAt(album.images, "md")} alt={album.name} className="mb-2 w-full rounded-xl object-cover" style={{ aspectRatio: "1/1" }} />
      <p className="truncate text-xs font-semibold text-[var(--es-text)]">{album.name}</p>
      <p className="truncate text-[10px] text-[var(--es-text-muted)]">{album.artists.map((a) => a.name).join(", ")} · {album.release_date?.slice(0, 4)}</p>
    </button>
  );
}

// ── Add to Memory Modal ────────────────────────────────────────────────────────

function AddToMemoryModal({ track, onClose }: { track: SpotifyTrack; onClose: () => void }) {
  const [personaId, setPersonaId] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  const personas = useQuery({
    queryKey: ["personas"],
    queryFn: () => apiJson<Persona[]>("/personas"),
    staleTime: 60_000,
  });

  const save = useMutation({
    mutationFn: () => apiJson("/integrations/spotify/memory", {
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
            <p className="text-xl font-semibold text-[var(--es-text)]">Saved to memories</p>
            <p className="mt-1 text-sm text-[var(--es-text-muted)]">
              {track.name} is now part of {personaId ? (personas.data?.find((p) => p.id === personaId)?.name ?? "this persona") + "'s" : "your"} memories.
            </p>
            <button type="button" onClick={onClose} className="es-btn-brand mt-4 rounded-full px-5 py-2 text-sm font-semibold text-white">Done</button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <img src={imgAt(track.album.images, "sm")} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--es-text)]">{track.name}</p>
                <p className="truncate text-sm text-[var(--es-text-muted)]">{track.artists.map((a) => a.name).join(", ")}</p>
              </div>
            </div>
            <p className="mt-5 text-sm text-[var(--es-text-soft)]">
              This song will be saved as a memory. The AI will use it to understand music preferences when chatting.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--es-text-soft)]">Link to persona (optional)</label>
                <select value={personaId} onChange={(e) => setPersonaId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text-soft)]">
                  <option value="">General memory</option>
                  {(personas.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--es-text-soft)]">Note (optional)</label>
                <textarea rows={2} placeholder="e.g. She loved this song, played it every evening..."
                  value={note} onChange={(e) => setNote(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[var(--es-border-accent)]" />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={onClose}
                className="flex-1 rounded-full border border-[var(--es-border)] bg-white/5 py-2 text-sm font-semibold text-[var(--es-text-soft)]">
                Cancel
              </button>
              <button type="button" disabled={save.isPending} onClick={() => save.mutate()}
                className="es-btn-brand flex-1 rounded-full py-2 text-sm font-semibold text-white disabled:opacity-50">
                {save.isPending ? "Saving..." : "Save Memory"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
