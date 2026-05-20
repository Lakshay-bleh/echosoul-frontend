/**
 * EchoSoul — client-side error reporter.
 *
 * Design:
 *  • Fire-and-forget: never throws, never blocks the UI.
 *  • In-memory deduplication: same fingerprint within 5 min → silently dropped.
 *  • Rate-limit: max 8 reports per session to prevent spam.
 *  • Sends to POST /bugs (no-auth graceful fallback if unauthenticated).
 *  • Optionally forwards to Sentry when NEXT_PUBLIC_SENTRY_DSN is set.
 */

export type ErrorType =
  | 'USER_REPORT'
  | 'CRASH'
  | 'API_ERROR'
  | 'UPLOAD_FAIL'
  | 'AUTH_FAIL'
  | 'CHAT_FAIL'
  | 'UNHANDLED_REJECTION'
  | 'BACKEND_ERROR';

export interface ReportInput {
  errorType: ErrorType;
  message: string;
  title?: string;
  page?: string;
  stackTrace?: string;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  metadata?: Record<string, unknown>;
}

// ── In-memory dedup ──────────────────────────────────────────────────────────

const SEEN = new Map<string, number>(); // fingerprint → last-seen timestamp
const DEDUP_MS = 5 * 60 * 1_000;       // 5 minutes
let sessionCount = 0;
const SESSION_MAX = 8;

function djb2(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
}

function makeFingerprint(type: string, page: string, message: string): string {
  return djb2(`${type}|${(page ?? '').slice(0, 60)}|${message.slice(0, 100)}`);
}

function isDuplicate(fp: string): boolean {
  const now = Date.now();
  // Purge stale entries
  for (const [k, v] of SEEN) {
    if (now - v > DEDUP_MS) SEEN.delete(k);
  }
  if (SEEN.has(fp)) return true;
  SEEN.set(fp, now);
  return false;
}

// ── Device context ───────────────────────────────────────────────────────────

function collectMetadata(): Record<string, unknown> {
  if (typeof window === 'undefined') return {};
  return {
    href: window.location.href,
    ua: navigator.userAgent,
    screen: `${screen.width}×${screen.height}`,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    lang: navigator.language,
    online: navigator.onLine,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    connection: (navigator as any).connection?.effectiveType ?? null,
  };
}

// ── Sentry forwarding (optional) ─────────────────────────────────────────────

function sentryCapture(err: unknown): void {
  // Dynamic import with webpackIgnore so the bundler doesn't warn when
  // @sentry/nextjs is not installed. The import simply rejects at runtime
  // and the catch swallows it silently.
  void import(/* webpackIgnore: true */ '@sentry/nextjs' as string)
    .then((m) => (m as { captureException: (e: unknown) => void }).captureException(err))
    .catch(() => {});
}

// ── Core reporter ────────────────────────────────────────────────────────────

export function reportError(input: ReportInput): void {
  if (typeof window === 'undefined') return; // SSR — skip
  if (sessionCount >= SESSION_MAX) return;

  const page = input.page ?? window.location.pathname;
  const fp = makeFingerprint(input.errorType, page, input.message);
  if (isDuplicate(fp)) return;

  sessionCount++;

  const body: ReportInput & { metadata: Record<string, unknown> } = {
    ...input,
    page,
    metadata: { ...collectMetadata(), ...(input.metadata ?? {}) },
  };

  // Fire-and-forget raw fetch (do NOT use apiJson — that could recurse on 5xx).
  void (async () => {
    try {
      const { apiFetch } = await import('./api');
      await apiFetch('/bugs', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    } catch {
      // swallow — we already tried our best
    }
  })();
}

// ── Typed helpers ────────────────────────────────────────────────────────────

export function reportCrash(error: Error, context?: Record<string, unknown>): void {
  sentryCapture(error);
  reportError({
    errorType: 'CRASH',
    message: error.message,
    title: `Crash: ${error.message}`.slice(0, 280),
    stackTrace: error.stack,
    severity: 'HIGH',
    metadata: context,
  });
}

export function reportApiError(
  path: string,
  status: number,
  message: string,
): void {
  reportError({
    errorType: 'API_ERROR',
    message: `${status} ${path}: ${message}`,
    title: `API ${status} — ${path}`.slice(0, 280),
    page: path,
    severity: status >= 500 ? 'HIGH' : 'MEDIUM',
    metadata: { status, path },
  });
}

export function reportUploadError(fileName: string, error: Error): void {
  reportError({
    errorType: 'UPLOAD_FAIL',
    message: error.message,
    title: `Upload failed: ${fileName}`.slice(0, 280),
    stackTrace: error.stack,
    severity: 'MEDIUM',
    metadata: { fileName },
  });
}

export function reportAuthError(error: Error): void {
  reportError({
    errorType: 'AUTH_FAIL',
    message: error.message,
    severity: 'HIGH',
    metadata: { href: typeof window !== 'undefined' ? window.location.href : '' },
  });
}

export function reportChatError(personaId: string | undefined, error: Error): void {
  reportError({
    errorType: 'CHAT_FAIL',
    message: error.message,
    stackTrace: error.stack,
    severity: 'MEDIUM',
    metadata: { personaId },
  });
}

// ── Global listeners (call once at app startup) ───────────────────────────────

let listenersAttached = false;

export function attachGlobalListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  window.addEventListener('error', (e) => {
    if (e.error instanceof Error) {
      reportCrash(e.error, { type: 'onerror' });
    }
  });

  window.addEventListener('unhandledrejection', (e) => {
    const err = e.reason instanceof Error
      ? e.reason
      : new Error(String(e.reason ?? 'Unhandled rejection'));
    reportError({
      errorType: 'UNHANDLED_REJECTION',
      message: err.message,
      stackTrace: err.stack,
      severity: 'MEDIUM',
    });
  });
}
