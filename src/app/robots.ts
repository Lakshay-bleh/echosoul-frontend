import type { MetadataRoute } from "next";

/** Stops crawlers and devtools from requesting `/robots.txt` and getting a 404. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
  };
}
