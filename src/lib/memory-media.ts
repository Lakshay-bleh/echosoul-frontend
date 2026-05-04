/**
 * Upload helpers for product memories: POST /v1/media/complete with base64 data URLs
 * (works without external blob storage; swap for presigned PUT when wired).
 */
import { apiJson } from "@/lib/api";
import type { ApiMediaType, MemoryMedia, UserMemoryType } from "@/types/api";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function memoryTypeExpectsAttachment(type: UserMemoryType): boolean {
  return (
    type === "IMAGE" ||
    type === "VIDEO" ||
    type === "AUDIO" ||
    type === "SCREENSHOT" ||
    type === "IMPORTED_CHAT"
  );
}

export function acceptForMemoryType(type: UserMemoryType): string {
  switch (type) {
    case "IMAGE":
    case "SCREENSHOT":
      return "image/*";
    case "VIDEO":
      return "video/*";
    case "AUDIO":
      return "audio/*";
    case "IMPORTED_CHAT":
      return "image/*,.txt,.json,.md,.csv,application/json,text/plain";
    default:
      return "*/*";
  }
}

function inferMediaType(file: File, memoryType: UserMemoryType): ApiMediaType {
  const mime = file.type;
  if (mime.startsWith("video/")) return "VIDEO";
  if (mime.startsWith("audio/")) return "AUDIO";
  if (mime.startsWith("image/")) return "IMAGE";
  if (memoryType === "IMPORTED_CHAT") return "DOCUMENT";
  return "IMAGE";
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error ?? new Error("File read failed"));
    r.readAsDataURL(file);
  });
}

/** Registers uploaded bytes as a Media row; returns the persisted record (includes id). */
export async function uploadMemoryAttachment(
  file: File,
  memoryType: UserMemoryType,
): Promise<MemoryMedia> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(
      `File is too large (max ${Math.floor(MAX_FILE_BYTES / (1024 * 1024))} MB for this flow).`,
    );
  }
  const dataUrl = await readFileAsDataUrl(file);
  const mediaType = inferMediaType(file, memoryType);
  return apiJson<MemoryMedia>("/media/complete", {
    method: "POST",
    body: JSON.stringify({
      url: dataUrl,
      mimeType: file.type || "application/octet-stream",
      mediaType,
      bytes: file.size,
    }),
  });
}
