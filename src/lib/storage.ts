/**
 * Firebase Storage upload utility.
 * Uploads a file to Firebase Storage under users/{uid}/media/{uuid}/{filename}
 * and returns the public download URL (https://firebasestorage.googleapis.com/…).
 *
 * This replaces base64 data-URL storage — the returned URL passes http(s) validation
 * on the backend and can be stored directly in the DB.
 */
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getFirebaseApp } from "@/lib/firebase";

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function uploadToStorage(
  file: File,
  folder = "media",
): Promise<string> {
  const app = getFirebaseApp();
  const auth = getAuth(app);
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in — cannot upload file.");

  const storage = getStorage(app);
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `users/${user.uid}/${folder}/${uid()}.${ext}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, { contentType: file.type || "application/octet-stream" });
  return getDownloadURL(storageRef);
}
