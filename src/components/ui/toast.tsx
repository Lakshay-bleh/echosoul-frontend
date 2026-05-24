"use client";

/**
 * Minimal toast notification system.
 * Usage:  const { toast } = useToast();
 *         toast.success("Saved!") / toast.error("Failed") / toast.info("...")
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from "react";

// ── Types ─────────────────────────────────────────────────────────────────────
type ToastVariant = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: ToastItem[];
}

type ToastAction =
  | { type: "ADD"; toast: ToastItem }
  | { type: "REMOVE"; id: string };

// ── Reducer ───────────────────────────────────────────────────────────────────
function reducer(state: ToastState, action: ToastAction): ToastState {
  switch (action.type) {
    case "ADD":
      return { toasts: [...state.toasts.slice(-3), action.toast] }; // max 4 at once
    case "REMOVE":
      return { toasts: state.toasts.filter((t) => t.id !== action.id) };
  }
}

// ── Context ───────────────────────────────────────────────────────────────────
interface ToastContextValue {
  add: (message: string, variant?: ToastVariant) => void;
  remove: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  const toast = {
    success: (msg: string) => ctx.add(msg, "success"),
    error:   (msg: string) => ctx.add(msg, "error"),
    info:    (msg: string) => ctx.add(msg, "info"),
    warning: (msg: string) => ctx.add(msg, "warning"),
  };
  return { toast };
}

// ── Toast item component ──────────────────────────────────────────────────────
const VARIANT_STYLES: Record<ToastVariant, string> = {
  success: "border-emerald-500/30 bg-emerald-950/90 text-emerald-100",
  error:   "border-rose-500/30 bg-rose-950/90 text-rose-100",
  info:    "border-violet-500/30 bg-violet-950/90 text-violet-100",
  warning: "border-amber-500/30 bg-amber-950/90 text-amber-100",
};

const VARIANT_ICON: Record<ToastVariant, React.ReactNode> = {
  success: (
    <svg className="h-4 w-4 shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  ),
  error: (
    <svg className="h-4 w-4 shrink-0 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  info: (
    <svg className="h-4 w-4 shrink-0 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  ),
  warning: (
    <svg className="h-4 w-4 shrink-0 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
    </svg>
  ),
};

const DURATION_MS = 3500;

function ToastRow({ toast, onRemove }: { toast: ToastItem; onRemove: (id: string) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onRemove(toast.id), DURATION_MS);
    return () => clearTimeout(t);
  }, [toast.id, onRemove]);

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md ${VARIANT_STYLES[toast.variant]}`}
      style={{ animation: "es-toast-in 0.2s ease-out" }}
      role="alert"
      aria-live="polite"
    >
      {VARIANT_ICON[toast.variant]}
      <p className="min-w-0 flex-1 text-sm leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        aria-label="Dismiss"
        className="shrink-0 rounded-lg p-1 opacity-60 transition hover:opacity-100"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ── Provider + Toaster ────────────────────────────────────────────────────────
let idCounter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { toasts: [] });
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;

  const add = useCallback((message: string, variant: ToastVariant = "info") => {
    const id = `t-${++idCounter}`;
    dispatchRef.current({ type: "ADD", toast: { id, message, variant } });
  }, []);

  const remove = useCallback((id: string) => {
    dispatchRef.current({ type: "REMOVE", id });
  }, []);

  return (
    <ToastContext.Provider value={{ add, remove }}>
      {children}
      {/* Toaster portal */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-5 right-4 z-[200] flex w-[min(22rem,calc(100vw-2rem))] flex-col-reverse gap-2 sm:right-5"
      >
        {state.toasts.map((t) => (
          <ToastRow key={t.id} toast={t} onRemove={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
