/**
 * Next.js edge middleware.
 *
 * Auth gating: reads the `echosoul_authed` cookie (set client-side on sign-in) to
 * redirect unauthenticated visitors away from protected paths. Firebase ID tokens
 * are not verifiable at the edge; real RBAC enforcement happens in the backend.
 * Role-level UI gates are handled by RoleGuard components inside each page.
 *
 * Route rules:
 *   /admin/*          → must be authed, redirects to /login if not
 *   /community        → 301 redirect to /communities (legacy)
 */
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/admin", "/dashboard", "/chat", "/personas", "/memories", "/journal", "/settings"];
const AUTH_COOKIE = "echosoul_authed";

function isAuthed(request: NextRequest): boolean {
  return request.cookies.has(AUTH_COOKIE);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Legacy redirect.
  if (pathname === "/community" || pathname === "/community/") {
    const url = request.nextUrl.clone();
    url.pathname = "/communities";
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 301);
  }

  // Redirect unauthenticated users away from protected routes.
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (isProtected && !isAuthed(request)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl, 302);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/community",
    "/community/",
    "/admin/:path*",
    "/dashboard/:path*",
    "/chat/:path*",
    "/personas/:path*",
    "/memories/:path*",
    "/journal/:path*",
    "/settings/:path*",
  ],
};
