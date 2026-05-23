import type { MetadataRoute } from "next";

function siteBase(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
  return "http://localhost:3001";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteBase();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/sign-up`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/dashboard`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/chat`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/memories`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/journal`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/personas`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/visual`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/wellbeing`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/settings`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];
}
