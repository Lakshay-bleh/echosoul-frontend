/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { apiJson } from "@/lib/api";
import {
  useSpotifyWebPlayer,
  type WebPlayerState,
  type WebPlayerTrack,
} from "@/hooks/use-spotify-web-player";
import type { Persona, SpotifyIntegrationStatus } from "@/types/api";

// ── API types ──────────────────────────────────────────────────────────────────

type SpotifyImage = { url: string; width: number | null; height: number | null };
type SpotifyArtist = { id: string; name: string; uri: string };
type SpotifyAlbum = {
  id: string; name: string; uri: string;
  images: SpotifyImage[];
  artists: SpotifyArtist[];
  release_date: string;
  total_tracks: number;
  tracks?: { items: SpotifyTrack[] };
};
type SpotifyTrack = {
  id: string; name: string; uri: string;
  duration_ms: number;
  artists: SpotifyArtist[];
  album: SpotifyAlbum;
  explicit: boolean;
  external_urls: { spotify: string };
};
/** REST API polling state — used as fallback when SDK isn't active. */
type ApiPlayerState = {
  is_playing: boolean;
  progress_ms: number;
  item: SpotifyTrack | null;
  device: { id: string; name: string; type: string; volume_percent: number } | null;
  shuffle_state: boolean;
  repeat_state: "off" | "track" | "context";
} | null;

type SearchResults = {
  tracks?: { items: SpotifyTrack[] };
  albums?: { items: SpotifyAlbum[] };
  artists?: { items: Array<{ id: string; name: string; uri: string; images: SpotifyImage[]; genres: string[] }> };
};
type SavedTracksPage = { items: Array<{ added_at: string; track: SpotifyTrack }>; total: number; next: string | null };
type RecentlyPlayed = { items: Array<{ played_at: string; track: SpotifyTrack }> };
type Tab = "search" | "library" | "recent";

// ── Helpers ────────────────────────────────────────────────────────────────────

