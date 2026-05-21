/**
 * Focus Guardian — digital wellness auto-pause system.
 *
 * Tracks continuous active session time and shows a soft break overlay after
 * a configurable threshold (default 60 min). User can snooze or take a break
 * (which pauses the timer for the cooldown). Stored config lives in
 * localStorage and is read by the settings page.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_ENABLED = "es:focus-guardian:enabled";
const STORAGE_THRESHOLD_MIN = "es:focus-guardian:threshold-min";
const STORAGE_BREAK_MIN = "es:focus-guardian:break-min";
const STORAGE_LAST_BREAK = "es:focus-guardian:last-break";

const DEFAULT_THRESHOLD_MIN = 60;
const DEFAULT_BREAK_MIN = 5;
const TICK_MS = 30_000; // tick every 30s
const IDLE_RESET_MS = 5 * 60_000; // 5 minutes of no activity resets timer

function readNumber(key: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function readBool(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (raw == null) return fallback;
  return raw === "1";
}

export function FocusGuardian() {
  const [enabled, setEnabled] = useState<boolean>(true);
  const [thresholdMin, setThresholdMin] = useState<number>(DEFAULT_THRESHOLD_MIN);
  const [breakMin, setBreakMin] = useState<number>(DEFAULT_BREAK_MIN);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [breakUntil, setBreakUntil] = useState<number | null>(null);

  // Session tracking refs
  const sessionStartRef = useRef<number>(Date.now());
  const lastActivityRef = useRef<number>(Date.now());
  const overlayShownThisSessionRef = useRef<boolean>(false);

  // Load config from localStorage on mount
  useEffect(() => {
    setEnabled(readBool(STORAGE_ENABLED, true));
    setThresholdMin(readNumber(STORAGE_THRESHOLD_MIN, DEFAULT_THRESHOLD_MIN));
    setBreakMin(readNumber(STORAGE_BREAK_MIN, DEFAULT_BREAK_MIN));
    const lastBreak = readNumber(STORAGE_LAST_BREAK, 0);
    if (lastBreak > Date.now()) {
      setBreakUntil(lastBreak);
    }
  }, []);

  // Listen to storage changes so settings page updates this component live
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_ENABLED) {
        setEnabled(readBool(STORAGE_ENABLED, true));
      } else if (e.key === STORAGE_THRESHOLD_MIN) {
        setThresholdMin(readNumber(STORAGE_THRESHOLD_MIN, DEFAULT_THRESHOLD_MIN));
      } else if (e.key === STORAGE_BREAK_MIN) {
        setBreakMin(readNumber(STORAGE_BREAK_MIN, DEFAULT_BREAK_MIN));
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Track user activity (mouse, key, touch, scroll)
  useEffect(() => {
    if (!enabled) return;
    function bump() {
      const now = Date.now();
      // If user was idle for more than IDLE_RESET_MS, reset the session
      if (now - lastActivityRef.current > IDLE_RESET_MS) {
        sessionStartRef.current = now;
        overlayShownThisSessionRef.current = false;
      }
      lastActivityRef.current = now;
    }
    const events: (keyof WindowEventMap)[] = [
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];
    events.forEach((ev) =>
      window.addEventListener(ev, bump, { passive: true }),
    );
    return () =>
      events.forEach((ev) => window.removeEventListener(ev, bump));
  }, [enabled]);

  // Pause when tab is hidden, restart on visibility
  useEffect(() => {
    if (!enabled) return;
    function onVis() {
      if (document.visibilityState === "visible") {
        // Reset session on return so people coming back fresh aren't nagged
        sessionStartRef.current = Date.now();
        lastActivityRef.current = Date.now();
        overlayShownThisSessionRef.current = false;
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [enabled]);

  // Tick: check session length
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      // In a cooldown break window? Skip.
      if (breakUntil && breakUntil > now) return;
      // Already shown this session? Skip.
      if (overlayShownThisSessionRef.current) return;
      const sessionMs = now - sessionStartRef.current;
      const thresholdMs = thresholdMin * 60_000;
      if (sessionMs >= thresholdMs) {
        overlayShownThisSessionRef.current = true;
        setOverlayOpen(true);
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [enabled, thresholdMin, breakUntil]);

  const onTakeBreak = useCallback(() => {
    const until = Date.now() + breakMin * 60_000;
    setBreakUntil(until);
    setOverlayOpen(false);
    sessionStartRef.current = Date.now();
    overlayShownThisSessionRef.current = false;
    try {
      window.localStorage.setItem(STORAGE_LAST_BREAK, String(until));
    } catch {
      /* ignore */
    }
  }, [breakMin]);

  const onSnooze = useCallback(() => {
    // Reset session — gives the user another full threshold window
    setOverlayOpen(false);
    sessionStartRef.current = Date.now();
    overlayShownThisSessionRef.current = false;
  }, []);

  const onDismiss = useCallback(() => {
    setOverlayOpen(false);
    overlayShownThisSessionRef.current = true;
  }, []);

  if (!enabled || !overlayOpen) return null;

  const minutesUsed = Math.round(
    (Date.now() - sessionStartRef.current) / 60_000,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-guardian-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md"
    >
      <div className="es-fade-up mx-4 w-full max-w-md rounded-3xl border border-[var(--es-accent-border)] bg-[var(--es-bg-2)] p-7 shadow-2xl shadow-[var(--es-accent)]/20">
        <div className="mb-5 flex items-center gap-3">
          <span
            aria-hidden
            className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--es-accent-soft)] text-[var(--es-accent-hover)]"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
          </span>
          <div>
            <h2
              id="focus-guardian-title"
              className="text-lg font-bold text-[var(--es-text)]"
            >
              Time for a breather?
            </h2>
            <p className="mt-0.5 text-xs text-[var(--es-text-soft)]">
              You&apos;ve been here for about {minutesUsed} minutes.
            </p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[var(--es-text-soft)]">
          Long sessions can wear you down. A short pause helps you reset —
          stretch, drink some water, or just look away from the screen for a
          few minutes.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={onTakeBreak}
            className="rounded-full bg-[var(--es-accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
          >
            Take {breakMin}m break
          </button>
          <button
            type="button"
            onClick={onSnooze}
            className="rounded-full border border-[var(--es-border)] px-4 py-2.5 text-sm font-medium text-[var(--es-text-soft)] hover:border-violet-500/40 hover:text-[var(--es-text)]"
          >
            Snooze {thresholdMin}m
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full px-4 py-2.5 text-sm font-medium text-[var(--es-text-faint)] hover:text-[var(--es-text-soft)]"
          >
            Not now
          </button>
        </div>

        <p className="mt-4 text-center text-[10px] text-[var(--es-text-faint)]">
          You can adjust thresholds or disable this in Settings → Wellbeing.
        </p>
      </div>
    </div>
  );
}

/** Helpers for the settings page. */
export const focusGuardianStorageKeys = {
  enabled: STORAGE_ENABLED,
  thresholdMin: STORAGE_THRESHOLD_MIN,
  breakMin: STORAGE_BREAK_MIN,
};

export const focusGuardianDefaults = {
  enabled: true,
  thresholdMin: DEFAULT_THRESHOLD_MIN,
  breakMin: DEFAULT_BREAK_MIN,
};
