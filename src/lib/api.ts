/**
 * Authenticated JSON API client. When `NEXT_PUBLIC_API_URL` is unset, uses same-origin
 * `/v1/...` so Next.js rewrites to the Nest server in dev and production (see next.config.ts).
 *
 * Nest uses global prefix `v1`. If env is only an origin (e.g. http://localhost:3000), append `/v1`
 * so paths like `/billing/...` resolve to `/v1/billing/...` on the API host.
 */
function normalizePublicApiBase(trimmed: string): string {
  const noTrailing = trimmed.replace(/\/$/, "");
  let u: URL;
  try {
    u = new URL(noTrailing);
  } catch {
    return noTrailing.endsWith("/v1") ? noTrailing : `${noTrailing}/v1`;
  }
  const pathname = u.pathname || "/";
  const hasPathBeyondRoot = pathname.length > 1;
  if (!hasPathBeyondRoot) {
    return `${u.origin}/v1`;
  }
  const normPath = pathname.replace(/\/$/, "") || "/";
  if (normPath === "/v1" || normPath.endsWith("/v1")) {
    return `${u.origin}${normPath}`;
  }
  return noTrailing;
}

function resolvedBase(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (trimmed !== "") {
    return normalizePublicApiBase(trimmed);
  }
  if (typeof window !== "undefined") {
    return "";
  }
  return "http://127.0.0.1:3000/v1";
}

/** Thrown for non-2xx API responses (includes HTTP status for upgrade / limit UX). */
export class ApiHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
  }
}

/** Returns a human-readable message tailored to the HTTP status. */
export function friendlyApiError(err: unknown): string {
  if (err instanceof ApiHttpError) {
    if (err.status === 429)
      return "You've sent too many messages. Please wait a moment and try again.";
    if (err.status === 402 || err.status === 403)
      return "You've reached your plan limit. Upgrade to continue.";
    if (err.status === 503 || err.status === 502)
      return "The AI is temporarily unavailable. Please try again in a moment.";
    if (err.status >= 500)
      return "Something went wrong on our end. Please try again.";
  }
  if (err instanceof Error) {
    if (err.name === "AbortError" || /timed?\s*out/i.test(err.message))
      return "The request took too long. Please try again.";
    if (/cannot reach the api/i.test(err.message))
      return "Cannot reach the server. Check your connection and try again.";
    return err.message;
  }
  return "An unexpected error occurred.";
}

export function apiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  const b = resolvedBase();
  if (b === "") {
    return `/v1${p}`;
  }
  return `${b}${p}`;
}

/** Human-readable: how the browser reaches the Nest `/v1` API (for `/diagnostics`). */
export function describeApiRoutingForBrowser(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
  if (raw === "") {
    return "Same-origin /v1/* → Next.js route proxy → AI_DEV_API_ORIGIN (see ai-web/.env; default http://localhost:3000, with localhost→127.0.0.1 retry).";
  }
  return `Direct browser → API via NEXT_PUBLIC_API_URL → ${normalizePublicApiBase(raw)} (Nest must allow CORS from this origin).`;
}

async function bearerToken(forceRefresh = false): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const [{ getAuth }, { getFirebaseApp }] = await Promise.all([
    import("firebase/auth"),
    import("@/lib/firebase"),
  ]);
  const user = getAuth(getFirebaseApp()).currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

const DEFAULT_TIMEOUT_MS = 30_000;
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

