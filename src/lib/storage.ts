/**
 * Cloudinary unsigned upload utility.
 * Uploads directly from the browser to Cloudinary and returns the secure_url
 * (https://res.cloudinary.com/...). No API secret needed on the client —
 * uses an unsigned upload preset configured in the Cloudinary dashboard.
 *
 * Env vars required (Vercel + local .env):
 *   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME    e.g. dj3meveut
 *   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET e.g. echosoul_unsigned
 */

function cloudName(): string {
  const v = (process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "").trim();
  if (!v) throw new Error("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is not set.");
  return v;
}

function uploadPreset(): string {
  const v = (process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "").trim();
  if (!v) throw new Error("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET is not set.");
  return v;
}

export type CloudinaryUploadResult = {
  secure_url: string;
  public_id: string;
  resource_type: string;
  format: string;
  bytes: number;
  width?: number;
  height?: number;
};

export async function uploadToStorage(
  file: File,
  folder = "echosoul/media",
): Promise<string> {
  const cloud = cloudName();
  const preset = uploadPreset();

  const resourceType = file.type.startsWith("video/")
    ? "video"
    : file.type.startsWith("audio/")
      ? "video" // Cloudinary uses "video" resource_type for audio too
      : file.type.startsWith("image/")
        ? "image"
        : "raw"; // Use raw uploads for documents and other non-image assets

  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", preset);
  form.append("folder", folder);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloud}/${resourceType}/upload`,
    { method: "POST", body: form },
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `Upload failed (${res.status})`);
  }

  const data = await res.json() as CloudinaryUploadResult;
  return data.secure_url;
}
