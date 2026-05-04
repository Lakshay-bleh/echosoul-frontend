/**
 * Generic file uploader. Reads the chosen file as a data URL and persists it via
 * POST /v1/media/complete. Returns the saved Media row (including a public-ish url).
 *
 * Same shape as `uploadMemoryAttachment` in memory-media.ts but generic — used by
 * settings (wallpapers), community composer (post media), and anywhere we need a
 * "pick a file from your PC" → URL transformation.
 *
 * Hard limit: 10 MB. Swap to presigned PUT later if you outgrow that.
 */
import { apiJson } from "@/lib/api";
import type { ApiMediaType } from "@/types/api";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error ?? new Error("File read failed"));
    r.readAsDataURL(file);
  });
}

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
  opts?: { maxBytes?: number },
): Promise<UploadedMedia> {
  const max = opts?.maxBytes ?? MAX_FILE_BYTES;
  if (file.size > max) {
    throw new Error(
      `File too large — limit is ${Math.floor(max / (1024 * 1024))} MB for this flow.`,
    );
  }
  const dataUrl = await readFileAsDataUrl(file);
  const mediaType = inferMediaType(file, hint);
  return apiJson<UploadedMedia>("/media/complete", {
    method: "POST",
    body: JSON.stringify({
      url: dataUrl,
      mimeType: file.type || "application/octet-stream",
      mediaType,
      bytes: file.size,
    }),
  });
}
