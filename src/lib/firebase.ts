/**
 * Firebase Web App singleton (firebase/app only). Auth is loaded via dynamic
 * import("firebase/auth") so SSR / Node does not evaluate browser auth persistence.
 *
 * Read each NEXT_PUBLIC_* with a direct `process.env.FOO` property access so Next.js
 * can inline values into the client bundle. Dynamic `process.env[name]` is often
 * left undefined in the browser even when .env is correct.
 */
import { type FirebaseApp, getApps, initializeApp } from "firebase/app";

function requirePublic(name: string, v: string | undefined): string {
  const t = v?.trim();
  if (!t) {
    throw new Error(`Missing ${name} for Firebase client.`);
  }
  return t;
}

let app: FirebaseApp | undefined;

export function getFirebaseApp(): FirebaseApp {
  if (typeof window === "undefined") {
    throw new Error("Firebase client is only available in the browser.");
  }
  if (app) return app;
  if (getApps().length) {
    app = getApps()[0]!;
    return app;
  }
  app = initializeApp({
    apiKey: requirePublic(
      "NEXT_PUBLIC_FIREBASE_API_KEY",
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    ),
    authDomain: requirePublic(
      "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    ),
    projectId: requirePublic(
      "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    ),
    storageBucket: requirePublic(
      "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    ),
    messagingSenderId: requirePublic(
      "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    ),
    appId: requirePublic(
      "NEXT_PUBLIC_FIREBASE_APP_ID",
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    ),
  });
  return app;
}
