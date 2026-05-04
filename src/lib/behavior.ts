/**
 * Behavior tracker — batches low-level UX signals to /v1/telemetry/behavior.
 * Designed to be tiny, opt-out friendly, and never block the UI.
 *
 * Signals captured:
 *   - route_change         path, durationMs (time on previous route)
 *   - tab_visibility       hidden/visible
 *   - tab_switch_burst     >=3 visibility flips in 10s (proxy for indecisiveness)
 *   - scroll_depth         max depth per route as % (0-100)
 *   - idle                 no input for 60s
 *   - copy / paste         minimal payload
 *   - composer_typing_start, composer_send
 *   - feedback (separate API)
 *
 * Privacy: no message content is captured; only metadata (path, target, durations).
 * Plays nicely with React Query — uses apiJson which adds the Firebase token.
 */
import { apiJson } from "@/lib/api";

type EventInput = {
  eventType: string;
  target?: string;
  path?: string;
  durationMs?: number;
  payload?: Record<string, unknown>;
  sessionId?: string;
};

type Tracker = {
  push(event: EventInput): void;
  flush(): Promise<void>;
  setEnabled(v: boolean): void;
  isEnabled(): boolean;
  bind(): void;
  unbind(): void;
};

declare global {
  interface Window {
    __esBehavior?: Tracker;
  }
}

const SESSION_ID_KEY = "es-behavior-session";
const ENABLED_KEY = "es-behavior-enabled";
const BATCH_SIZE = 25;
const FLUSH_MS = 8000;

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getSession(): string {
  try {
    let s = sessionStorage.getItem(SESSION_ID_KEY);
    if (!s) {
      s = makeId();
      sessionStorage.setItem(SESSION_ID_KEY, s);
    }
    return s;
  } catch {
    return "no-storage";
  }
}

function isEnabledRaw(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) !== "off";
  } catch {
    return true;
  }
}

function createTracker(): Tracker {
  const session = getSession();
  let enabled = isEnabledRaw();
  const queue: EventInput[] = [];
  let timer: number | null = null;
  let bound = false;
  let lastVisibilityTs = Date.now();
  let visibilityFlips: number[] = [];
  let lastRoute: { path: string; ts: number } | null = null;
  let scrollMax = 0;
  let lastInputTs = Date.now();
  let idleFired = false;

  const push: Tracker["push"] = (e) => {
    if (!enabled) return;
    const now = Date.now();
    queue.push({
      ...e,
      sessionId: e.sessionId ?? session,
      payload: { ts: now, ...(e.payload ?? {}) },
    });
    if (queue.length >= BATCH_SIZE) {
      void flush();
    } else if (timer === null) {
      timer = window.setTimeout(flush, FLUSH_MS) as unknown as number;
    }
  };

  async function flush() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (!queue.length) return;
    const events = queue.splice(0, queue.length);
    try {
      await apiJson<{ ok: true }>("/telemetry/behavior", {
        method: "POST",
        body: JSON.stringify({ events }),
      });
    } catch (err) {
      // If the backend hasn't been rebuilt with the new endpoint yet, the
      // first call returns 404. Silently switch off for the rest of the session
      // so we don't spam the network tab. Re-enable by reloading after rebuild.
      const msg = err instanceof Error ? err.message : String(err);
      if (/HTTP 404|Not Found|Cannot POST/i.test(msg)) {
        enabled = false;
        try { localStorage.setItem(ENABLED_KEY, "off"); } catch { /* ignore */ }
      }
    }
  }

  function onVisibility() {
    const now = Date.now();
    const hidden = document.visibilityState === "hidden";
    push({
      eventType: "tab_visibility",
      target: hidden ? "hidden" : "visible",
      durationMs: now - lastVisibilityTs,
      path: location.pathname,
    });
    lastVisibilityTs = now;
    visibilityFlips.push(now);
    visibilityFlips = visibilityFlips.filter((t) => now - t < 10_000);
    if (visibilityFlips.length >= 3) {
      push({
        eventType: "tab_switch_burst",
        path: location.pathname,
        payload: { count: visibilityFlips.length },
      });
      visibilityFlips = [];
    }
  }

  function onScroll() {
    const h = document.documentElement;
    const total = Math.max(1, h.scrollHeight - h.clientHeight);
    const depth = Math.min(100, Math.round((h.scrollTop / total) * 100));
    if (depth > scrollMax + 5) {
      scrollMax = depth;
      push({
        eventType: "scroll_depth",
        path: location.pathname,
        payload: { percent: depth },
      });
    }
  }

  function onInput() {
    lastInputTs = Date.now();
    if (idleFired) idleFired = false;
  }

  function checkIdle() {
    if (document.visibilityState !== "visible") return;
    if (idleFired) return;
    if (Date.now() - lastInputTs > 60_000) {
      push({ eventType: "idle", path: location.pathname, durationMs: 60_000 });
      idleFired = true;
    }
  }

  function onCopy() {
    push({ eventType: "copy", path: location.pathname });
  }
  function onPaste() {
    push({ eventType: "paste", path: location.pathname });
  }

  function trackRoute(path: string) {
    if (!enabled) return;
    const now = Date.now();
    if (lastRoute) {
      push({
        eventType: "route_change",
        target: path,
        path: lastRoute.path,
        durationMs: now - lastRoute.ts,
      });
    } else {
      push({ eventType: "session_start", path });
    }
    lastRoute = { path, ts: now };
    scrollMax = 0;
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onInput);
    window.addEventListener("mousemove", onInput);
    window.addEventListener("click", onInput);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    window.addEventListener("beforeunload", () => void flush());
    window.setInterval(checkIdle, 15_000);
    trackRoute(location.pathname);
  }

  function unbind() {
    if (!bound) return;
    bound = false;
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("keydown", onInput);
    window.removeEventListener("mousemove", onInput);
    window.removeEventListener("click", onInput);
    document.removeEventListener("copy", onCopy);
    document.removeEventListener("paste", onPaste);
  }

  return {
    push,
    flush,
    setEnabled(v) {
      enabled = v;
      try {
        localStorage.setItem(ENABLED_KEY, v ? "on" : "off");
      } catch {
        /* ignore */
      }
    },
    isEnabled: () => enabled,
    bind,
    unbind,
  };
}

export function behavior(): Tracker {
  if (typeof window === "undefined") {
    // SSR no-op
    return {
      push() {},
      async flush() {},
      setEnabled() {},
      isEnabled: () => false,
      bind() {},
      unbind() {},
    };
  }
  if (!window.__esBehavior) window.__esBehavior = createTracker();
  return window.__esBehavior;
}

/** Convenience helpers used from React components. */
export function trackBehavior(eventType: string, payload?: Record<string, unknown>) {
  behavior().push({
    eventType,
    path: typeof location !== "undefined" ? location.pathname : undefined,
    payload,
  });
}
export function trackRouteChange(path: string) {
  // Push a route_change manually when Next router transitions
  const t = behavior();
  t.push({ eventType: "route_change", target: path, path: typeof location !== "undefined" ? location.pathname : undefined });
}
