import type { MetadataRoute } from "next";

/** Web app manifest — avoids some clients requesting `/manifest.webmanifest` and getting a 404. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Emotion",
    short_name: "Emotion",
    description: "Warm conversations with the people you cherish.",
    start_url: "/dashboard",
    display: "browser",
    background_color: "#0c0a12",
    theme_color: "#0c0a12",
  };
}
