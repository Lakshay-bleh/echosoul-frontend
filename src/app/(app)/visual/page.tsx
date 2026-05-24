/**
 * Visual Studio — AI image & video generation from persona memories.
 * Tabs: Image (FLUX) | Video (CogVideoX)
 */
"use client";

import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import { apiJson, apiFetch } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { useAuth } from "@/contexts/auth-context";
import { useRbac } from "@/contexts/rbac-context";
import { UpgradeButton } from "@/components/pricing/upgrade-button";
import type {
  Persona,
  VisualGenerationResult,
  VisualHistoryItem,
  VisualReferencesPreview,
} from "@/types/api";

// ── Extra types for video ───────────────────────────────────────────────────

/** Returned by POST /video/generate (grounding only, fast) */
interface VideoGroundResponse {
  id: string;
  status: "PENDING";
  groundedPrompt: string;
  references: Array<{ url: string; source: string; description?: string }>;
  createdAt: string;
}


interface VideoHistoryItem {
  id: string;
  prompt: string;
  groundedPrompt?: string;
  resultUrl?: string;
  numFrames: number;
  fps: number;
  status: string;
  createdAt: string;
}

/** Shape returned by GET /video/status/:id */
interface VideoStatusResponse {
  id: string;
  status: string;
  resultUrl?: string;
  /** Base-64 encoded mp4 — stored in DB when no CDN is configured */
  resultB64?: string;
  groundedPrompt?: string;
  errorMessage?: string;
  createdAt: string;
}

// ── Constants ───────────────────────────────────────────────────────────────

const STYLES = [
  { key: "", label: "Auto" },
  { key: "cinematic", label: "Cinematic" },
  { key: "anime", label: "Anime" },
  { key: "realistic", label: "Realistic" },
  { key: "ghibli", label: "Ghibli" },
  { key: "watercolor", label: "Watercolor" },
  { key: "cyberpunk", label: "Cyberpunk" },
  { key: "polaroid", label: "Polaroid" },
  { key: "sketch", label: "Sketch" },
  { key: "oil-painting", label: "Oil painting" },
  { key: "3d-render", label: "3D render" },
];

// ── Icons ───────────────────────────────────────────────────────────────────

function IconImage({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  );
}

function IconVideo({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
  );
}

function IconSparkle({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
    </svg>
  );
}

