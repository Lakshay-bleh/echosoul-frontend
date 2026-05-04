import { apiFetch } from "@/lib/api";
import { getLocalStorage, getSessionStorage } from "@/lib/browser-storage";

export type AnalyticsEvent = {
  name: string;
  properties?: Record<string, unknown>;
  clientTs: string;
};

const QUEUE: AnalyticsEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const FLUSH_MS = 3500;
const SESSION_T0_KEY = "emotion_session_t0";
const SESSION_DURATION_SENT_KEY = "emotion_session_duration_sent";

function nowIso(): string {
  return new Date().toISOString();
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush(false);
  }, FLUSH_MS);
}

export function track(
  name: string,
  properties?: Record<string, unknown>,
): void {
  if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    console.debug("[analytics]", name, properties ?? {});
  }
  QUEUE.push({
    name,
    properties,
    clientTs: nowIso(),
  });
  scheduleFlush();
}

export function markSessionStart(): void {
  const ss = getSessionStorage();
  if (!ss) return;
  try {
    ss.setItem(SESSION_T0_KEY, String(Date.now()));
    ss.removeItem(SESSION_DURATION_SENT_KEY);
  } catch {
    /* ignore */
  }
}

export function clearSessionMarkers(): void {
  const ss = getSessionStorage();
  if (!ss) return;
  try {
    ss.removeItem(SESSION_T0_KEY);
  } catch {
    /* ignore */
  }
}

export async function flush(keepalive: boolean): Promise<void> {
  if (QUEUE.length === 0) return;
  const events = QUEUE.splice(0, QUEUE.length);
  const body = JSON.stringify({ events });
  try {
    const res = await apiFetch("/telemetry/events", {
      method: "POST",
      body,
      keepalive,
    });
    if (!res.ok && !keepalive) {
      QUEUE.unshift(...events);
    }
  } catch {
    if (!keepalive) {
      QUEUE.unshift(...events);
    }
  }
}

export function trackSessionDuration(): void {
  const ss = getSessionStorage();
  if (!ss) return;
  let t0: number | null = null;
  try {
    if (ss.getItem(SESSION_DURATION_SENT_KEY)) return;
    const raw = ss.getItem(SESSION_T0_KEY);
    if (raw) t0 = Number.parseInt(raw, 10);
  } catch {
    /* ignore */
  }
  if (t0 === null || Number.isNaN(t0)) return;
  const durationMs = Math.max(0, Date.now() - t0);
  try {
    ss.setItem(SESSION_DURATION_SENT_KEY, "1");
  } catch {
    /* ignore */
  }
  track("session_duration", { durationMs });
}

export function trackSignupIfEligible(firebaseUid: string, creationTime?: string): void {
  const ls = getLocalStorage();
  if (!ls) return;
  try {
    const key = `emotion_signup_tracked_${firebaseUid}`;
    if (ls.getItem(key)) return;
    if (!creationTime) return;
    const created = new Date(creationTime).getTime();
    if (Number.isNaN(created)) return;
    const ageMs = Date.now() - created;
    if (ageMs > 120_000) return;
    ls.setItem(key, "1");
    track("signup", { firebaseUid });
  } catch {
    /* ignore */
  }
}

export function trackFirstChatStartedOnce(): void {
  const ls = getLocalStorage();
  try {
    if (ls?.getItem("emotion_first_chat_started")) return;
    ls?.setItem("emotion_first_chat_started", "1");
    track("first_chat_started", {});
  } catch {
    track("first_chat_started", {});
  }
}
