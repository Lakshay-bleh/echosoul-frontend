"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePersonaVoice } from "@/hooks/use-persona-voice";
import { ChatFirstReplyFeedback } from "@/components/chat-first-reply-feedback";
import { CrisisComposerHint } from "@/components/crisis-composer-hint";
import { PersonaFeedbackWidget } from "@/components/persona-feedback-widget";
import { apiJson, friendlyApiError } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { composerMayNeedCrisisResources } from "@/lib/crisis-keywords";
import { track } from "@/lib/analytics";
import { getSessionStorage } from "@/lib/browser-storage";
import { useAuth } from "@/contexts/auth-context";
import { useRbac } from "@/contexts/rbac-context";
import type {
  ChatReply,
  ConversationWithPersona,
  Message,
  PaginatedMessages,
  Persona,
} from "@/types/api";

function feedbackStorageKey(conversationId: string): string {
  return `emotion_first_reply_feedback_${conversationId}`;
}

const OPT = "optimistic-";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeConversationId(raw: unknown): string {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  return "";
}

function IconPaperclip({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.2-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function IconMic({
  className,
  active,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={active ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="9" y1="22" x2="15" y2="22" />
    </svg>
  );
}

function IconSend({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

function IconMore({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="5" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="19" cy="12" r="1.4" />
    </svg>
  );
}

function IconSpeaker({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function IconStop({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
    </svg>
  );
}

function IconThumbUp({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
      <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  );
}

function IconThumbDown({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z" />
      <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
    </svg>
  );
}

function UserMessageBubble({
  m,
  busy,
  editingId,
  editDraft,
  setEditDraft,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onCopy,
}: {
  m: Message;
  busy: boolean;
  editingId: string | null;
  editDraft: string;
  setEditDraft: (s: string) => void;
  onStartEdit: (m: Message) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onCopy: (t: string) => void;
}) {
  const isEditing = editingId === m.id;
  return (
    <div className="es-fade-up flex justify-end">
      <div className="group relative max-w-[min(92%,46rem)]">
        <div
          className={`rounded-2xl rounded-br-md px-4 py-2.5 text-[14.5px] leading-relaxed text-white shadow-sm ${
            m.id.startsWith(OPT)
              ? "border border-dashed border-rose-400/40 bg-rose-500/15 text-rose-50"
              : "es-btn-brand"
          }`}
        >
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                rows={4}
                className="w-full min-w-[12rem] resize-y rounded-lg border border-white/15 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 outline-none focus:border-rose-400/50"
                maxLength={8000}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onCancelEdit}
                  className="es-btn-ghost rounded-lg px-3 py-1 text-xs disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy || !editDraft.trim()}
                  onClick={onSaveEdit}
                  className="es-btn-brand rounded-lg px-3 py-1 text-xs font-medium disabled:opacity-40"
                >
                  Save & resend
                </button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-wrap">{m.content}</p>
          )}
        </div>
        {!isEditing && !m.id.startsWith(OPT) ? (
          <div className="mt-1 flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
            <button
              type="button"
              disabled={busy}
              onClick={() => onCopy(m.content)}
              className="rounded-md px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-slate-100 disabled:opacity-40"
            >
              Copy
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStartEdit(m)}
              className="rounded-md px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-slate-100 disabled:opacity-40"
            >
              Edit
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AssistantMessageBubble({
  m,
  busy,
  canRetry,
  personaInitials,
  personaAvatarUrl,
  personaId,
  onCopy,
  onRetry,
  onSpeak,
  onSendFeedback,
  speakingMessageId,
  loadingMessageId,
}: {
  m: Message;
  busy: boolean;
  canRetry: boolean;
  personaInitials: string;
  personaAvatarUrl?: string | null;
  personaId: string | null;
  onCopy: (t: string) => void;
  onRetry: () => void;
  onSpeak: (text: string, id: string) => void;
  onSendFeedback: (signal: "positive" | "negative", context: string) => void;
  speakingMessageId: string | null;
  loadingMessageId: string | null;
}) {
  const isLoading = loadingMessageId === m.id;
  const isSpeakingThis = speakingMessageId === m.id;
  const [showFeedbackRow, setShowFeedbackRow] = useState(false);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track whether this message was the one being spoken (so we show feedback on end)
  const wasSpokenRef = useRef(false);

  function handleSpeakClick() {
    wasSpokenRef.current = true;
    onSpeak(m.content, m.id);
  }

  // Show feedback row for 3s after this message finishes speaking
  useEffect(() => {
    if (isSpeakingThis) {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      setShowFeedbackRow(false);
    } else if (wasSpokenRef.current && !isSpeakingThis && loadingMessageId !== m.id) {
      // Speech for this message ended
      wasSpokenRef.current = false;
      setShowFeedbackRow(true);
      feedbackTimerRef.current = setTimeout(() => {
        setShowFeedbackRow(false);
      }, 3000);
    }
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSpeakingThis]);

  function handleFeedback(signal: "positive" | "negative") {
    onSendFeedback(signal, m.content.slice(0, 100));
    setShowFeedbackRow(false);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
  }

  return (
    <div className="es-fade-up flex justify-start gap-3">
      {personaAvatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={personaAvatarUrl}
          alt=""
          aria-hidden
          className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
          style={{
            background:
              "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-3))",
          }}
        >
          {personaInitials}
        </div>
      )}
      <div className="group relative max-w-[min(92%,46rem)]">
        <div className="es-card rounded-2xl rounded-bl-md px-4 py-2.5 text-[14.5px] leading-relaxed text-slate-100">
          <p className="whitespace-pre-wrap">{m.content}</p>
        </div>
        <div className="mt-1 flex gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            type="button"
            disabled={busy}
            onClick={() => onCopy(m.content)}
            className="rounded-md px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-slate-100 disabled:opacity-40"
          >
            Copy
          </button>
          {canRetry ? (
            <button
              type="button"
              disabled={busy}
              onClick={onRetry}
              className="rounded-md px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-slate-100 disabled:opacity-40"
            >
              Regenerate
            </button>
          ) : null}
          {personaId ? (
            <button
              type="button"
              disabled={busy || (!!loadingMessageId && loadingMessageId !== m.id)}
              onClick={handleSpeakClick}
              title={isSpeakingThis ? "Stop speaking" : isLoading ? "Loading voice…" : "Speak message"}
              className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] disabled:opacity-40 ${
                isSpeakingThis
                  ? "text-[var(--es-brand-2)] hover:bg-white/10"
                  : "text-slate-400 hover:bg-white/10 hover:text-slate-100"
              }`}
            >
              {isLoading ? (
                <IconSpinner className="h-3 w-3 animate-spin" />
              ) : isSpeakingThis ? (
                <IconStop className="h-3.5 w-3.5" />
              ) : (
                <IconSpeaker className="h-3.5 w-3.5" />
              )}
            </button>
          ) : null}
        </div>
        {showFeedbackRow ? (
          <div className="mt-1 flex gap-1">
            <button
              type="button"
              onClick={() => handleFeedback("positive")}
              title="Good voice"
              className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-emerald-300"
            >
              <IconThumbUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => handleFeedback("negative")}
              title="Bad voice"
              className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-rose-300"
            >
              <IconThumbDown className="h-3 w-3" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="es-fade-up flex justify-start gap-3">
      <div
        aria-hidden
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
        style={{
          background:
            "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-3))",
        }}
      >
        ··
      </div>
      <div className="es-card rounded-2xl rounded-bl-md px-4 py-3">
        <span className="es-typing-dot" />
        <span className="es-typing-dot" />
        <span className="es-typing-dot" />
      </div>
    </div>
  );
}

// ── Generation intent detection ───────────────────────────────────────────────

type GenType = "image" | "video";
type GenCardStatus = "generating" | "done" | "error";

interface GenCard {
  localId: string;
  type: GenType;
  status: GenCardStatus;
  prompt: string;
  resultUrl?: string;
  resultB64?: string;
  errorMsg?: string;
  jobId?: string;
}

function detectGenerationIntent(text: string): GenType | null {
  const lower = text.toLowerCase();
  const videoPatterns = [
    /\b(?:make|create|generate|produce|render)\s+(?:a\s+|an\s+)?video\b/,
    /\bvideo\s+(?:of|about|showing|with|for)\b/,
    /\banimate\s+(?:this|that|a|an|me|my)?\b/,
    /\banimation\s+of\b/,
    /\bcreate\s+(?:a\s+)?(?:short\s+)?clip\b/,
  ];
  const imagePatterns = [
    /\b(?:make|create|generate|draw|paint|show|give)\s+(?:me\s+)?(?:a\s+|an\s+)?(?:image|photo|picture|pic|illustration|portrait|painting|drawing|artwork)\b/,
    /\b(?:image|photo|picture|pic|illustration|portrait)\s+of\b/,
    /\bgenerate\s+(?:a\s+|an\s+)?(?:image|photo|picture|pic)\b/,
    /\bdraw\s+(?:me\s+)?(?:a\s+|an\s+)/,
  ];
  for (const p of videoPatterns) {
    if (p.test(lower)) return "video";
  }
  for (const p of imagePatterns) {
    if (p.test(lower)) return "image";
  }
  return null;
}

function IconSpinner({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

function GenCardBubble({ card }: { card: GenCard }) {
  const videoSrc =
    card.resultUrl ??
    (card.resultB64 ? `data:video/mp4;base64,${card.resultB64}` : undefined);

  return (
    <div className="es-fade-up flex justify-start gap-3">
      <div
        aria-hidden
        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base"
        style={{
          background:
            "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-3))",
        }}
      >
        {card.type === "video" ? "🎬" : "🖼️"}
      </div>
      <div className="max-w-[min(92%,46rem)]">
        {card.status === "generating" ? (
          <div
            className="es-card flex items-center gap-3 rounded-2xl rounded-bl-md px-5 py-4"
            style={{ minWidth: 260 }}
          >
            <IconSpinner className="h-5 w-5 shrink-0 animate-spin text-[var(--es-brand-2)]" />
            <div>
              <p className="text-[13px] font-medium text-[var(--es-text)]">
                {card.type === "video"
                  ? "Generating video…"
                  : "Generating image…"}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--es-text-muted)]">
                {card.type === "video"
                  ? "This may take 5–10 min on the GPU."
                  : "Just a moment…"}
              </p>
              <p className="mt-1 max-w-xs truncate text-[10px] italic text-[var(--es-text-faint)]">
                &ldquo;{card.prompt.slice(0, 80)}
                {card.prompt.length > 80 ? "…" : ""}&rdquo;
              </p>
            </div>
          </div>
        ) : card.status === "error" ? (
          <div className="es-card rounded-2xl rounded-bl-md px-4 py-2.5 text-sm text-rose-300">
            {card.type === "video" ? "Video" : "Image"} generation failed
            {card.errorMsg ? `: ${card.errorMsg}` : "."}
          </div>
        ) : card.type === "video" && videoSrc ? (
          <div className="overflow-hidden rounded-2xl rounded-bl-md shadow">
            <video
              src={videoSrc}
              controls
              autoPlay
              loop
              playsInline
              className="block max-h-80 max-w-full"
            />
          </div>
        ) : card.type === "image" && card.resultUrl ? (
          <div className="overflow-hidden rounded-2xl rounded-bl-md shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={card.resultUrl}
              alt={card.prompt}
              className="block max-h-96 max-w-full object-cover"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function dateBucket(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const today = new Date();
  const ymd = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  if (ymd(d) === ymd(today)) return "Today";
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (ymd(d) === ymd(y)) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function pickStarters(p: Persona | null | undefined, name: string): string[] {
  const out: string[] = [];
  if (p?.samplePhrases) {
    const lines = p.samplePhrases
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const line of lines) {
      const stripped = line.replace(/^[-•*\d).\s]+/, "").trim();
      if (stripped && stripped.length <= 100) out.push(stripped);
      if (out.length >= 2) break;
    }
  }
  out.push(`Tell ${name || "them"} something I never said`);
  out.push("Walk me through a memory of theirs");
  if (p?.topicsValues) {
    const t0 = p.topicsValues
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)[0];
    if (t0) out.push(`Talk about ${t0.toLowerCase()}`);
  } else {
    out.push("How are you, today?");
  }
  return out.slice(0, 4);
}

function pickQuickReplies(p: Persona | null | undefined): string[] {
  const out: string[] = ["Tell me more", "How did that feel?", "I miss you"];
  if (p?.samplePhrases) {
    const lines = p.samplePhrases
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines[0] && lines[0].length <= 60) out.unshift(`Reply: ${lines[0]}`);
  }
  return out.slice(0, 4);
}

export default function ChatPage() {
  const params = useParams<{ conversationId?: string | string[] }>();
  const conversationId = normalizeConversationId(params.conversationId);
  const idValid = UUID_RE.test(conversationId);
  const { user } = useAuth();
  const { isPaid } = useRbac();
  const uid = user?.uid ?? null;
  const router = useRouter();
  const qc = useQueryClient();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const draftRef = useRef("");
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [titleEditing, setTitleEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [quietMode, setQuietMode] = useState(false);
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [olderPage, setOlderPage] = useState(1);
  const [loadingOlder, setLoadingOlder] = useState(false);
  // Tracks hasMore from the most-recently-fetched older page so the button hides correctly.
  const [olderHasMore, setOlderHasMore] = useState(false);
  // Crisis resources banner — set true when backend returns crisisDetected:true
  const [showCrisisBanner, setShowCrisisBanner] = useState(false);
  // Inline delete-thread confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Explainable retrieval — memory IDs used in the last reply
  const [lastMemoryIds, setLastMemoryIds] = useState<string[]>([]);
  // Voice input
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  // File attachment
  const [attachBusy, setAttachBusy] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Inline generation cards (image / video triggered from chat)
  const [genCards, setGenCards] = useState<GenCard[]>([]);
  const genPollRefs = useRef<
    Map<string, { interval: ReturnType<typeof setInterval>; timeout: ReturnType<typeof setTimeout> }>
  >(new Map());

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    const onLeave = () => {
      if (draftRef.current.trim()) {
        track("dropoff", {
          point: "chat_composer",
          reason: "beforeunload",
          conversationId,
        });
      }
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [conversationId]);

  const msgKey = ["messages", conversationId, uid] as const;

  const convQuery = useQuery({
    queryKey: ["conversation", conversationId, uid],
    queryFn: () =>
      apiJson<ConversationWithPersona>(`/conversations/${conversationId}`, {
        method: "GET",
      }),
    enabled: !!uid && idValid,
  });

  const personaId = convQuery.data?.persona?.id ?? null;

  // ── Persona voice (TTS) ────────────────────────────────────────────────────
  const {
    speak: speakMessage,
    speaking: isSpeaking,
    loadingId: voiceLoadingId,
    sendFeedback: sendVoiceFeedback,
  } = usePersonaVoice(personaId);

  // Track which message is currently speaking (loadingId covers the request phase,
  // speaking covers the actual playback phase — we capture the messageId manually)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  async function handleSpeak(text: string, messageId: string) {
    if (isSpeaking && speakingMessageId === messageId) {
      // Stop currently speaking message
      setSpeakingMessageId(null);
      await speakMessage(text, messageId); // this will cancel since speaking=true
      return;
    }
    setSpeakingMessageId(messageId);
    try {
      await speakMessage(text, messageId);
    } finally {
      // onend/onerror in the hook sets speaking=false; clear our tracking
      setSpeakingMessageId(null);
    }
  }

  function handleVoiceFeedback(signal: "positive" | "negative", context: string) {
    if (!personaId) return;
    void sendVoiceFeedback(personaId, signal, context);
  }

  const personaQuery = useQuery({
    queryKey: ["persona", personaId, uid],
    queryFn: () =>
      apiJson<Persona>(`/personas/${personaId}`, { method: "GET" }),
    enabled: !!uid && !!personaId,
  });

  const renameMutation = useMutation({
    mutationFn: (next: string) =>
      apiJson<ConversationWithPersona>(`/conversations/${conversationId}`, {
        method: "PATCH",
        body: JSON.stringify({ title: next.trim() || null }),
      }),
    onSuccess: () => {
      setTitleEditing(false);
      void qc.invalidateQueries({
        queryKey: ["conversation", conversationId, uid],
      });
      void qc.invalidateQueries({ queryKey: ["conversations", uid] });
    },
  });

  const messagesQuery = useQuery({
    queryKey: msgKey,
    queryFn: () =>
      apiJson<PaginatedMessages>(
        `/conversations/${conversationId}/messages?page=1&limit=100`,
        { method: "GET" },
      ),
    enabled: !!uid && idValid,
  });

  async function loadEarlierMessages() {
    if (loadingOlder) return;
    setLoadingOlder(true);
    try {
      const nextPage = olderPage + 1;
      const data = await apiJson<PaginatedMessages>(
        `/conversations/${conversationId}/messages?page=${nextPage}&limit=100`,
        { method: "GET" },
      );
      if (data.items.length > 0) {
        setOlderMessages((prev) => [...data.items, ...prev]);
        setOlderPage(nextPage);
      }
      // Track whether there are still more pages after this one.
      setOlderHasMore(data.hasMore ?? false);
    } catch {
      setOlderHasMore(false);
    } finally {
      setLoadingOlder(false);
    }
  }

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      const userMsg = await apiJson<Message>(
        `/conversations/${conversationId}/messages`,
        { method: "POST", body: JSON.stringify({ content }) },
      );
      const reply = await apiJson<ChatReply>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({ conversationId }),
      });
      return { userMsg, reply };
    },
    onMutate: async (content: string) => {
      await qc.cancelQueries({ queryKey: msgKey });
      const previous = qc.getQueryData<PaginatedMessages>(msgKey);
      const optimistic: Message = {
        id: `${OPT}${Date.now()}`,
        conversationId,
        role: "USER",
        content,
        createdAt: new Date().toISOString(),
      };
      qc.setQueryData<PaginatedMessages>(msgKey, (old) => {
        const base = old ?? {
          items: [],
          page: 1,
          limit: 100,
          total: 0,
          hasMore: false,
        };
        return {
          ...base,
          items: [...base.items, optimistic],
          total: base.total + 1,
        };
      });
      const priorAssist =
        previous?.items.filter((x) => x.role === "ASSISTANT").length ?? 0;
      return { previous, priorAssist };
    },
    onError: async (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(msgKey, ctx.previous);
      await qc.invalidateQueries({ queryKey: msgKey });
      setSendError(friendlyApiError(err));
    },
    onSuccess: async (_data, _vars, ctx) => {
      track("chat_reply_received", { conversationId });
      if (_data.reply.crisisDetected) {
        setShowCrisisBanner(true);
      }
      if (_data.reply.memoryIds && _data.reply.memoryIds.length > 0) {
        setLastMemoryIds(_data.reply.memoryIds);
      } else {
        setLastMemoryIds([]);
      }
      await qc.invalidateQueries({ queryKey: msgKey });
      // Refresh the conversation so auto-generated title appears.
      void qc.invalidateQueries({
        queryKey: ["conversation", conversationId, uid],
      });
      void qc.invalidateQueries({ queryKey: ["conversations", uid] });
      const next = qc.getQueryData<PaginatedMessages>(msgKey);
      const userSends =
        next?.items.filter((m) => m.role === "USER").length ?? 0;
      if (userSends >= 2) track("second_message_sent", { conversationId });
      const assist =
        next?.items.filter((m) => m.role === "ASSISTANT").length ?? 0;
      const ss = getSessionStorage();
      let already = false;
      try {
        already = !!ss?.getItem(feedbackStorageKey(conversationId));
      } catch {
        already = false;
      }
      if ((ctx?.priorAssist ?? 0) === 0 && assist >= 1 && !already) {
        setShowFeedback(true);
      }
    },
  });

  const resendMutation = useMutation({
    mutationFn: async (p: { messageId: string; content: string }) => {
      return apiJson<ChatReply>("/ai/chat/resend", {
        method: "POST",
        body: JSON.stringify({
          conversationId,
          messageId: p.messageId,
          content: p.content,
        }),
      });
    },
    onSuccess: async () => {
      setEditingUserId(null);
      setEditDraft("");
      await qc.invalidateQueries({ queryKey: msgKey });
    },
  });

  const retryMutation = useMutation({
    mutationFn: async () =>
      apiJson<ChatReply>("/ai/chat/retry", {
        method: "POST",
        body: JSON.stringify({ conversationId }),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: msgKey });
    },
  });

  const deleteChatMutation = useMutation({
    mutationFn: async () => {
      await apiJson<void>(`/conversations/${conversationId}`, {
        method: "DELETE",
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["conversations", uid] });
      router.push("/chat");
    },
  });

  const aiBusy =
    sendMutation.isPending ||
    resendMutation.isPending ||
    retryMutation.isPending ||
    deleteChatMutation.isPending;

  // Only auto-scroll the messages region (not the page)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [
    messagesQuery.data?.items.length,
    sendMutation.isPending,
    sendMutation.isSuccess,
    resendMutation.isSuccess,
    genCards.length,
    genCards,
  ]);

  // Autosize textarea (1–6 rows)
  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 192)}px`;
  }, [draft]);

  // ── Voice input ────────────────────────────────────────────────────
  type SpeechRecognitionAlternative = {
    transcript: string;
  };

  interface SpeechRecognitionResult {
    readonly isFinal: boolean;
    readonly length: number;
    item(index: number): SpeechRecognitionAlternative | null;
    [index: number]: SpeechRecognitionAlternative;
  }

  interface SpeechRecognitionResultList {
    readonly length: number;
    item(index: number): SpeechRecognitionResult | null;
    [index: number]: SpeechRecognitionResult;
  }

  interface SpeechRecognitionEvent {
    readonly resultIndex: number;
    readonly results: SpeechRecognitionResultList;
  }

  interface SpeechRecognition {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onend: (() => void) | null;
    onerror: (() => void) | null;
    start(): void;
    stop(): void;
  }

  type SpeechRecognitionConstructor = {
    new (): SpeechRecognition;
    prototype: SpeechRecognition;
  };

  function toggleVoice() {
    const win = window as Window & {
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
      SpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SR = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SR) {
      setSendError("Voice input requires Chrome or Edge.");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const r = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-US";
    let finalText = draft;
    r.onresult = (e: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalText += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      setDraft((finalText + interim).trim());
    };
    r.onend = () => {
      setIsListening(false);
      setDraft(finalText.trim());
    };
    r.onerror = () => {
      setIsListening(false);
    };
    recognitionRef.current = r;
    r.start();
    setIsListening(true);
  }

  // ── File attachment ─────────────────────────────────────────────────
  async function onAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setAttachBusy(true);
    setAttachError(null);
    try {
      const media = await uploadFile(
        f,
        f.type.startsWith("image/") ? "image" : "any",
      );
      const snippet = f.type.startsWith("image/")
        ? `![${f.name}](${media.url})`
        : `[📎 ${f.name}](${media.url})`;
      setDraft((prev) => (prev ? `${prev}\n${snippet}` : snippet));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setAttachError(msg);
      setTimeout(() => setAttachError(null), 4000);
    } finally {
      setAttachBusy(false);
    }
  }

  // Clean up polling timers on unmount
  useEffect(() => {
    const refs = genPollRefs.current;
    return () => {
      refs.forEach(({ interval, timeout }) => {
        clearInterval(interval);
        clearTimeout(timeout);
      });
    };
  }, []);

  // ── Inline generation helpers ───────────────────────────────────────────────

  function pollVideoStatus(localId: string, jobId: string) {
    const interval = setInterval(async () => {
      try {
        const data = await apiJson<{
          id: string;
          status: string;
          resultUrl?: string;
          resultB64?: string;
          errorMessage?: string;
        }>(`/video/status/${jobId}`, { method: "GET" });

        if (data.status === "DONE") {
          clearInterval(interval);
          clearTimeout(refs.timeout);
          genPollRefs.current.delete(localId);
          setGenCards((prev) =>
            prev.map((c) =>
              c.localId === localId
                ? {
                    ...c,
                    status: "done" as const,
                    resultUrl: data.resultUrl,
                    resultB64: data.resultB64,
                  }
                : c,
            ),
          );
        } else if (data.status === "FAILED") {
          clearInterval(interval);
          clearTimeout(refs.timeout);
          genPollRefs.current.delete(localId);
          setGenCards((prev) =>
            prev.map((c) =>
              c.localId === localId
                ? {
                    ...c,
                    status: "error" as const,
                    errorMsg: data.errorMessage ?? "Generation failed.",
                  }
                : c,
            ),
          );
        }
      } catch {
        /* non-fatal poll error — keep retrying */
      }
    }, 5_000);

    const timeout = setTimeout(() => {
      clearInterval(interval);
      genPollRefs.current.delete(localId);
      setGenCards((prev) =>
        prev.map((c) =>
          c.localId === localId && c.status === "generating"
            ? { ...c, status: "error" as const, errorMsg: "Timed out." }
            : c,
        ),
      );
    }, 900_000); // 15-min cap

    const refs = { interval, timeout };
    genPollRefs.current.set(localId, refs);
  }

  async function triggerGeneration(
    localId: string,
    type: GenType,
    prompt: string,
  ) {
    try {
      if (type === "image") {
        const res = await apiJson<{ imageUrl: string }>("/visual/generate", {
          method: "POST",
          body: JSON.stringify({
            prompt,
            ...(personaId ? { personaId } : {}),
          }),
        });
        setGenCards((prev) =>
          prev.map((c) =>
            c.localId === localId
              ? { ...c, status: "done" as const, resultUrl: res.imageUrl }
              : c,
          ),
        );
      } else {
        const res = await apiJson<{ id: string; status: string }>(
          "/video/generate",
          {
            method: "POST",
            body: JSON.stringify({
              prompt,
              numFrames: 16,
              fps: 8,
              ...(personaId ? { personaId } : {}),
            }),
          },
        );
        setGenCards((prev) =>
          prev.map((c) =>
            c.localId === localId ? { ...c, jobId: res.id } : c,
          ),
        );
        pollVideoStatus(localId, res.id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed.";
      setGenCards((prev) =>
        prev.map((c) =>
          c.localId === localId
            ? { ...c, status: "error" as const, errorMsg: msg }
            : c,
        ),
      );
    }
  }

  function closeFeedback() {
    const ss = getSessionStorage();
    try {
      ss?.setItem(feedbackStorageKey(conversationId), "1");
    } catch {
      /* ignore */
    }
    setShowFeedback(false);
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || aiBusy) return;
    setSendError(null);
    setDraft("");

    // Detect image / video generation intent — fire in parallel with chat reply
    const genIntent = detectGenerationIntent(text);
    if (genIntent) {
      if (!isPaid) {
        setSendError(
          `Image & video generation requires a paid plan. Tap "Upgrade" in the sidebar to get Premium.`,
        );
      } else {
        const localId = `gen-${Date.now()}`;
        setGenCards((prev) => [
          ...prev,
          { localId, type: genIntent, status: "generating", prompt: text },
        ]);
        void triggerGeneration(localId, genIntent, text);
      }
    }

    try {
      await sendMutation.mutateAsync(text);
    } catch (err) {
      setDraft(text);
      setSendError(
        err instanceof Error ? err.message : "Could not send message.",
      );
    }
  }

  async function copyText(t: string) {
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      setSendError("Could not copy to clipboard.");
    }
  }

  function onStartEdit(m: Message) {
    setEditingUserId(m.id);
    setEditDraft(m.content);
  }

  async function onSaveEdit() {
    if (!editingUserId || editingUserId.startsWith(OPT) || !editDraft.trim())
      return;
    setSendError(null);
    try {
      await resendMutation.mutateAsync({
        messageId: editingUserId,
        content: editDraft.trim(),
      });
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Could not update message.",
      );
    }
  }

  async function onDeleteChat() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSendError(null);
    setShowMenu(false);
    setConfirmDelete(false);
    try {
      await deleteChatMutation.mutateAsync();
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Could not delete this chat.",
      );
    }
  }

  async function onRetryAssistant() {
    setSendError(null);
    try {
      await retryMutation.mutateAsync();
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Could not regenerate reply.",
      );
    }
  }

  function onComposerKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void onSend(e as unknown as React.FormEvent);
    }
  }

  const recentItems: Message[] = messagesQuery.data?.items ?? [];
  const items: Message[] = [
    ...olderMessages.filter((o) => !recentItems.some((r) => r.id === o.id)),
    ...recentItems,
  ];
  // Show button when: initial page has overflow, OR a subsequent page fetch said there's more.
  const hasMoreOlder =
    olderPage === 1 ? (messagesQuery.data?.hasMore ?? false) : olderHasMore;
  const last = items[items.length - 1];
  const lastIsAssistant = last?.role === "ASSISTANT";

  if (!idValid) {
    return (
      <div className="m-6 space-y-4 rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] p-6 backdrop-blur-md">
        <Link
          href="/chat"
          className="text-xs font-medium text-rose-300 hover:underline"
        >
          ← All conversations
        </Link>
        <p className="text-sm text-amber-200/90">
          This chat link is not valid. Open a conversation from the sidebar or
          Home.
        </p>
      </div>
    );
  }

  const displayTitle = convQuery.isLoading
    ? "…"
    : (convQuery.data?.title ?? "Conversation");
  const personaName = convQuery.data?.persona?.name ?? "AI companion";
  const shortName = displayTitle.trim() || "This thread";
  const personaInitials = (personaName || "AI").slice(0, 2).toUpperCase();

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* HEADER — sticky to the chat shell */}
      <header
        className="sticky top-0 z-20 flex shrink-0 items-center gap-3 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 py-3 backdrop-blur-xl sm:px-6"
        style={{ minHeight: "var(--es-header-h)" }}
      >
        <div className="relative shrink-0">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-semibold text-white"
            style={{
              background:
                "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-3))",
              boxShadow: "var(--es-brand-glow)",
            }}
          >
            {shortName.slice(0, 2).toUpperCase()}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--es-bg)] bg-[var(--es-brand-2)]" />
        </div>
        <div className="min-w-0 flex-1">
          {titleEditing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (renameMutation.isPending) return;
                renameMutation.mutate(titleDraft);
              }}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => setTitleEditing(false)}
                placeholder="Rename thread"
                maxLength={500}
                className="min-w-[10ch] rounded-md border border-[var(--es-border)] bg-[var(--es-bg-2)] px-2 py-0.5 text-[15px] font-semibold text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(displayTitle === "…" ? "" : displayTitle);
                setTitleEditing(true);
              }}
              title="Click to rename"
              className="truncate text-left text-[15px] font-semibold text-[var(--es-text)] hover:underline"
            >
              {displayTitle}
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[11px] text-[var(--es-text-muted)]">
              {personaName}
            </p>
            <span className="shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold uppercase tracking-widest bg-violet-500/20 text-violet-300 border border-violet-500/25">
              AI
            </span>
          </div>
        </div>
        <div className="relative flex shrink-0 items-center gap-2">
          <Link
            href="/personas"
            className="hidden rounded-full border border-[var(--es-border)] bg-white/5 px-3 py-1.5 text-[11px] font-medium text-[var(--es-text-soft)] transition hover:border-[var(--es-border-accent)] sm:inline-flex"
          >
            Profile
          </Link>
          <button
            type="button"
            onClick={() => { setShowMenu((s) => !s); setConfirmDelete(false); }}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
            aria-label="Thread menu"
          >
            <IconMore />
          </button>
          {showMenu ? (
            <div
              className="es-card-strong absolute right-0 top-11 z-30 w-56 rounded-xl py-1 text-sm shadow-xl"
              onMouseLeave={() => { setShowMenu(false); setConfirmDelete(false); }}
            >
              <button
                type="button"
                onClick={() => {
                  setQuietMode((v) => !v);
                  setShowMenu(false);
                }}
                className="block w-full px-3 py-2 text-left text-[var(--es-text-soft)] hover:bg-white/5"
              >
                {quietMode ? "Show times & avatars" : "Quiet mode"}
              </button>
              <Link
                href="/personas"
                className="block px-3 py-2 text-[var(--es-text-soft)] hover:bg-white/5"
              >
                Open persona profile
              </Link>
              <Link
                href="/chat"
                className="block px-3 py-2 text-[var(--es-text-soft)] hover:bg-white/5"
              >
                All threads
              </Link>
              {confirmDelete ? (
                <div className="border-t border-[var(--es-border)] px-3 py-2">
                  <p className="mb-2 text-[11px] text-rose-200/90">
                    Delete all messages? This cannot be undone.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 rounded-lg border border-[var(--es-border)] py-1.5 text-[11px] text-[var(--es-text-soft)] hover:bg-white/5"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleteChatMutation.isPending}
                      onClick={() => void onDeleteChat()}
                      className="flex-1 rounded-lg bg-rose-500/80 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-40"
                    >
                      {deleteChatMutation.isPending ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => void onDeleteChat()}
                  className="block w-full px-3 py-2 text-left text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
                >
                  Delete thread
                </button>
              )}
            </div>
          ) : null}
        </div>
      </header>

      {/* MESSAGE LIST — only this scrolls */}
      <div
        ref={scrollRef}
        data-quiet={quietMode ? "1" : undefined}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
      >
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 sm:px-6">
          {/* Load earlier messages */}
          {!messagesQuery.isLoading && hasMoreOlder ? (
            <div className="flex justify-center py-1">
              <button
                type="button"
                disabled={loadingOlder}
                onClick={() => void loadEarlierMessages()}
                className="es-btn-ghost rounded-full px-4 py-1.5 text-[11px] font-medium text-[var(--es-text-muted)] disabled:opacity-40"
              >
                {loadingOlder ? "Loading…" : "Load earlier messages"}
              </button>
            </div>
          ) : null}
          {!messagesQuery.isLoading && items.length === 0 ? (
            <div className="es-fade-up mx-auto flex w-full max-w-2xl flex-col items-center gap-5 px-4 py-8 text-center">
              {personaQuery.data?.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={personaQuery.data.avatarUrl}
                  alt=""
                  className="h-16 w-16 rounded-full object-cover shadow-lg"
                />
              ) : (
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold text-white"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--es-brand-1), var(--es-brand-2) 55%, var(--es-brand-3))",
                    boxShadow: "var(--es-brand-glow)",
                  }}
                >
                  {(personaQuery.data?.name ?? shortName)
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
                  {personaQuery.data?.relationship
                    ? personaQuery.data.relationship
                    : (personaQuery.data?.kind
                        ?.replace("_", " ")
                        .toLowerCase() ?? "")}
                </p>
                <h2 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight">
                  Speak to {personaQuery.data?.name ?? shortName}
                </h2>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">
                  {personaQuery.data?.initialGreeting?.trim() ||
                    "This space is private. Nothing changes in your account until you press send."}
                </p>
              </div>
              <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {pickStarters(
                  personaQuery.data,
                  personaQuery.data?.name ?? shortName,
                ).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDraft((d) => (d ? `${d}\n${c}` : c))}
                    className="es-card-strong rounded-xl px-4 py-3 text-left text-sm text-[var(--es-text)] transition hover:border-[var(--es-border-accent)]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {messagesQuery.isLoading ? (
            <div className="space-y-3 py-4">
              <div className="mx-auto h-4 max-w-md animate-pulse rounded-lg bg-white/10 sm:w-3/4" />
              <div className="ml-auto h-12 max-w-xs animate-pulse rounded-2xl bg-rose-500/20 sm:w-2/3" />
              <div className="h-16 max-w-md animate-pulse rounded-2xl bg-white/10" />
            </div>
          ) : null}
          {(() => {
            let lastBucket = "";
            return items.map((m) => {
              const b = dateBucket(m.createdAt);
              const showDivider = b !== lastBucket;
              lastBucket = b;
              const bubble =
                m.role === "USER" ? (
                  <UserMessageBubble
                    key={m.id}
                    m={m}
                    busy={aiBusy}
                    editingId={editingUserId}
                    editDraft={editDraft}
                    setEditDraft={setEditDraft}
                    onStartEdit={onStartEdit}
                    onCancelEdit={() => {
                      setEditingUserId(null);
                      setEditDraft("");
                    }}
                    onSaveEdit={() => void onSaveEdit()}
                    onCopy={(t) => void copyText(t)}
                  />
                ) : (
                  <AssistantMessageBubble
                    key={m.id}
                    m={m}
                    busy={aiBusy}
                    canRetry={lastIsAssistant && m.id === last?.id}
                    personaInitials={personaInitials}
                    personaAvatarUrl={personaQuery.data?.avatarUrl}
                    personaId={personaId}
                    onCopy={(t) => void copyText(t)}
                    onRetry={() => void onRetryAssistant()}
                    onSpeak={(text, id) => void handleSpeak(text, id)}
                    onSendFeedback={handleVoiceFeedback}
                    speakingMessageId={isSpeaking ? speakingMessageId : null}
                    loadingMessageId={voiceLoadingId}
                  />
                );
              return (
                <div key={m.id}>
                  {showDivider ? (
                    <div className="my-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
                      <span className="h-px flex-1 bg-[var(--es-border)]" />
                      <span>{b}</span>
                      <span className="h-px flex-1 bg-[var(--es-border)]" />
                    </div>
                  ) : null}
                  {bubble}
                </div>
              );
            });
          })()}
          {/* Inline generation cards (image / video from chat intent) */}
          {genCards.map((card) => (
            <GenCardBubble key={card.localId} card={card} />
          ))}
          {lastMemoryIds.length > 0 ? (
            <div className="pl-11 flex items-center gap-1.5 text-[10px] text-violet-400/60">
              <span>💡</span>
              <span>Built from {lastMemoryIds.length} memor{lastMemoryIds.length === 1 ? 'y' : 'ies'} in your archive</span>
            </div>
          ) : null}
          {sendMutation.isPending ||
          resendMutation.isPending ||
          retryMutation.isPending ? (
            <TypingDots />
          ) : items.length > 0 && lastIsAssistant ? (
            <div className="es-fade-up flex flex-wrap gap-1.5 pl-11">
              {pickQuickReplies(personaQuery.data).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setDraft((d) => (d ? `${d} ${q}` : q))}
                  className="es-btn-ghost rounded-full px-3 py-1 text-[11px] font-medium text-[var(--es-text-soft)]"
                >
                  {q}
                </button>
              ))}
            </div>
          ) : null}
          {/* Persona feedback — shown after every 4th assistant reply (and the very first) */}
          {(() => {
            const assist = items.filter((m) => m.role === "ASSISTANT");
            const last = assist[assist.length - 1];
            if (!last || last.id.startsWith(OPT)) return null;
            const n = assist.length;
            if (n !== 1 && n % 4 !== 0) return null;
            return (
              <PersonaFeedbackWidget
                key={`fb-${last.id}`}
                personaId={convQuery.data?.persona?.id}
                messageId={last.id}
              />
            );
          })()}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* CRISIS RESOURCES BANNER — shown when backend detects crisis signals */}
      {showCrisisBanner ? (
        <div className="shrink-0 border-t border-amber-500/25 bg-amber-500/[0.07] px-4 py-3 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl items-start gap-3">
            <span className="mt-0.5 text-lg leading-none" aria-hidden>🧡</span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-amber-200">
                It sounds like you might be going through something difficult.
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-100/70">
                If you need someone to talk to, free support is available right now:
              </p>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-amber-100/90">
                <span>iCall: <strong>9152987821</strong></span>
                <span>Vandrevala Foundation: <strong>1860-2662-345</strong> (24 × 7)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCrisisBanner(false)}
              aria-label="Dismiss"
              className="shrink-0 rounded-md p-1 text-amber-200/60 hover:bg-amber-500/20 hover:text-amber-100"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}

      {/* COMPOSER — sticky at the bottom of the shell */}
      <div className="shrink-0 border-t border-[var(--es-border)] bg-[var(--es-overlay)] backdrop-blur-xl">
        <div className="mx-auto w-full max-w-3xl px-4 py-3 sm:px-6">
          {sendError ? (
            <p className="mb-2 text-center text-xs text-rose-300">
              {sendError}
            </p>
          ) : null}
          {attachError ? (
            <p className="mb-1 text-center text-xs text-rose-300">
              {attachError}
            </p>
          ) : null}
          <CrisisComposerHint visible={composerMayNeedCrisisResources(draft)} />
          <form
            onSubmit={onSend}
            className="es-card-strong flex items-end gap-2 rounded-2xl p-2"
          >
            {/* Hidden file input + attach button */}
            <label
              className={`mb-0.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition ${
                aiBusy || attachBusy
                  ? "cursor-not-allowed text-[var(--es-text-muted)]"
                  : "text-[var(--es-text-muted)] hover:bg-white/5 hover:text-[var(--es-text)]"
              }`}
              title="Attach file"
              aria-label="Attach file"
              onClick={(event) => {
                if (aiBusy || attachBusy) {
                  event.preventDefault();
                  return;
                }
                fileInputRef.current?.click();
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={onAttach}
                disabled={aiBusy || attachBusy}
              />
              <IconPaperclip />
            </label>
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onComposerKeyDown}
              placeholder={`Message ${shortName.slice(0, 32)}…`}
              rows={1}
              className="min-h-[44px] max-h-48 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-3 text-[14.5px] leading-snug text-[var(--es-text)] outline-none placeholder:text-[var(--es-text-faint)]"
              maxLength={8000}
              disabled={aiBusy}
            />
            {/* Voice input button */}
            <button
              type="button"
              title={isListening ? "Stop listening" : "Voice input (Chrome)"}
              onClick={toggleVoice}
              disabled={aiBusy}
              className={`mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                isListening
                  ? "animate-pulse bg-rose-500/20 text-rose-300"
                  : "text-[var(--es-text-muted)] hover:bg-white/5 hover:text-[var(--es-text)]"
              }`}
            >
              <IconMic active={isListening} />
            </button>
            <button
              type="submit"
              disabled={aiBusy || !draft.trim()}
              className="es-btn-brand mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-40"
              aria-label="Send message"
            >
              {sendMutation.isPending ? (
                <span className="text-[10px]">…</span>
              ) : (
                <IconSend />
              )}
            </button>
          </form>
          <div className="mt-1.5 flex items-center justify-between px-1">
            <p className="text-[10px] text-[var(--es-text-faint)]">
              Enter to send · Shift + Enter for newline
            </p>
            {draft.length >= 5600 ? (
              <p
                className={`text-[10px] tabular-nums ${draft.length >= 7500 ? "text-rose-300" : "text-amber-200/70"}`}
              >
                {draft.length} / 8000
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {showFeedback ? (
        <ChatFirstReplyFeedback
          conversationId={conversationId}
          onClose={closeFeedback}
        />
      ) : null}
    </div>
  );
}