async function fetchWithTimeout(
  url: string,
  merged: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // Merge the caller’s signal if present.
  const callerSignal = merged.signal as AbortSignal | undefined;
  if (callerSignal) {
    callerSignal.addEventListener("abort", () => controller.abort());
  }
  try {
    return await fetch(url, { ...merged, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchApi(
  path: string,
  merged: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const url = apiUrl(path);
  try {
    return await fetchWithTimeout(url, merged, timeoutMs);
  } catch (e) {
    if ((e as Error)?.name === "AbortError") {
      throw new Error(`Request timed out after ${timeoutMs / 1000}s.`);
    }
    const detail = e instanceof Error ? e.message : String(e);
    const envDirect =
      typeof process.env.NEXT_PUBLIC_API_URL === "string" &&
      process.env.NEXT_PUBLIC_API_URL.trim() !== "";
    const proxyHint =
      envDirect && typeof window !== "undefined"
        ? " For local dev, comment out NEXT_PUBLIC_API_URL in ai-web/.env so calls go to same-origin /v1 (Next proxies via AI_DEV_API_ORIGIN → Nest)."
        : "";
    const hint =
      url.startsWith("http://localhost:3000") || url.startsWith("http://127.0.0.1:3000")
        ? " Tip: remove NEXT_PUBLIC_API_URL from ai-web/.env so requests use this site’s /v1 path (proxied to Nest by Next), or start the API on port 3000."
        : "";
    throw new Error(
      `Cannot reach the API at ${url}. Start the Nest server in ai/ (PORT=3000). If you use a direct URL to port 3000, set ai/.env CORS_ORIGIN to this page’s origin (e.g. http://localhost:3001).${hint}${proxyHint} (${detail})`,
    );
  }
}

export async function apiFetch(
  path: string,
  init?: RequestInit,
  opts?: { forceRefresh?: boolean; timeoutMs?: number; maxRetries?: number },
): Promise<Response> {
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = opts?.maxRetries ?? 1;

  let token = await bearerToken(opts?.forceRefresh ?? false);
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const merged: RequestInit = { ...init, headers };

  let res = await fetchApi(path, merged, timeoutMs);

  // 401 → refresh token once and retry.
  if (res.status === 401 && !opts?.forceRefresh) {
    token = await bearerToken(true);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
      res = await fetchApi(path, { ...init, headers }, timeoutMs);
    }
  }

  // Transient server errors → retry with backoff (GET/POST both, safe for idempotent-enough ops).
  let attempt = 0;
  while (RETRYABLE_STATUSES.has(res.status) && attempt < maxRetries) {
    attempt++;
    await new Promise((r) => setTimeout(r, 800 * attempt));
    res = await fetchApi(path, merged, timeoutMs);
  }

  return res;
}

export async function apiJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await apiFetch(path, init);
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = JSON.parse(text) as {
        message?: string | string[];
        prismaCode?: string;
        path?: string;
      };
      if (typeof j.message === "string") msg = j.message;
      else if (Array.isArray(j.message)) msg = j.message.join(", ");
      else if (text) msg = text.slice(0, 400);
      if (typeof j.prismaCode === "string" && j.prismaCode.length > 0) {
        msg = `${msg} [Prisma ${j.prismaCode}]`;
      }
      if (typeof j.path === "string" && j.path.length > 0 && res.status >= 500) {
        msg = `${msg} (${j.path})`;
      }
    } catch {
      if (text) msg = text.slice(0, 400);
    }
    if (res.status === 401) {
      // Persistent 401 after token-refresh — report as auth failure.
      void import("./error-reporter")
        .then(({ reportAuthError }) =>
          reportAuthError(new Error(msg || "Unauthorized")),
        )
        .catch(() => {});
      throw new Error(
        `${msg || "Unauthorized."} Sign in again, or align Firebase: the service account in ai/.env must be the same Firebase project as NEXT_PUBLIC_* in ai-web/.env.`,
      );
    }
    if (
      res.status === 404 &&
      /cannot post\s+\/v1\//i.test(msg) &&
      typeof window !== "undefined"
    ) {
      const hint =
        " No Nest route matched on the server that handled this request — usually an outdated or different API process (not this repo’s current `ai/` build). Restart Nest from `ai/` (PORT=3000), confirm `AI_DEV_API_ORIGIN` / `NEXT_PUBLIC_API_URL` point at that same process, and `curl -s http://localhost:3000/v1/health` from the machine running Next. If DISABLE_V1_REWRITE=1, set NEXT_PUBLIC_API_URL to your API base including /v1.";
      throw new ApiHttpError(res.status, `${msg}${hint}`);
    }
    // Report 5xx errors automatically (fire-and-forget, deduplicated).
    if (res.status >= 500) {
      void import("./error-reporter")
        .then(({ reportApiError }) => reportApiError(path, res.status, msg))
        .catch(() => {});
    }
    throw new ApiHttpError(res.status, msg || `Request failed (${res.status})`);
  }
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}
