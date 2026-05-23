"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiJson } from "@/lib/api";
import type { Persona } from "@/types/api";

// ── Types ──────────────────────────────────────────────────────────────────

interface VideoGenerationResult {
  id: string;
  status: "DONE" | "FAILED";
  resultUrl?: string;
  groundedPrompt: string;
  createdAt: string;
}

interface VideoHistoryItem {
  id: string;
  personaId?: string;
  prompt: string;
  groundedPrompt?: string;
  resultUrl?: string;
  numFrames: number;
  fps: number;
  createdAt: string;
}

// ── Icons ──────────────────────────────────────────────────────────────────

function IconVideo({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
  );
}

function IconSpinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} width="18" height="18" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function VideoStudioPage() {
  const qc = useQueryClient();

  const [personaId, setPersonaId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [numFrames, setNumFrames] = useState(24);
  const [fps, setFps] = useState(8);
  const [result, setResult] = useState<VideoGenerationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: personas = [] } = useQuery<Persona[]>({
    queryKey: ["personas"],
    queryFn: () => apiJson<Persona[]>("/personas"),
  });

  const { data: history = [] } = useQuery<VideoHistoryItem[]>({
    queryKey: ["video-history", personaId],
    queryFn: () =>
      apiJson<VideoHistoryItem[]>(`/video/history${personaId ? `?personaId=${personaId}` : ""}`),
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      apiJson<VideoGenerationResult>("/video/generate", {
        method: "POST",
        body: JSON.stringify({ prompt, personaId: personaId || undefined, numFrames, fps }),
      }),
    onSuccess: (data) => {
      setResult(data);
      setErrorMsg(null);
      qc.invalidateQueries({ queryKey: ["video-history"] });
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const isGenerating = generateMutation.isPending;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
            <IconVideo className="text-purple-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Video Studio</h1>
            <p className="text-sm text-muted-foreground">Generate videos from persona memories · CogVideoX</p>
          </div>
        </div>

        {/* Generation Form */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-5">

          {/* Persona picker */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Persona (optional)</label>
            <select
              value={personaId}
              onChange={(e) => setPersonaId(e.target.value)}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40"
            >
              <option value="">No persona — text only</option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Prompt */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Scene description</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="walking through a neon-lit city at night, gentle camera pan, cinematic..."
              rows={3}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/40"
            />
          </div>

          {/* Params row */}
          <div className="flex gap-4 flex-wrap">
            <div className="space-y-1.5 flex-1 min-w-[120px]">
              <label className="text-sm font-medium">Frames</label>
              <select
                value={numFrames}
                onChange={(e) => setNumFrames(Number(e.target.value))}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40"
              >
                <option value={8}>8 — fastest</option>
                <option value={16}>16</option>
                <option value={24}>24 — default</option>
                <option value={32}>32</option>
                <option value={48}>48 — slowest</option>
              </select>
            </div>
            <div className="space-y-1.5 flex-1 min-w-[120px]">
              <label className="text-sm font-medium">FPS</label>
              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40"
              >
                <option value={4}>4 fps</option>
                <option value={8}>8 fps</option>
                <option value={16}>16 fps</option>
              </select>
            </div>
          </div>

          {/* Error */}
          {errorMsg && (
            <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {errorMsg}
            </div>
          )}

          {/* Generate button */}
          <button
            onClick={() => generateMutation.mutate()}
            disabled={isGenerating || !prompt.trim()}
            className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl py-2.5 transition-colors"
          >
            {isGenerating ? (
              <><IconSpinner /> Generating video… this takes 1–3 min</>
            ) : (
              <><IconVideo /> Generate Video</>
            )}
          </button>
        </div>

        {/* Result */}
        {result?.resultUrl && (
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <span className="text-sm font-medium">Generated Video</span>
              <a
                href={result.resultUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-purple-400 hover:text-purple-300"
              >
                Open ↗
              </a>
            </div>
            <video
              src={result.resultUrl}
              controls
              autoPlay
              loop
              muted
              className="w-full max-h-[480px] object-contain bg-black"
            />
            {result.groundedPrompt && (
              <div className="p-4 border-t border-border">
                <p className="text-xs text-muted-foreground font-medium mb-1">Grounded prompt</p>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{result.groundedPrompt}</p>
              </div>
            )}
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">History</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {history.map((item) => (
                <div key={item.id} className="bg-card border border-border rounded-xl overflow-hidden">
                  {item.resultUrl ? (
                    <video
                      src={item.resultUrl}
                      controls
                      loop
                      muted
                      className="w-full aspect-video object-contain bg-black"
                    />
                  ) : (
                    <div className="w-full aspect-video bg-muted flex items-center justify-center">
                      <span className="text-xs text-muted-foreground">No video</span>
                    </div>
                  )}
                  <div className="p-3 space-y-1">
                    <p className="text-xs font-medium line-clamp-2">{item.prompt}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.numFrames} frames · {item.fps} fps · {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