function msToTime(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function imgAt(
  images: SpotifyImage[] | Array<{ url: string }> | undefined | null,
  size: "sm" | "md" | "lg" = "md",
) {
  if (!images?.length) return "";
  const idx = size === "sm" ? 2 : size === "md" ? 1 : 0;
  return (images[idx] ?? images[0])?.url ?? "";
}

/** Convert SDK WebPlayerTrack → SpotifyTrack shape for unified rendering. */
function sdkTrackToSpotify(t: WebPlayerTrack): SpotifyTrack {
  return {
    id: t.id ?? "",
    name: t.name,
    uri: t.uri,
    duration_ms: t.duration_ms,
    artists: t.artists.map((a) => ({ id: a.uri, name: a.name, uri: a.uri })),
    album: {
      id: t.album.uri,
      name: t.album.name,
      uri: t.album.uri,
      images: t.album.images.map((img) => ({ url: img.url, width: null, height: null })),
      artists: [],
      release_date: "",
      total_tracks: 0,
    },
    explicit: false,
    external_urls: { spotify: "" },
  };
}

// ── Root page ─────────────────────────────────────────────────────────────────

export default function SpotifyPage() {
  const status = useQuery({
    queryKey: ["spotify-status"],
    queryFn: () => apiJson<SpotifyIntegrationStatus>("/integrations/spotify/status"),
    staleTime: 30_000,
  });

  if (status.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 py-12">
        {[1, 2, 3].map((i) => (
          <div key={i} className="es-card h-16 animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!status.data?.connected) {
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-[#1DB954]/10">
          <svg viewBox="0 0 24 24" fill="#1DB954" className="h-10 w-10">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
          </svg>
        </div>
        <h1 className="text-2xl font-semibold text-[var(--es-text)]">Connect Spotify</h1>
        <p className="mt-2 text-sm text-[var(--es-text-soft)]">
          Link your Spotify account to search tracks, browse your library, save songs to memories, and control playback.
        </p>
        <div className="mt-4 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-4 py-3 text-left text-xs text-[var(--es-text-soft)]">
          <p className="font-semibold text-[var(--es-text)]">Works with any Spotify account:</p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
            <li>Search, browse, and save songs as memories ✓</li>
            <li>Control playback on Spotify mobile / desktop app ✓</li>
            <li className="text-[var(--es-text-muted)]">
              In-browser audio streaming — <span className="text-amber-300">Spotify Premium only</span>
            </li>
          </ul>
        </div>
        <Link
          href="/settings"
          className="mt-6 inline-block rounded-full bg-[#1DB954] px-7 py-3 text-sm font-semibold text-black shadow-lg transition hover:bg-[#1ed760]"
        >
          Connect in Settings →
        </Link>
      </div>
    );
  }

  return <SpotifyApp status={status.data} />;
}

// ── Scope / Premium warnings ───────────────────────────────────────────────────

function ScopeError() {
  return (
    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
      <p className="font-medium">Permission missing</p>
      <p className="mt-0.5 text-xs text-amber-200/80">
        Your Spotify connection was authorised before new permissions were added.{" "}
        <Link href="/settings" className="underline hover:text-white">
          Go to Settings → disconnect and reconnect Spotify
        </Link>{" "}
        to grant access.
      </p>
    </div>
  );
}

function ScopeMissingBanner() {
  return (
    <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-4 text-sm text-rose-100">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-xl">🔑</span>
        <div className="space-y-1.5">
          <p className="font-semibold text-rose-100">Spotify reconnect required</p>
          <p className="text-xs text-rose-200/80">
            Spotify added a new required permission (<code className="rounded bg-white/10 px-1 py-0.5 font-mono">web-playback</code>)
            for in-browser playback in 2024. Your existing connection was created before this was added, so the browser
            player cannot authenticate.
          </p>
          <p className="mt-1 text-xs text-rose-200/70">
            <strong>Fix:</strong> Go to{" "}
            <Link href="/settings" className="underline hover:text-white">
              Settings → Integrations
            </Link>
            , disconnect Spotify, then reconnect. Takes 30 seconds.
          </p>
        </div>
      </div>
    </div>
  );
}

function PremiumBanner({ error }: { error: string }) {
  return (
    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-4 text-sm text-amber-100">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-xl">🎵</span>
        <div className="flex-1 space-y-1.5">
          <p className="font-semibold text-amber-100">Spotify Premium is required for in-browser playback</p>
          <p className="text-xs text-amber-200/80">{error}</p>
          <p className="text-xs text-amber-200/70">
            The Spotify Web Playback SDK uses Widevine DRM to stream audio — this only works with a{" "}
            <a
              href="https://www.spotify.com/in/premium/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-amber-100"
            >
              Spotify Premium
            </a>{" "}
            account.
          </p>
          <div className="mt-2 rounded-xl border border-amber-400/20 bg-black/20 px-3 py-2 text-xs text-amber-200/80">
            <p className="font-medium text-amber-100">What you can still do without Premium:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>Search tracks, albums, artists</li>
              <li>Browse and manage your saved library</li>
              <li>Save songs as EchoSoul memories</li>
              <li>Control playback on Spotify mobile / desktop app if it&apos;s already open</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── App shell ─────────────────────────────────────────────────────────────────

function SpotifyApp({ status }: { status: SpotifyIntegrationStatus }) {
  const [tab, setTab] = useState<Tab>("search");
  const [selectedAlbum, setSelectedAlbum] = useState<SpotifyAlbum | null>(null);
  const [addingTrack, setAddingTrack] = useState<SpotifyTrack | null>(null);
  const qc = useQueryClient();

  // ── Web Playback SDK ────────────────────────────────────────────────────────
  const sdk = useSpotifyWebPlayer(true);

  // Auto-transfer playback to the browser device once the SDK is ready
  const transferredRef = useRef(false);
  useEffect(() => {
    if (!sdk.isReady || !sdk.deviceId || transferredRef.current) return;
    transferredRef.current = true;
    // Transfer playback silently — if nothing is playing it just registers the device
    apiJson("/integrations/spotify/player/device", {
      method: "PUT",
      body: JSON.stringify({ deviceId: sdk.deviceId }),
    }).catch(() => {
      /* non-fatal — device will still appear in device list */
    });
  }, [sdk.isReady, sdk.deviceId]);

  // Reset the transfer flag when device disconnects so it re-transfers on reconnect
  useEffect(() => {
    if (!sdk.isReady) transferredRef.current = false;
  }, [sdk.isReady]);

  // ── REST API polling (fallback / for external devices) ────────────────────
  const apiPlayer = useQuery({
    queryKey: ["spotify-player"],
    queryFn: () => apiJson<ApiPlayerState>("/integrations/spotify/player"),
    // Only poll when SDK isn't actively playing
    refetchInterval: sdk.playerState && !sdk.playerState.paused ? false : 4_000,
    staleTime: 3_000,
  });

  // ── Merged player state ───────────────────────────────────────────────────
  // SDK state wins when it's available (no polling lag)
  const effectiveTrack: SpotifyTrack | null = useMemo(() => {
    if (sdk.playerState?.track_window?.current_track) {
      return sdkTrackToSpotify(sdk.playerState.track_window.current_track);
    }
    return apiPlayer.data?.item ?? null;
  }, [sdk.playerState, apiPlayer.data]);

  const isPlaying = sdk.playerState
    ? !sdk.playerState.paused
    : (apiPlayer.data?.is_playing ?? false);

  const progressMs = sdk.playerState?.position ?? apiPlayer.data?.progress_ms ?? 0;
  const durationMs = effectiveTrack?.duration_ms ?? 0;
  const volumePct = apiPlayer.data?.device?.volume_percent ?? 50;

  const deviceLabel = sdk.isReady
    ? "EchoSoul Web Player"
    : (apiPlayer.data?.device?.name ?? null);

  return (
    <div className="mx-auto max-w-5xl pb-28">
      {/* Header */}
      <header className="mb-5 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]">
            ← Back
          </Link>
          <h1 className="es-text-gradient mt-2 text-2xl font-semibold tracking-tight">Spotify</h1>
          <p className="text-xs text-[var(--es-text-muted)]">
            {status.displayName ?? status.spotifyUserId}
          </p>
        </div>
        {/* Active device badge */}
        {deviceLabel && (
          <div className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] ${
            sdk.isReady
              ? "border-[#1DB954]/30 bg-[#1DB954]/10 text-[#1DB954]"
              : "border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)]"
          }`}>
            {sdk.isReady ? (
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3">
                <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0z"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3">
                <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/>
              </svg>
            )}
            {sdk.isReady ? "Playing in browser" : deviceLabel}
          </div>
        )}
      </header>

      {/* Scope-missing banner — highest priority, blocks playback entirely */}
      {sdk.isScopeMissing && (
        <div className="mb-4">
          <ScopeMissingBanner />
        </div>
      )}

      {/* Premium / error banners */}
      {sdk.isPremiumRequired && sdk.error && !sdk.isScopeMissing && (
        <div className="mb-4">
          <PremiumBanner error={sdk.error} />
        </div>
      )}
      {sdk.error && !sdk.isPremiumRequired && !sdk.isScopeMissing && (
        <div className="mb-4 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {sdk.error}
        </div>
      )}
      {/* No active device warning — browser SDK still connecting, no fallback device */}
      {!sdk.isReady && !apiPlayer.data?.device && !apiPlayer.isLoading && !sdk.isPremiumRequired && !sdk.isScopeMissing && !sdk.error && (
        <div className="mb-4 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <span className="font-medium">No active device yet.</span> The browser player is still connecting.
          To play immediately, open Spotify on your phone or desktop — it will appear as an active device.
        </div>
      )}

      {/* Now Playing card */}
      <NowPlayingCard
        track={effectiveTrack}
        isPlaying={isPlaying}
        progressMs={progressMs}
        durationMs={durationMs}
        volumePct={volumePct}
        sdkReady={sdk.isReady}
        sdkPlayer={sdk.player}
        deviceId={sdk.deviceId}
        onAddToMemory={setAddingTrack}
        onApiRefresh={() => void qc.invalidateQueries({ queryKey: ["spotify-player"] })}
      />

      {/* Tabs */}
      <nav className="mt-5 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {(["search", "library", "recent"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTab(t); setSelectedAlbum(null); }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
              tab === t
                ? "bg-[#1DB954] text-black"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
            }`}
          >
            {t === "search" ? "Search" : t === "library" ? "My Library" : "Recently Played"}
          </button>
        ))}
      </nav>

      <div className="mt-4">
        {selectedAlbum ? (
          <AlbumView
            album={selectedAlbum}
            deviceId={sdk.deviceId}
            onBack={() => setSelectedAlbum(null)}
            onAddToMemory={setAddingTrack}
          />
        ) : tab === "search" ? (
          <SearchPanel
            deviceId={sdk.deviceId}
            onAlbum={setSelectedAlbum}
            onAddToMemory={setAddingTrack}
          />
        ) : tab === "library" ? (
          <LibraryPanel deviceId={sdk.deviceId} onAddToMemory={setAddingTrack} />
        ) : (
          <RecentPanel deviceId={sdk.deviceId} onAddToMemory={setAddingTrack} />
        )}
      </div>

      {addingTrack && (
        <AddToMemoryModal track={addingTrack} onClose={() => setAddingTrack(null)} />
      )}
    </div>
  );
}

// ── Now Playing card ───────────────────────────────────────────────────────────

function NowPlayingCard({
  track,
  isPlaying,
  progressMs,
  durationMs,
  volumePct,
  sdkReady,
  sdkPlayer,
  deviceId,
  onAddToMemory,
  onApiRefresh,
}: {
  track: SpotifyTrack | null;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
  volumePct: number;
  sdkReady: boolean;
  sdkPlayer: import("@/hooks/use-spotify-web-player").SpotifyPlayerInstance | null;
  deviceId: string | null;
  onAddToMemory: (t: SpotifyTrack) => void;
  onApiRefresh: () => void;
}) {
  const pct = durationMs > 0 ? (progressMs / durationMs) * 100 : 0;

  // ── SDK-direct controls (instant, no API round-trip) ─────────────────────
  const [sdkBusy, setSdkBusy] = useState(false);

  async function sdkCmd(fn: () => Promise<void>) {
    if (sdkBusy) return;
    setSdkBusy(true);
    try { await fn(); } finally { setSdkBusy(false); }
  }

  // ── API controls (fallback when SDK isn't the active device) ─────────────
  const play = useMutation({
    mutationFn: () =>
      apiJson("/integrations/spotify/player/play", {
        method: "PUT",
        body: JSON.stringify(deviceId ? { deviceId } : {}),
      }),
    onSuccess: () => setTimeout(onApiRefresh, 600),
  });
  const pause = useMutation({
    mutationFn: () => apiJson("/integrations/spotify/player/pause", { method: "PUT" }),
    onSuccess: () => setTimeout(onApiRefresh, 600),
  });
  const next = useMutation({
    mutationFn: () => apiJson("/integrations/spotify/player/next", { method: "POST" }),
    onSuccess: () => setTimeout(onApiRefresh, 800),
  });
  const prev = useMutation({
    mutationFn: () => apiJson("/integrations/spotify/player/previous", { method: "POST" }),
    onSuccess: () => setTimeout(onApiRefresh, 800),
  });
  const seekApi = useMutation({
    mutationFn: (ms: number) =>
      apiJson(`/integrations/spotify/player/seek?position_ms=${ms}`, { method: "PUT" }),
    onSuccess: () => setTimeout(onApiRefresh, 400),
  });
  const volumeApi = useMutation({
    mutationFn: (v: number) =>
      apiJson(`/integrations/spotify/player/volume?volume_percent=${v}`, { method: "PUT" }),
  });

  function handlePlayPause() {
    if (sdkPlayer) {
      void sdkCmd(() => sdkPlayer.togglePlay());
    } else {
      if (isPlaying) { pause.mutate(); } else { play.mutate(); }
    }
  }

  function handleNext() {
    if (sdkPlayer) void sdkCmd(() => sdkPlayer.nextTrack());
    else next.mutate();
  }

  function handlePrev() {
    if (sdkPlayer) void sdkCmd(() => sdkPlayer.previousTrack());
    else prev.mutate();
  }

  function handleSeek(clientX: number, rect: DOMRect) {
    if (!durationMs) return;
    const ms = Math.floor(((clientX - rect.left) / rect.width) * durationMs);
    if (sdkPlayer) void sdkCmd(() => sdkPlayer.seek(ms));
    else seekApi.mutate(ms);
  }

  function handleVolume(v: number) {
    if (sdkPlayer) void sdkPlayer.setVolume(v / 100);
    else volumeApi.mutate(v);
  }

  const busy = sdkBusy || play.isPending || pause.isPending || next.isPending || prev.isPending;
  const _anyControlError = play.error ?? pause.error ?? next.error ?? prev.error ?? seekApi.error;
  const controlError = _anyControlError instanceof Error ? _anyControlError.message : null;

  // ── Empty state ───────────────────────────────────────────────────────────
  if (!track) {
    return (
      <div className="es-card flex flex-col gap-3 rounded-2xl px-5 py-5 sm:flex-row sm:items-center">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1DB954]/10 text-[#1DB954]">
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
            <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/>
          </svg>
        </div>
        <div className="flex-1">
          {sdkReady ? (
            <>
              <p className="font-medium text-[var(--es-text)]">Browser player ready</p>
              <p className="text-xs text-[var(--es-text-muted)]">
                Search for a song and hit play — music will stream right here.
              </p>
            </>
          ) : (
            <>
              <p className="font-medium text-[var(--es-text)]">Nothing playing</p>
              <p className="text-xs text-[var(--es-text-muted)]">
                Search for a song below. Music will play in this browser tab once connected.
              </p>
            </>
          )}
        </div>
        {!sdkReady && (
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--es-text-muted)]">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
            Connecting…
          </div>
        )}
      </div>
    );
  }

  const art = imgAt(track.album.images, "lg");

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      style={{
        background:
          "linear-gradient(135deg, rgba(29,185,84,0.12) 0%, rgba(255,255,255,0.03) 100%)",
        border: "1px solid rgba(29,185,84,0.18)",
      }}
    >
      {/* Blurred album art bg */}
      {art && (
        <img
          src={art}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.06] blur-2xl"
        />
      )}

      <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5">
        {/* Album art */}
        {art && (
          <div className="shrink-0">
            <img
              src={art}
              alt={track.album.name}
              className="h-24 w-24 rounded-2xl object-cover shadow-xl sm:h-28 sm:w-28"
            />
          </div>
        )}

        {/* Info + controls */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-[var(--es-text)]">{track.name}</p>
              <p className="truncate text-sm text-[var(--es-text-soft)]">
                {track.artists.map((a) => a.name).join(", ")}
              </p>
              <p className="truncate text-xs text-[var(--es-text-muted)]">{track.album.name}</p>
            </div>
            <button
              type="button"
              onClick={() => onAddToMemory(track)}
              className="shrink-0 rounded-xl border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-[10px] font-semibold text-[var(--es-text-muted)] hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]"
            >
              + Memory
            </button>
          </div>

          {/* Progress bar */}
          <div className="flex items-center gap-2 text-[10px] text-[var(--es-text-muted)]">
            <span className="w-7 text-right tabular-nums">{msToTime(progressMs)}</span>
            <div
              className="h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/10"
              onClick={(e) => handleSeek(e.clientX, e.currentTarget.getBoundingClientRect())}
            >
              <div
                className="h-full rounded-full bg-[#1DB954] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-7 tabular-nums">{msToTime(durationMs)}</span>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <CtrlBtn onClick={handlePrev} label="Previous" disabled={busy}>
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/>
                </svg>
              </CtrlBtn>
              <CtrlBtn
                primary
                label={isPlaying ? "Pause" : "Play"}
                disabled={busy}
                onClick={handlePlayPause}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                )}
              </CtrlBtn>
              <CtrlBtn onClick={handleNext} label="Next" disabled={busy}>
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <path d="M6 18l8.5-6L6 6v12zm2.5-6 5.5 3.9V8.1L8.5 12zM16 6h2v12h-2z"/>
                </svg>
              </CtrlBtn>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-[var(--es-text-muted)]">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
              </svg>
              <input
                type="range"
                min={0}
                max={100}
                defaultValue={volumePct}
                onChange={(e) => handleVolume(Number(e.target.value))}
                className="w-20 accent-[#1DB954]"
              />
            </div>
          </div>
          {controlError && (
            <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {controlError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function CtrlBtn({
  onClick, label, primary, disabled, children,
}: {
  onClick: () => void;
  label: string;
  primary?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className={`rounded-full p-2 transition disabled:opacity-40 ${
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

function SearchPanel({
  deviceId,
  onAlbum,
  onAddToMemory,
}: {
  deviceId: string | null;
  onAlbum: (a: SpotifyAlbum) => void;
  onAddToMemory: (t: SpotifyTrack) => void;
}) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function handleChange(v: string) {
    setQ(v);
    clearTimeout(timer.current);
    if (v.trim().length >= 2) {
      timer.current = setTimeout(() => setDebouncedQ(v.trim()), 400);
    } else {
      setDebouncedQ("");
    }
  }

  const results = useQuery({
    queryKey: ["spotify-search", debouncedQ],
    queryFn: () =>
      apiJson<SearchResults>(
        `/integrations/spotify/search?q=${encodeURIComponent(debouncedQ)}&type=track,album,artist&limit=10`,
      ),
    enabled: debouncedQ.length >= 2,
    staleTime: 30_000,
  });

  return (
    <div className="space-y-4">
      <input
        type="search"
        placeholder="Search songs, albums, artists…"
        value={q}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[#1DB954]/50"
        autoFocus
      />

      {results.isLoading && <div className="es-card h-20 animate-pulse rounded-2xl" />}

      {results.data && (
        <div className="space-y-5">
          {(results.data.tracks?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
                Tracks
              </p>
              <ul className="space-y-0.5">
                {results.data.tracks!.items.map((t) => (
                  <TrackRow key={t.id} track={t} deviceId={deviceId} onAddToMemory={onAddToMemory} />
                ))}
              </ul>
            </section>
          )}
          {(results.data.albums?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
                Albums
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {results.data.albums!.items.map((a) => (
                  <AlbumCard key={a.id} album={a} onClick={() => onAlbum(a)} />
                ))}
              </div>
            </section>
          )}
          {(results.data.artists?.items.length ?? 0) > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
                Artists
              </p>
              <div className="flex flex-wrap gap-2">
                {results.data.artists!.items.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2 rounded-2xl border border-[var(--es-border)] bg-white/5 px-3 py-2 text-sm text-[var(--es-text-soft)]"
                  >
                    {a.images?.[0]?.url ? (
                      <img src={a.images[0].url} alt={a.name} className="h-8 w-8 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-[var(--es-text-muted)]">
                        {a.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-[var(--es-text)]">{a.name}</p>
                      {a.genres?.[0] && (
                        <p className="text-[10px] text-[var(--es-text-muted)]">{a.genres[0]}</p>
                      )}
                    </div>
                  </div>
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

function LibraryPanel({
  deviceId,
  onAddToMemory,
}: {
  deviceId: string | null;
  onAddToMemory: (t: SpotifyTrack) => void;
}) {
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const saved = useQuery({
    queryKey: ["spotify-saved", offset],
    queryFn: () =>
      apiJson<SavedTracksPage>(
        `/integrations/spotify/tracks/saved?limit=${limit}&offset=${offset}`,
      ),
    staleTime: 30_000,
  });

  const totalPages = saved.data ? Math.ceil(saved.data.total / limit) : 1;
  const page = Math.floor(offset / limit) + 1;

  return (
    <div className="space-y-3">
      {saved.isError && <ScopeError />}
      <p className="text-xs text-[var(--es-text-muted)]">
        {saved.data ? `${saved.data.total} saved tracks` : null}
      </p>
      {saved.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      <ul className="space-y-0.5">
        {(saved.data?.items ?? []).map(({ track, added_at }) => (
          <TrackRow
            key={track.id}
            track={track}
            deviceId={deviceId}
            sub={`Saved ${new Date(added_at).toLocaleDateString()}`}
            onAddToMemory={onAddToMemory}
          />
        ))}
      </ul>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((o) => Math.max(0, o - limit))}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-xs text-[var(--es-text-muted)]">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={!saved.data?.next}
            onClick={() => setOffset((o) => o + limit)}
            className="rounded-lg border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-xs text-[var(--es-text-soft)] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

// ── Recently Played Panel ──────────────────────────────────────────────────────

function RecentPanel({
  deviceId,
  onAddToMemory,
}: {
  deviceId: string | null;
  onAddToMemory: (t: SpotifyTrack) => void;
}) {
  const recent = useQuery({
    queryKey: ["spotify-recent"],
    queryFn: () => apiJson<RecentlyPlayed>("/integrations/spotify/recently-played?limit=30"),
    staleTime: 30_000,
  });

  return (
    <div className="space-y-0.5">
      {recent.isError && <ScopeError />}
      {recent.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      {(recent.data?.items ?? []).map(({ track, played_at }, i) => (
        <TrackRow
          key={`${track.id}-${i}`}
          track={track}
          deviceId={deviceId}
          sub={new Date(played_at).toLocaleString()}
          onAddToMemory={onAddToMemory}
        />
      ))}
    </div>
  );
}

// ── Album View ─────────────────────────────────────────────────────────────────

function AlbumView({
  album,
  deviceId,
  onBack,
  onAddToMemory,
}: {
  album: SpotifyAlbum;
  deviceId: string | null;
  onBack: () => void;
  onAddToMemory: (t: SpotifyTrack) => void;
}) {
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ["spotify-album", album.id],
    queryFn: () => apiJson<SpotifyAlbum>(`/integrations/spotify/albums/${album.id}`),
    staleTime: 60_000,
  });

  const play = useMutation({
    mutationFn: (contextUri: string) =>
      apiJson("/integrations/spotify/player/play", {
        method: "PUT",
        body: JSON.stringify({ contextUri, ...(deviceId ? { deviceId } : {}) }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["spotify-player"] }),
  });

  const a = detail.data ?? album;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]"
      >
        ← Back
      </button>
      <div className="flex gap-4">
        <img
          src={imgAt(a.images, "lg")}
          alt={a.name}
          className="h-32 w-32 shrink-0 rounded-2xl object-cover sm:h-40 sm:w-40"
        />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
            Album
          </p>
          <h2 className="mt-1 text-xl font-semibold text-[var(--es-text)]">{a.name}</h2>
          <p className="text-sm text-[var(--es-text-soft)]">
            {a.artists.map((x) => x.name).join(", ")}
          </p>
          <p className="text-xs text-[var(--es-text-muted)]">
            {a.release_date?.slice(0, 4)} · {a.total_tracks} tracks
          </p>
          <div className="mt-3">
            <button
              type="button"
              disabled={play.isPending}
              onClick={() => play.mutate(a.uri)}
              className="rounded-full bg-[#1DB954] px-5 py-1.5 text-xs font-semibold text-black transition hover:bg-[#1ed760] disabled:opacity-50"
            >
              {play.isPending ? "Starting…" : "▶ Play Album"}
            </button>
          </div>
        </div>
      </div>
      {detail.isLoading && <div className="es-card h-32 animate-pulse rounded-2xl" />}
      <ul className="space-y-0.5">
        {(a.tracks?.items ?? []).map((t, i) => (
          <TrackRow
            key={t.id}
            track={{ ...t, album: a }}
            deviceId={deviceId}
            index={i + 1}
            onAddToMemory={onAddToMemory}
          />
        ))}
      </ul>
    </div>
  );
}

// ── Track Row ──────────────────────────────────────────────────────────────────

function TrackRow({
  track,
  deviceId,
  index,
  sub,
  onAddToMemory,
}: {
  track: SpotifyTrack;
  deviceId: string | null;
  index?: number;
  sub?: string;
  onAddToMemory: (t: SpotifyTrack) => void;
}) {
  const qc = useQueryClient();

  const play = useMutation({
    mutationFn: () =>
      apiJson("/integrations/spotify/player/play", {
        method: "PUT",
        body: JSON.stringify({ uris: [track.uri], ...(deviceId ? { deviceId } : {}) }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["spotify-player"] }),
  });

  const saved = useQuery({
    queryKey: ["spotify-saved-check", track.id],
    queryFn: () =>
      apiJson<boolean[]>(
        `/integrations/spotify/tracks/saved/check?ids=${track.id}`,
      ).then((r) => r[0]),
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
          <span className="w-6 shrink-0 text-center text-xs text-[var(--es-text-muted)] group-hover:hidden">
            {index}
          </span>
          <button
            type="button"
            disabled={play.isPending}
            onClick={() => play.mutate()}
            className="hidden w-6 shrink-0 text-center text-[#1DB954] group-hover:block"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="mx-auto h-3.5 w-3.5">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </button>
        </>
      ) : (
        <>
          {track.album?.images?.[0]?.url && (
            <img
              src={imgAt(track.album.images, "sm") || track.album.images[0].url}
              alt=""
              className="h-10 w-10 shrink-0 rounded-lg object-cover group-hover:hidden"
            />
          )}
          <button
            type="button"
            disabled={play.isPending}
            onClick={() => play.mutate()}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1DB954]/10 text-[#1DB954] group-hover:flex"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
              <path d="M8 5v14l11-7z"/>
            </svg>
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

      <span className="shrink-0 text-xs text-[var(--es-text-muted)]">
        {msToTime(track.duration_ms)}
      </span>

      <button
        type="button"
        disabled={toggleSave.isPending}
        onClick={() => toggleSave.mutate()}
        title={saved.data ? "Remove from library" : "Save to library"}
        className={`shrink-0 transition ${
          saved.data
            ? "text-[#1DB954]"
            : "text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill={saved.data ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={2}
          className="h-4 w-4"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
      </button>

      <button
        type="button"
        onClick={() => onAddToMemory(track)}
        className="shrink-0 rounded-lg border border-[var(--es-border)] bg-white/5 px-2 py-1 text-[10px] font-semibold text-[var(--es-text-muted)] opacity-0 group-hover:opacity-100 hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]"
      >
        + Memory
      </button>
      {play.isError && (
        <span className="ml-1 max-w-[180px] truncate text-[10px] text-amber-300" title={play.error instanceof Error ? play.error.message : "Play failed"}>
          {play.error instanceof Error ? play.error.message : "Play failed"}
        </span>
      )}
    </li>
  );
}

// ── Album Card ─────────────────────────────────────────────────────────────────

function AlbumCard({ album, onClick }: { album: SpotifyAlbum; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-3 text-left transition hover:border-[#1DB954]/30 hover:bg-white/5"
    >
      <img
        src={imgAt(album.images, "md")}
        alt={album.name}
        className="mb-2 w-full rounded-xl object-cover"
        style={{ aspectRatio: "1/1" }}
      />
      <p className="truncate text-xs font-semibold text-[var(--es-text)]">{album.name}</p>
      <p className="truncate text-[10px] text-[var(--es-text-muted)]">
        {album.artists.map((a) => a.name).join(", ")} · {album.release_date?.slice(0, 4)}
      </p>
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
    mutationFn: () => {
      const body: Record<string, unknown> = {
        trackId: track.id,
        trackName: track.name,
        artistName: track.artists.map((a) => a.name).join(", "),
      };
      if (track.album?.name) body.albumName = track.album.name;
      const art = track.album?.images?.[0]?.url;
      if (art) body.albumArtUrl = art;
      if (personaId) body.personaId = personaId;
      const n = note.trim();
      if (n) body.userNote = n;
      return apiJson("/integrations/spotify/memory", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => setDone(true),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="es-card-strong w-full max-w-md rounded-3xl p-6">
        {done ? (
          <div className="py-6 text-center">
            <p className="text-xl font-semibold text-[var(--es-text)]">Saved to memories ✓</p>
            <p className="mt-1 text-sm text-[var(--es-text-muted)]">
              {track.name} is now part of{" "}
              {personaId
                ? (personas.data?.find((p) => p.id === personaId)?.name ?? "this persona") + "'s"
                : "your"}{" "}
              memories.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 rounded-full bg-[#1DB954] px-6 py-2 text-sm font-semibold text-black"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <img
                src={imgAt(track.album.images, "sm")}
                alt=""
                className="h-14 w-14 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--es-text)]">{track.name}</p>
                <p className="truncate text-sm text-[var(--es-text-muted)]">
                  {track.artists.map((a) => a.name).join(", ")}
                </p>
              </div>
            </div>
            <p className="mt-5 text-sm text-[var(--es-text-soft)]">
              This song will be saved as a memory — the AI will reference it when chatting.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--es-text-soft)]">
                  Link to persona (optional)
                </label>
                <select
                  value={personaId}
                  onChange={(e) => setPersonaId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text-soft)]"
                >
                  <option value="">General memory</option>
                  {(personas.data ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--es-text-soft)]">
                  Note (optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. She loved this song, played it every evening…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] placeholder:text-[var(--es-text-muted)] outline-none focus:border-[var(--es-border-accent)]"
                />
              </div>
            </div>
            {save.isError && (
              <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {save.error instanceof Error ? save.error.message : "Something went wrong."}
              </p>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full border border-[var(--es-border)] bg-white/5 py-2 text-sm font-semibold text-[var(--es-text-soft)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate()}
                className="flex-1 rounded-full bg-[#1DB954] py-2 text-sm font-semibold text-black disabled:opacity-50"
              >
                {save.isPending ? "Saving…" : "Save Memory"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Unused type suppression (SDK WebPlayerState used in hook only) ─────────────
void (null as unknown as WebPlayerState);
