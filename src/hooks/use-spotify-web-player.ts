"use client";
/**
 * useSpotifyWebPlayer
 *
 * Loads the Spotify Web Playback SDK, registers this browser tab as a
 * Spotify device ("EchoSoul Web Player"), and exposes the SDK player
 * instance + real-time state.
 *
 * Requirements:
 *  - Spotify Premium account
 *  - OAuth scopes include `streaming` (added to DEFAULT_SCOPES in backend)
 *  - Backend GET /integrations/spotify/token returns a fresh access token
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { apiJson } from "@/lib/api";

// ── Spotify SDK global type declarations ──────────────────────────────────────

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady: () => void;
    Spotify: {
      Player: new (options: SpotifyPlayerInit) => SpotifyPlayerInstance;
    };
  }
}

interface SpotifyPlayerInit {
  name: string;
  getOAuthToken: (cb: (token: string) => void) => void;
  volume?: number;
}

export interface SpotifyPlayerInstance {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(
    event: string,
    cb: (data: unknown) => void,
  ): boolean;
  removeListener(
    event: string,
    cb?: (data: unknown) => void,
  ): boolean;
  getCurrentState(): Promise<WebPlayerState | null>;
  setVolume(volume: number): Promise<void>; // 0–1 range
  pause(): Promise<void>;
  resume(): Promise<void>;
  togglePlay(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  previousTrack(): Promise<void>;
  nextTrack(): Promise<void>;
}

export interface WebPlayerTrack {
  id: string | null;
  name: string;
  uri: string;
  duration_ms: number;
  artists: Array<{ name: string; uri: string }>;
  album: {
    name: string;
    uri: string;
    images: Array<{ url: string }>;
  };
}

export interface WebPlayerState {
  paused: boolean;
  position: number;       // ms
  duration: number;       // ms
  track_window: {
    current_track: WebPlayerTrack;
    next_tracks: WebPlayerTrack[];
    previous_tracks: WebPlayerTrack[];
  };
  shuffle: boolean;
  repeat_mode: 0 | 1 | 2; // 0=off 1=context 2=track
  disallows: {
    pausing?: boolean;
    resuming?: boolean;
    seeking?: boolean;
    skipping_prev?: boolean;
    skipping_next?: boolean;
  };
}

export interface UseSpotifyWebPlayerResult {
  /** Spotify device_id for this browser tab, null until the SDK is ready. */
  deviceId: string | null;
  /** Real-time player state from SDK events (null when nothing is loaded). */
  playerState: WebPlayerState | null;
  /** True once the SDK registered and received a device_id. */
  isReady: boolean;
  /** True if the account doesn't have Spotify Premium. */
  isPremiumRequired: boolean;
  /** Human-readable error message, if any. */
  error: string | null;
  /** The raw SDK player instance — use for direct controls. */
  player: SpotifyPlayerInstance | null;
}

const SDK_SCRIPT_URL = "https://sdk.scdn.co/spotify-player.js";

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useSpotifyWebPlayer(enabled: boolean): UseSpotifyWebPlayerResult {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [playerState, setPlayerState] = useState<WebPlayerState | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPremiumRequired, setIsPremiumRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const playerRef = useRef<SpotifyPlayerInstance | null>(null);
  // Bump this to expose updated ref value to consumers without full re-render
  const [playerTick, setPlayerTick] = useState(0);

  /** Fetch a fresh access token from our backend. */
  const getToken = useCallback(async (): Promise<string> => {
    const res = await apiJson<{ accessToken: string }>(
      "/integrations/spotify/token",
    );
    return res.accessToken;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let destroyed = false;

    async function init() {
      // 1. Ensure the SDK script is loaded
      if (!window.Spotify) {
        await new Promise<void>((resolve) => {
          // Preserve any existing callback
          const existing = window.onSpotifyWebPlaybackSDKReady;
          window.onSpotifyWebPlaybackSDKReady = () => {
            if (typeof existing === "function") existing();
            resolve();
          };
          if (!document.querySelector(`script[src="${SDK_SCRIPT_URL}"]`)) {
            const script = document.createElement("script");
            script.src = SDK_SCRIPT_URL;
            script.async = true;
            document.body.appendChild(script);
          }
        });
      }

      if (destroyed) return;

      // 2. Create the player
      const token = await getToken();
      if (destroyed) return;

      const player = new window.Spotify.Player({
        name: "EchoSoul Web Player",
        getOAuthToken: (cb) => {
          getToken().then(cb).catch(() => cb(""));
        },
        volume: 0.5,
      });

      playerRef.current = player;
      setPlayerTick((t) => t + 1);

      // 3. Wire up event listeners
      player.addListener("ready", (data) => {
        const d = data as { device_id: string };
        if (!destroyed) {
          setDeviceId(d.device_id);
          setIsReady(true);
          setError(null);
        }
      });

      player.addListener("not_ready", () => {
        if (!destroyed) {
          setIsReady(false);
          setDeviceId(null);
        }
      });

      player.addListener("player_state_changed", (state) => {
        if (!destroyed) {
          setPlayerState((state as WebPlayerState | null) ?? null);
        }
      });

      player.addListener("authentication_error", ((data: unknown) => {
        const msg = (data as { message?: string })?.message ?? "Authentication failed.";
        if (!destroyed) setError(`Spotify auth error: ${msg}`);
      }) as (data: unknown) => void);

      player.addListener("account_error", ((data: unknown) => {
        const msg = (data as { message?: string })?.message ?? "Spotify Premium required.";
        if (!destroyed) {
          setIsPremiumRequired(true);
          setError(msg);
        }
      }) as (data: unknown) => void);

      player.addListener("playback_error", ((data: unknown) => {
        const msg = (data as { message?: string })?.message ?? "Playback error.";
        if (!destroyed) setError(`Playback: ${msg}`);
      }) as (data: unknown) => void);

      // 4. Connect
      await player.connect();
      // Suppress unused-var warning on `token` — it was fetched to warm the cache
      void token;
    }

    init().catch((e: unknown) => {
      if (!destroyed) {
        setError(
          e instanceof Error ? e.message : "Failed to start Spotify player.",
        );
      }
    });

    return () => {
      destroyed = true;
      if (playerRef.current) {
        playerRef.current.disconnect();
        playerRef.current = null;
      }
      setDeviceId(null);
      setIsReady(false);
      setPlayerState(null);
    };
  }, [enabled, getToken]);

  // Suppress unused variable for playerTick — it just exists to retrigger renders
  void playerTick;

  return {
    deviceId,
    playerState,
    isReady,
    isPremiumRequired,
    error,
    player: playerRef.current,
  };
}
