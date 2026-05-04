/**
 * Server-side proxy: browser calls same-origin `/v1/*`; this route forwards to the Nest API.
 * Target: `AI_DEV_API_ORIGIN` (default http://127.0.0.1:3000). If you use `localhost`, we retry
 * with `127.0.0.1` on connection errors. Request bodies are buffered (arrayBuffer) so upstream fetch
 * does not rely on streaming + `duplex`, which avoids common dev 502s.
 */
import { type NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function upstreamOrigin(): string | null {
  if (process.env.DISABLE_V1_REWRITE === "1") return null;
  return (process.env.AI_DEV_API_ORIGIN ?? "http://127.0.0.1:3000").replace(/\/$/, "");
}

/** Retry once with 127.0.0.1 when URL used `localhost` — avoids common dev 502 on Windows. */
async function fetchUpstream(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (first) {
    const alt = url.replace(/:\/\/localhost(?=[:/])/i, "://127.0.0.1");
    if (alt === url) {
      throw first;
    }
    try {
      return await fetch(alt, init);
    } catch {
      throw first;
    }
  }
}

function hopByHopHeader(name: string): boolean {
  const h = name.toLowerCase();
  return (
    h === "connection" ||
    h === "keep-alive" ||
    h === "proxy-authenticate" ||
    h === "proxy-authorization" ||
    h === "te" ||
    h === "trailers" ||
    h === "transfer-encoding" ||
    h === "upgrade" ||
    h === "host"
  );
}

function buildForwardHeaders(req: NextRequest): Headers {
  const out = new Headers();
  req.headers.forEach((value, key) => {
    if (!hopByHopHeader(key) && key.toLowerCase() !== "content-length") {
      out.set(key, value);
    }
  });
  return out;
}

/** Prefer `params.path`; if missing (edge cases with optional catch-all), derive from the URL. */
function resolvePathSegments(
  req: NextRequest,
  fromParams: string[] | undefined,
): string[] {
  if (fromParams && fromParams.length > 0) {
    return fromParams;
  }
  const pathname = req.nextUrl.pathname.replace(/\/$/, "") || "/";
  // Match `/v1`, `/v1/foo`, and `/v1/foo/bar` — do not require a trailing slash after `v1`.
  if (pathname === "/v1") {
    return [];
  }
  const prefix = "/v1/";
  if (!pathname.startsWith(prefix)) {
    return [];
  }
  const rest = pathname.slice(prefix.length);
  return rest ? rest.split("/").filter(Boolean) : [];
}

async function proxyRequest(req: NextRequest, segments: string[] | undefined) {
  const origin = upstreamOrigin();
  if (!origin) {
    return NextResponse.json(
      {
        message:
          "API proxy is disabled (DISABLE_V1_REWRITE=1). Set NEXT_PUBLIC_API_URL to your Nest base (including /v1).",
      },
      { status: 503 },
    );
  }

  const seg = resolvePathSegments(req, segments);
  const tail = seg.length ? `/${seg.join("/")}` : "";
  const upstreamUrl = `${origin}/v1${tail}${req.nextUrl.search}`;

  const method = req.method;
  const headers = buildForwardHeaders(req);
  const hasBody = method !== "GET" && method !== "HEAD";

  const init: RequestInit = {
    method,
    headers,
    redirect: "manual",
  };

  if (hasBody) {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 0) {
      init.body = buf;
    }
  }

  try {
    const upstream = await fetchUpstream(upstreamUrl, init);
    const resHeaders = new Headers(upstream.headers);
    // Node.js fetch auto-decompresses gzip/br bodies but may keep Content-Encoding in the
    // headers object. Forwarding a decoded body with Content-Encoding: gzip causes
    // ERR_CONTENT_DECODING_FAILED in the browser ("Failed to fetch" in JS).
    resHeaders.delete("content-encoding");
    resHeaders.delete("content-length"); // stale after decompression; let browser re-measure
    return new NextResponse(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: resHeaders,
    });
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        message: `Cannot reach Nest at ${origin} (also tried 127.0.0.1 if the URL used localhost). Start the API in ai/ on the same port, or set AI_DEV_API_ORIGIN to the exact origin (e.g. http://127.0.0.1:3010). (${detail})`,
      },
      { status: 502 },
    );
  }
}

type RouteCtx = { params: Promise<{ path?: string[] }> };

async function safeProxy(
  req: NextRequest,
  ctx: RouteCtx,
): Promise<NextResponse> {
  try {
    const { path } = await ctx.params;
    return await proxyRequest(req, path);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { message: `v1 proxy failed before upstream fetch: ${detail}` },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}

export async function POST(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}

export async function PUT(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}

export async function HEAD(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}

export async function OPTIONS(req: NextRequest, ctx: RouteCtx) {
  return safeProxy(req, ctx);
}
