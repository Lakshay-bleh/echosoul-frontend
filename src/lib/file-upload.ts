/**
 * Generic file uploader. Uploads to Firebase Storage → gets an https:// URL →
 * creates a Media DB record via POST /v1/media/complete.
 *
 * Returns the saved Media row (including the public Firebase Storage URL).
 * Used by settings (wallpapers), community composer, personas, and anywhere
 * a "pick a file from your PC → URL" transformation is needed.
 *
 * Hard limit: 50 MB.
 */
import { apiJson } from "@/lib/api";
import { uploadToStorage } from "@/lib/storage";
import type { ApiMediaType } from "@/types/api";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export type UploadedMedia = {
  id: string;
  url: string;
  mimeType: string;
  mediaType: ApiMediaType;
  thumbnailUrl: string | null;
};

export type UploadKind = "image" | "video" | "audio" | "any";

export const ACCEPT_MAP: Record<UploadKind, string> = {
  image: "image/*",
  video: "video/*",
  audio: "audio/*",
  any: "*/*",
};

function inferMediaType(file: File, hint?: UploadKind): ApiMediaType {
  const m = file.type;
  if (m.startsWith("video/")) return "VIDEO";
  if (m.startsWith("audio/")) return "AUDIO";
  if (m.startsWith("image/")) return "IMAGE";
  if (hint === "image") return "IMAGE";
  if (hint === "video") return "VIDEO";
  if (hint === "audio") return "AUDIO";
  return "DOCUMENT";
}

export async function uploadFile(
  file: File,
  hint?: UploadKind,
  opts?: { maxBytes?: number; folder?: string },
): Promise<UploadedMedia> {
  const max = opts?.maxBytes ?? MAX_FILE_BYTES;
  if (file.size > max) {
    throw new Error(`File too large — limit is ${Math.floor(max / (1024 * 1024))} MB.`);
  }

  const url = await uploadToStorage(file, opts?.folder ?? "media");
  const mediaType = inferMediaType(file, hint);

  return apiJson<UploadedMedia>("/media/complete", {
    method: "POST",
    body: JSON.stringify({
      url,
      mimeType: file.type || "application/octet-stream",
      mediaType,
      bytes: file.size,
    }),
  });
}
