/**
 * Edge redirects that must use exact HTTP status codes. Next.js `next.config` redirects use
 * 307/308 — some clients and caches expect 301 for permanent path moves.
 */
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/community" || pathname === "/community/") {
    const url = request.nextUrl.clone();
    url.pathname = "/communities";
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/community", "/community/"],
};