function IconPaperClip({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function IconTrash({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    </svg>
  );
}

function IconDownload({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
    </svg>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function ResultImage({ result }: { result: VisualGenerationResult | null }) {
  if (!result) return null;
  const src = result.resultUrl
    ? result.resultUrl
    : result.resultB64
      ? `data:image/png;base64,${result.resultB64}`
      : null;

  if (!src)
    return (
      <div className="flex flex-col gap-2 rounded-2xl bg-white/5 p-4 text-sm">
        <p className="font-semibold text-amber-400">Image generation failed</p>
        {result.imageError && (
          <p className="font-mono text-xs text-[var(--es-text-faint)] break-all">{result.imageError}</p>
        )}
        <p className="text-xs text-[var(--es-text-faint)]">
          The grounded prompt above was still created — you can copy it into another image generator.
        </p>
      </div>
    );

  return (
    <div className="group relative aspect-square w-full overflow-hidden rounded-2xl">
      <Image src={src} alt="Generated visual" fill className="object-cover" sizes="(max-width:640px) 100vw, 50vw" />
      <div className="absolute inset-0 flex items-end justify-end p-3 opacity-0 transition group-hover:opacity-100">
        <a href={src} download="echosoul-visual.png"
          className="flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/90">
          <IconDownload /> Download
        </a>
      </div>
    </div>
  );
}

function ImageHistoryCard({ item }: { item: VisualHistoryItem }) {
  const src = item.resultUrl ? item.resultUrl : item.resultB64 ? `data:image/png;base64,${item.resultB64}` : null;
  if (!src) return null;
  return (
    <div className="group relative overflow-hidden rounded-2xl">
      <Image src={src} alt={item.prompt} width={300} height={300} className="aspect-square w-full object-cover" />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3 opacity-0 transition group-hover:opacity-100">
        <p className="line-clamp-2 text-[11px] font-medium text-white">{item.prompt}</p>
        {item.style && (
          <span className="mt-1 w-fit rounded-full bg-[var(--es-accent)]/80 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white">
            {item.style}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Shared PersonaSelector ──────────────────────────────────────────────────

function PersonaSelector({
  personas, value, onChange,
}: { personas: Persona[]; value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60">
      <option value="">— no persona —</option>
      {personas.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}

// ── Image Tab ───────────────────────────────────────────────────────────────

function ImageTab({ personas, uid }: { personas: Persona[]; uid: string | null }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [selectedPersonaId, setSelectedPersonaId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("");
  const [manualRefs, setManualRefs] = useState<string[]>([]);
  const [attachBusy, setAttachBusy] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [result, setResult] = useState<VisualGenerationResult | null>(null);

  const refsQuery = useQuery({
    queryKey: ["visual-refs", uid, selectedPersonaId],
    queryFn: () => apiJson<VisualReferencesPreview>(`/visual/references${selectedPersonaId ? `?personaId=${selectedPersonaId}` : ""}`),
    enabled: !!uid,
    staleTime: 30_000,
  });

  const historyQuery = useQuery({
    queryKey: ["visual-history", uid, selectedPersonaId],
    queryFn: () => apiJson<VisualHistoryItem[]>(`/visual/history${selectedPersonaId ? `?personaId=${selectedPersonaId}` : ""}`),
    enabled: !!uid,
    staleTime: 15_000,
  });

  const generateMut = useMutation({
    mutationFn: async () => {
      const res = await apiFetch("/visual/generate", {
        method: "POST",
        body: JSON.stringify({ prompt, personaId: selectedPersonaId || undefined, style: style || undefined, referenceUrls: manualRefs.length > 0 ? manualRefs : undefined }),
      }, { timeoutMs: 300_000 });
      const text = await res.text();
      if (!res.ok) throw new Error(text.slice(0, 400));
      return JSON.parse(text) as VisualGenerationResult;
    },
    onSuccess: (data) => {
      setResult(data);
      void qc.invalidateQueries({ queryKey: ["visual-history", uid] });
    },
  });

  async function onAttachRef(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setAttachBusy(true);
    setAttachError(null);
    try {
      const media = await uploadFile(f, "image");
      setManualRefs((prev) => [...prev, media.url]);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : "Upload failed");
      setTimeout(() => setAttachError(null), 4000);
    } finally {
      setAttachBusy(false);
    }
  }

  const autoRefs = refsQuery.data?.references ?? [];
  const hasAnyRefs = manualRefs.length > 0 || (refsQuery.data?.hasReferences ?? false);
  const canGenerate = !!prompt.trim() && hasAnyRefs && !generateMut.isPending;

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2">
      {/* LEFT */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-[var(--es-accent-border)] bg-[var(--es-accent-soft)] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-accent-hover)]">How it works</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--es-text-soft)]">
            Select a persona with linked photos. EchoSoul analyses those visual references, builds an identity-grounded prompt, and generates an image that looks like <em>the same person</em> in your described scene.
          </p>
        </div>

        {/* Persona */}
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">1 · Choose persona</p>
          {personas.length === 0 ? (
            <p className="text-sm text-[var(--es-text-soft)]">No personas yet. Create one first.</p>
          ) : (
            <PersonaSelector personas={personas} value={selectedPersonaId} onChange={(v) => { setSelectedPersonaId(v); setResult(null); }} />
          )}
          {refsQuery.isLoading ? (
            <div className="flex gap-2">{[1,2,3].map(i => <div key={i} className="h-14 w-14 animate-pulse rounded-xl bg-white/10" />)}</div>
          ) : autoRefs.length > 0 ? (
            <div>
              <p className="mb-2 text-[10px] text-[var(--es-text-faint)]">{autoRefs.length} auto-discovered reference{autoRefs.length > 1 ? "s" : ""}</p>
              <div className="flex flex-wrap gap-2">
                {autoRefs.map((r) => (
                  <div key={r.url} className="relative h-14 w-14 overflow-hidden rounded-xl border border-[var(--es-accent-border)]">
                    <Image src={r.url} alt="Reference" fill className="object-cover" sizes="56px" />
                  </div>
                ))}
              </div>
            </div>
          ) : selectedPersonaId ? (
            <p className="text-xs text-amber-300/80">No photos linked yet. Attach references below.</p>
          ) : null}
        </div>

        {/* Manual refs */}
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">2 · Add reference images <span className="ml-1 font-normal normal-case tracking-normal">(optional)</span></p>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={onAttachRef} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={attachBusy}
              className="flex items-center gap-1.5 rounded-full border border-[var(--es-border)] px-3 py-1.5 text-xs font-medium text-[var(--es-text-soft)] hover:border-violet-500/40 hover:text-[var(--es-text)] disabled:opacity-40">
              <IconPaperClip />{attachBusy ? "Uploading…" : "Attach image"}
            </button>
          </div>
          {attachError && <p className="text-xs text-rose-300">{attachError}</p>}
          {manualRefs.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {manualRefs.map((url) => (
                <div key={url} className="group relative h-16 w-16 overflow-hidden rounded-xl border border-[var(--es-border)]">
                  <Image src={url} alt="Manual ref" fill className="object-cover" sizes="64px" />
                  <button type="button" onClick={() => setManualRefs((prev) => prev.filter((u) => u !== url))}
                    className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-rose-500/80 text-white opacity-0 transition group-hover:opacity-100" aria-label="Remove">
                    <IconTrash />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--es-text-faint)]">No manual references. Auto-discovered ones will be used.</p>
          )}
        </div>

        {/* Prompt + style */}
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">3 · Describe the scene</p>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={1200}
            placeholder="e.g. sitting by a window in the rain, soft light, reading a book…"
            className="w-full resize-y rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20" />
          <div>
            <p className="mb-2 text-[10px] text-[var(--es-text-faint)]">Style</p>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button key={s.key} type="button" onClick={() => setStyle(s.key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${style === s.key ? "bg-[var(--es-accent)] text-white shadow-sm" : "border border-[var(--es-border)] text-[var(--es-text-soft)] hover:text-[var(--es-text)]"}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {!hasAnyRefs && prompt.trim() ? (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.08] p-4">
            <p className="text-sm font-medium text-amber-200">Visual references required</p>
            <p className="mt-1 text-xs text-amber-200/70">Attach an image above or upload photos to the persona&apos;s gallery.</p>
          </div>
        ) : null}

        <button type="button" disabled={!canGenerate} onClick={() => generateMut.mutate()}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--es-accent)] py-3.5 text-sm font-bold text-white shadow-lg shadow-[var(--es-accent)]/30 hover:opacity-90 disabled:opacity-40 transition">
          <IconSparkle />{generateMut.isPending ? "Generating…" : "Generate image"}
        </button>

        {generateMut.isError && (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
            {generateMut.error instanceof Error ? generateMut.error.message : "Generation failed."}
          </p>
        )}
      </div>

      {/* RIGHT */}
      <div className="space-y-6">
        {generateMut.isPending ? (
          <div className="space-y-3 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Generating…</p>
            <div className="aspect-square w-full animate-pulse rounded-2xl bg-white/5" />
            <p className="text-xs text-[var(--es-text-faint)]">Analysing references → grounding prompt → generating with FLUX…</p>
          </div>
        ) : result ? (
          <div className="space-y-4 rounded-2xl border border-[var(--es-accent-border)] bg-white/[0.03] p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-accent-hover)]">Generated</p>
              {result.references?.length > 0 && <span className="text-[10px] text-[var(--es-text-faint)]">{result.references.length} reference{result.references.length > 1 ? "s" : ""} used</span>}
            </div>
            <ResultImage result={result} />
            <details className="group">
              <summary className="cursor-pointer text-xs font-semibold text-[var(--es-accent-hover)] hover:text-[var(--es-text)]">View grounded prompt</summary>
              <p className="mt-2 rounded-xl bg-white/5 p-3 text-[11px] leading-relaxed text-[var(--es-text-soft)]">{result.groundedPrompt}</p>
            </details>
          </div>
        ) : (
          <div className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--es-border)] text-center">
            <IconImage className="mb-3 h-10 w-10 text-[var(--es-text-faint)]" />
            <p className="text-sm font-medium text-[var(--es-text-soft)]">Your generated image will appear here</p>
            <p className="mt-1 text-xs text-[var(--es-text-faint)]">Grounded in your visual memories</p>
          </div>
        )}

        {(historyQuery.data?.length ?? 0) > 0 && (
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">History</p>
            <div className="grid grid-cols-3 gap-2">
              {(historyQuery.data ?? []).map((item) => <ImageHistoryCard key={item.id} item={item} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Video Tab ───────────────────────────────────────────────────────────────

type VideoStep = "idle" | "grounding" | "polling" | "done" | "error";

function VideoTab({ personas, uid }: { personas: Persona[]; uid: string | null }) {
  const qc = useQueryClient();
  const [personaId, setPersonaId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("");
  const [numFrames, setNumFrames] = useState(16);
  const [fps, setFps] = useState(8);

  const [step, setStep] = useState<VideoStep>("idle");
  const [groundedPrompt, setGroundedPrompt] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultB64, setResultB64] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reference preview (same as image tab)
  const refsQuery = useQuery({
    queryKey: ["visual-refs", uid, personaId],
    queryFn: () => apiJson<VisualReferencesPreview>(`/visual/references${personaId ? `?personaId=${personaId}` : ""}`),
    enabled: !!uid,
    staleTime: 30_000,
  });

  const historyQuery = useQuery({
    queryKey: ["video-history", uid, personaId],
    queryFn: () => apiJson<VideoHistoryItem[]>(`/video/history${personaId ? `?personaId=${personaId}` : ""}`),
    enabled: !!uid,
    staleTime: 15_000,
  });

  // Clear interval + timeout on unmount
  useEffect(() => () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
  }, []);

  function stopPolling() {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (pollTimeoutRef.current) { clearTimeout(pollTimeoutRef.current); pollTimeoutRef.current = null; }
  }

  async function pollStatus(jobId: string) {
    try {
      const res = await apiFetch(`/video/status/${jobId}`, { method: "GET" }, { timeoutMs: 10_000 });
      if (!res.ok) return; // silently retry on transient error
      const data = (await res.json()) as VideoStatusResponse;

      if (data.status === "DONE" && (data.resultUrl || data.resultB64)) {
        stopPolling();
        setResultUrl(data.resultUrl ?? null);
        setResultB64(data.resultB64 ?? null);
        setStep("done");
        void qc.invalidateQueries({ queryKey: ["video-history", uid] });
      } else if (data.status === "FAILED") {
        stopPolling();
        setVideoError(data.errorMessage ?? "Video generation failed on the GPU.");
        setStep("error");
      }
      // PENDING / PROCESSING → keep polling
    } catch {
      // network hiccup — keep polling silently
    }
  }

  async function handleGenerate() {
    if (!prompt.trim()) return;
    stopPolling();
    setStep("grounding");
    setVideoError(null);
    setResultUrl(null);
    setResultB64(null);
    setGroundedPrompt(null);

    try {
      // ── Step 1: Ground prompt + auto-trigger Kaggle notebook via backend ──
      const groundRes = await apiFetch("/video/generate", {
        method: "POST",
        body: JSON.stringify({
          prompt,
          personaId: personaId || undefined,
          style: style || undefined,
          numFrames,
          fps,
        }),
      }, { timeoutMs: 30_000 });
      if (!groundRes.ok) {
        const msg = await groundRes.text().catch(() => groundRes.statusText);
        throw new Error(msg.slice(0, 300));
      }
      const ground: VideoGroundResponse = await groundRes.json();

      setGroundedPrompt(ground.groundedPrompt);
      setStep("polling");

      // ── Step 2: Poll DB status every 5 s — notebook writes result directly ──
      pollRef.current = setInterval(() => void pollStatus(ground.id), 5_000);
      // 15-minute hard cap (48 frames takes ~6 min to generate + boot time)
      pollTimeoutRef.current = setTimeout(() => {
        stopPolling();
        setVideoError("Video generation timed out after 15 minutes. The Kaggle notebook may have stopped — restart it and try again.");
        setStep("error");
      }, 900_000);

    } catch (err) {
      setVideoError(err instanceof Error ? err.message : "Video generation failed.");
      setStep("error");
    }
  }

  const isGenerating = step === "grounding" || step === "polling";
  const canGenerate = !!prompt.trim() && !isGenerating;
  const autoRefs = refsQuery.data?.references ?? [];

  const stepLabel: Record<VideoStep, string> = {
    idle: "Generate video",
    grounding: "Grounding prompt from memories…",
    polling: "Waiting for GPU (~5–10 min)…",
    done: "Generate video",
    error: "Try again",
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2">
      {/* LEFT */}
      <div className="space-y-5">

        <div className="rounded-2xl border border-purple-500/20 bg-purple-500/[0.06] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-purple-300">How it works</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--es-text-soft)]">
            EchoSoul grounds the prompt using your persona&apos;s memories, then wakes the Kaggle GPU notebook automatically. The notebook picks up the job, generates the video with CogVideoX, and saves it — you&apos;ll see it appear here when ready (1–3 min).
          </p>
        </div>

        {/* Persona */}
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 space-y-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">1 · Choose persona (optional)</p>
          {personas.length === 0 ? (
            <p className="text-sm text-[var(--es-text-soft)]">No personas yet.</p>
          ) : (
            <PersonaSelector personas={personas} value={personaId} onChange={(v) => { setPersonaId(v); setResultUrl(null); }} />
          )}
          {refsQuery.isLoading ? (
            <div className="flex gap-2">{[1,2,3].map(i => <div key={i} className="h-12 w-12 animate-pulse rounded-xl bg-white/10" />)}</div>
          ) : autoRefs.length > 0 ? (
            <div>
              <p className="mb-2 text-[10px] text-[var(--es-text-faint)]">{autoRefs.length} reference{autoRefs.length > 1 ? "s" : ""} found</p>
              <div className="flex flex-wrap gap-2">
                {autoRefs.map((r) => (
                  <div key={r.url} className="relative h-12 w-12 overflow-hidden rounded-xl border border-purple-500/30">
                    <Image src={r.url} alt="Reference" fill className="object-cover" sizes="48px" />
                  </div>
                ))}
              </div>
            </div>
          ) : personaId ? (
            <p className="text-xs text-amber-300/70">No photos linked — video will use text memories only.</p>
          ) : null}
        </div>

        {/* Prompt */}
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 space-y-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">2 · Describe the scene</p>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={1200}
            placeholder="e.g. walking through a neon-lit city at night, slow camera pan, cinematic…"
            className="w-full resize-y rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none focus:border-purple-500/60 focus:ring-2 focus:ring-purple-500/20" />
          <div>
            <p className="mb-2 text-[10px] text-[var(--es-text-faint)]">Style</p>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button key={s.key} type="button" onClick={() => setStyle(s.key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${style === s.key ? "bg-purple-600 text-white shadow-sm" : "border border-[var(--es-border)] text-[var(--es-text-soft)] hover:text-[var(--es-text)]"}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Video settings */}
        <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5 space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">3 · Video settings</p>
          <div className="flex gap-4">
            <div className="flex-1 space-y-1.5">
              <label className="text-xs text-[var(--es-text-soft)]">Frames</label>
              <select value={numFrames} onChange={(e) => setNumFrames(Number(e.target.value))}
                className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-purple-500/60">
                <option value={8}>8 — fastest</option>
                <option value={16}>16</option>
                <option value={24}>24 — default</option>
                <option value={32}>32</option>
                <option value={48}>48 — slowest</option>
              </select>
            </div>
            <div className="flex-1 space-y-1.5">
              <label className="text-xs text-[var(--es-text-soft)]">FPS</label>
              <select value={fps} onChange={(e) => setFps(Number(e.target.value))}
                className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2.5 text-sm text-[var(--es-text)] outline-none focus:border-purple-500/60">
                <option value={4}>4 fps</option>
                <option value={8}>8 fps</option>
                <option value={16}>16 fps</option>
              </select>
            </div>
          </div>
          <p className="text-[11px] text-[var(--es-text-faint)]">
            Duration ≈ {Math.round(numFrames / fps)}s · Kaggle GPU takes 1–3 min
          </p>
        </div>

        <button type="button" disabled={!canGenerate} onClick={handleGenerate}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-purple-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 disabled:opacity-40 transition">
          <IconVideo className="h-4 w-4" />
          {stepLabel[step]}
        </button>

        {videoError && (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200 break-all">
            {videoError}
          </p>
        )}
      </div>

      {/* RIGHT */}
      <div className="space-y-6">
        {isGenerating ? (
          <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-white/[0.03] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-purple-300">
              {step === "grounding" ? "Step 1 — Grounding prompt from memories…" : "Step 2 — Kaggle GPU generating video…"}
            </p>
            <div className="aspect-video w-full animate-pulse rounded-2xl bg-white/5" />
            <div className="space-y-2">
              {/* Step indicators */}
              {(["grounding", "polling"] as const).map((s) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`h-2 w-2 rounded-full flex-shrink-0 ${
                    step === s ? "bg-purple-400 animate-pulse"
                    : step === "polling" && s === "grounding" ? "bg-purple-600"
                    : "bg-white/10"
                  }`} />
                  <span className={`text-[11px] ${step === s ? "text-purple-300" : "text-[var(--es-text-faint)]"}`}>
                    {s === "grounding" ? "Ground prompt with memories" : "Kaggle GPU — CogVideoX generating (1–3 min)"}
                  </span>
                </div>
              ))}
              {groundedPrompt && step === "polling" && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-[10px] text-purple-400/70 hover:text-purple-300">View grounded prompt</summary>
                  <p className="mt-1 rounded-xl bg-white/5 p-2 text-[10px] leading-relaxed text-[var(--es-text-faint)]">{groundedPrompt}</p>
                </details>
              )}
            </div>
          </div>
        ) : (resultUrl || resultB64) ? (() => {
          const videoSrc = resultUrl ?? `data:video/mp4;base64,${resultB64}`;
          return (
          <div className="space-y-4 rounded-2xl border border-purple-500/20 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-purple-300">Generated</p>
              {resultUrl && <a href={resultUrl} target="_blank" rel="noreferrer" className="text-xs text-purple-400 hover:text-purple-300">Open ↗</a>}
            </div>
            <video src={videoSrc} controls autoPlay loop muted
              className="w-full rounded-2xl object-contain bg-black max-h-72" />
            {groundedPrompt && (
              <details className="group">
                <summary className="cursor-pointer text-xs font-semibold text-purple-400 hover:text-purple-300">View grounded prompt</summary>
                <p className="mt-2 rounded-xl bg-white/5 p-3 text-[11px] leading-relaxed text-[var(--es-text-soft)]">{groundedPrompt}</p>
              </details>
            )}
          </div>
          );
        })() : (
          <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--es-border)] text-center">
            <IconVideo className="mb-3 h-10 w-10 text-[var(--es-text-faint)]" />
            <p className="text-sm font-medium text-[var(--es-text-soft)]">Your generated video will appear here</p>
            <p className="mt-1 text-xs text-[var(--es-text-faint)]">Memory-grounded · CogVideoX on Kaggle</p>
          </div>
        )}

        {(historyQuery.data?.length ?? 0) > 0 && (
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">History</p>
            <div className="grid grid-cols-2 gap-3">
              {(historyQuery.data ?? []).map((item) => (
                <div key={item.id} className="overflow-hidden rounded-2xl border border-[var(--es-border)]">
                  {item.resultUrl ? (
                    <video src={item.resultUrl} controls loop muted className="w-full aspect-video object-contain bg-black" />
                  ) : (
                    <div className="w-full aspect-video bg-white/5 flex items-center justify-center">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">{item.status}</span>
                    </div>
                  )}
                  <div className="p-3 space-y-0.5">
                    <p className="text-xs font-medium line-clamp-1">{item.prompt}</p>
                    <p className="text-[11px] text-[var(--es-text-faint)]">{item.numFrames}f · {item.fps}fps · {new Date(item.createdAt).toLocaleDateString()}</p>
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

// ── Root Page ───────────────────────────────────────────────────────────────

type Tab = "image" | "video";

function PaidFeatureBanner() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-3xl">
        🔒
      </div>
      <div>
        <h2 className="text-xl font-semibold text-[var(--es-text)]">
          Paid plan required
        </h2>
        <p className="mt-2 max-w-sm text-sm text-[var(--es-text-soft)]">
          Image and video generation is available on{" "}
          <strong className="text-[var(--es-text)]">Basic</strong> and{" "}
          <strong className="text-[var(--es-text)]">Premium</strong> plans.
          Admins also have access.
        </p>
      </div>
      <UpgradeButton className="es-btn-brand rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow">
        View pricing →
      </UpgradeButton>
    </div>
  );
}

export default function VisualStudioPage() {
  const { user } = useAuth();
  const { isPaid, loading: rbacLoading } = useRbac();
  const uid = user?.uid ?? null;
  const [tab, setTab] = useState<Tab>("image");

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 60_000,
  });
  const personas = personasQuery.data ?? [];

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-4 backdrop-blur-xl sm:px-6"
        style={{ minHeight: "var(--es-header-h)" }}>
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--es-accent-soft)] text-[var(--es-accent-hover)]">
            {tab === "image" ? <IconImage className="h-5 w-5" /> : <IconVideo className="h-5 w-5" />}
          </span>
          <div>
            <h1 className="text-xl font-bold text-[var(--es-text)]">Visual Studio</h1>
            <p className="text-xs text-[var(--es-text-soft)]">Memory-grounded AI generation</p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] p-1">
          <button
            onClick={() => setTab("image")}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${tab === "image" ? "bg-[var(--es-accent)] text-white shadow-sm" : "text-[var(--es-text-soft)] hover:text-[var(--es-text)]"}`}
          >
            <IconImage className="h-3.5 w-3.5" /> Image
          </button>
          <button
            onClick={() => setTab("video")}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${tab === "video" ? "bg-purple-600 text-white shadow-sm" : "text-[var(--es-text-soft)] hover:text-[var(--es-text)]"}`}
          >
            <IconVideo className="h-3.5 w-3.5" /> Video
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* While RBAC loads, show nothing (avoids flash of locked screen for paid users) */}
        {rbacLoading ? null : !isPaid ? (
          <PaidFeatureBanner />
        ) : tab === "image" ? (
          <ImageTab personas={personas} uid={uid} />
        ) : (
          <VideoTab personas={personas} uid={uid} />
        )}
      </div>
    </div>
  );
}
