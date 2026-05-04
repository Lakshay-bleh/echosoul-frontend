/**
 * Pick a stable image URL from a memory for workspace wallpapers (dashboard / chat).
 */
import type { UserMemoryType } from "@/types/api";

export function memoryWallpaperImageUrl(m: {
  type: UserMemoryType;
  media?: { url: string; mimeType: string; thumbnailUrl: string | null } | null;
}): string | null {
  const media = m.media;
  if (!media?.url) return null;
  const mime = (media.mimeType ?? "").toLowerCase();
  if (
    m.type === "IMAGE" ||
    m.type === "SCREENSHOT" ||
    mime.startsWith("image/")
  ) {
    return media.url;
  }
  if (mime.startsWith("video/") && media.thumbnailUrl) {
    return media.thumbnailUrl;
  }
  return null;
}

export type WallpaperTarget = "dashboard" | "chat" | "both";

export function wallpaperPreferencesPayload(
  url: string,
  target: WallpaperTarget,
): Record<string, string> {
  const body: Record<string, string> = {};
  if (target === "dashboard" || target === "both") {
    body.wallpaperDashboardUrl = url;
  }
  if (target === "chat" || target === "both") {
    body.wallpaperChatUrl = url;
  }
  return body;
}
