import type { NextConfig } from "next";

/**
 * Same-origin `/v1/*` is proxied by `src/app/v1/[[...path]]/route.ts` (server fetch to Nest).
 * Set `AI_DEV_API_ORIGIN` when Nest is not at http://localhost:3000. Opt out of the proxy with
 * `DISABLE_V1_REWRITE=1` and set `NEXT_PUBLIC_API_URL` for direct browser → API calls.
 * `/` is handled by `src/app/page.tsx` (redirect to `/dashboard`).
 *
 * Dev: always use `npm run dev` (never raw `next dev`) — `scripts/run-dev.cjs` frees port 3001 and
 * wipes `.next` + caches with Windows-friendly retries so server chunks (e.g. `./548.js`) cannot go stale.
 * Production `npm run build` runs `clean` first. Avoid switching webpack vs `--turbo` without a full stop
 * and another `npm run dev`. Use `npm run start` so an incomplete `next build` cannot boot as a 500.
 */

/** `/community` → `/communities` is an HTTP 301 in `src/middleware.ts` (next.config redirects cannot emit 301). */
const nextConfig: NextConfig = {
  output: process.env.NEXT_BUILD_STANDALONE === "1" ? "standalone" : undefined,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;
