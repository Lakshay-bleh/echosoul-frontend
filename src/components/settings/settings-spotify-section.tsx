/**
 * Settings: Spotify OAuth connect / status / disconnect (Nest `/v1/integrations/spotify/*`).
 */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import type { SpotifyIntegrationStatus } from "@/types/api";

function stripSpotifyQueryFromUrl() {
  if (typeof window === "undefined") return;
  const q = new URLSearchParams(window.location.search);
  if (!q.has("spotify")) return;
  q.delete("spotify");
  q.delete("message");
  const tail = q.toString();
  const path = `${window.location.pathname}${tail ? `?${tail}` : ""}${window.location.hash}`;
  window.history.replaceState({}, "", path);
}

export function SettingsSpotifySection() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();
  const [oauthBanner, setOauthBanner] = useState<
    "none" | "connected" | "error"
  >("none");
  const [oauthErrorDetail, setOauthErrorDetail] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    const s = q.get("spotify");
    if (s === "connected") {
      setOauthBanner("connected");
      stripSpotifyQueryFromUrl();
    } else if (s === "error") {
      setOauthBanner("error");
      setOauthErrorDetail(q.get("message")?.trim() || "Spotify connection failed.");
      stripSpotifyQueryFromUrl();
    }
  }, []);

  const statusQuery = useQuery({
    queryKey: ["spotify-status", uid],
    queryFn: () =>
      apiJson<SpotifyIntegrationStatus>("/integrations/spotify/status", {
        method: "GET",
      }),
    enabled: !!uid,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (oauthBanner === "connected") {
      void qc.invalidateQueries({ queryKey: ["spotify-status", uid] });
    }
  }, [oauthBanner, qc, uid]);

  const disconnectMut = useMutation({
    mutationFn: () =>
      apiJson<{ ok: true }>("/integrations/spotify/connection", {
        method: "DELETE",
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["spotify-status", uid] }),
  });

  const connect = async () => {
    const { url } = await apiJson<{ url: string }>(
      "/integrations/spotify/authorize-url",
      { method: "GET" },
    );
    window.location.assign(url);
  };

  const notConfigured =
    statusQuery.data && !statusQuery.data.configured;

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
      <h2 className="text-sm font-medium uppercase tracking-wider text-rose-200/80">
        Spotify
      </h2>
      <p className="mt-2 text-xs text-slate-500">
        Link your Spotify account to show what you&apos;re playing and unlock
        future music-aware features. You can disconnect anytime.
      </p>

      {oauthBanner === "connected" ? (
        <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-sm text-emerald-100/95">
          <p className="font-medium text-emerald-50">Spotify connected.</p>
          <button
            type="button"
            className="mt-2 text-xs text-emerald-200/90 underline-offset-2 hover:underline"
            onClick={() => setOauthBanner("none")}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {oauthBanner === "error" ? (
        <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-sm text-amber-100/95">
          <p className="font-medium text-amber-50">Spotify could not connect.</p>
          {oauthErrorDetail ? (
            <p className="mt-1 text-xs leading-relaxed text-amber-100/85">
              {oauthErrorDetail}
            </p>
          ) : null}
          <button
            type="button"
            className="mt-2 text-xs text-amber-200/90 underline-offset-2 hover:underline"
            onClick={() => {
              setOauthBanner("none");
              setOauthErrorDetail(null);
            }}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {statusQuery.isLoading ? (
        <div className="mt-4 h-16 animate-pulse rounded-xl bg-white/5" />
      ) : null}

      {statusQuery.isError ? (
        <div className="mt-4 rounded-xl border border-rose-500/20 bg-rose-950/20 px-3 py-2 text-xs text-rose-100/90">
          <p>
            {statusQuery.error instanceof Error
              ? statusQuery.error.message
              : "Could not load Spotify status."}
          </p>
        </div>
      ) : null}

      {statusQuery.data ? (
        <div className="mt-4 space-y-3 text-sm text-slate-300">
          {notConfigured ? (
            <p className="text-xs text-slate-500">
              This deployment has not configured Spotify OAuth.
            </p>
          ) : statusQuery.data.connected ? (
            <>
              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="text-slate-500">Account</dt>
                  <dd className="text-slate-200">
                    {statusQuery.data.displayName ||
                      statusQuery.data.email ||
                      statusQuery.data.spotifyUserId ||
                      "Connected"}
                  </dd>
                </div>
                {statusQuery.data.nowPlaying ? (
                  <div>
                    <dt className="text-slate-500">Now playing</dt>
                    <dd className="text-slate-200">
                      {statusQuery.data.nowPlaying.track}
                      <span className="text-slate-500">
                        {" "}
                        — {statusQuery.data.nowPlaying.artist}
                      </span>
                    </dd>
                  </div>
                ) : (
                  <p className="text-slate-500">
                    Nothing playing right now (or Spotify is closed).
                  </p>
                )}
              </dl>
              <button
                type="button"
                disabled={disconnectMut.isPending}
                onClick={() => void disconnectMut.mutateAsync()}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-200 transition hover:border-rose-400/35 hover:bg-rose-500/10 disabled:opacity-40"
              >
                {disconnectMut.isPending ? "Disconnecting…" : "Disconnect Spotify"}
              </button>
              {disconnectMut.isError ? (
                <p className="text-xs text-amber-200/95">
                  {disconnectMut.error instanceof Error
                    ? disconnectMut.error.message
                    : "Disconnect failed."}
                </p>
              ) : null}
            </>
          ) : (
            <button
              type="button"
              onClick={() => void connect().catch((e) => {
                const msg =
                  e instanceof Error ? e.message : "Could not start Spotify login.";
                setOauthBanner("error");
                setOauthErrorDetail(msg);
              })}
              className="rounded-xl bg-[#1DB954]/95 px-4 py-2 text-sm font-medium text-black transition hover:bg-[#1ed760]"
            >
              Connect Spotify
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}
