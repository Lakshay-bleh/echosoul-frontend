import type { MetadataRoute } from "next";

function siteBase(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
  return "http://localhost:3001";
}

/** Minimal sitemap so `/sitemap.xml` is not a 404 for crawlers and devtools. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteBase();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/dashboard`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
  ];
}
