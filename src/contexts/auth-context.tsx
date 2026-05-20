"use client";

import type { User } from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type AuthState = {
  user: User | null;
  loading: boolean;
  /** Set when Firebase fails to initialize or auth never becomes ready (see AuthGuard / login). */
  authInitError: string | null;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, displayName: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

const AUTH_READY_MS = 18_000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authInitError, setAuthInitError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | undefined;
    const safetyTimer = window.setTimeout(() => {
      if (cancelled) return;
      setAuthInitError((prev) =>
        prev ??
        "Sign-in is taking too long. Check your network, Firebase project, and NEXT_PUBLIC_* variables in .env.",
      );
      setLoading(false);
    }, AUTH_READY_MS);

    void (async () => {
      try {
        const [{ onAuthStateChanged, getAuth }, { getFirebaseApp }] =
          await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
        if (cancelled) return;
        const auth = getAuth(getFirebaseApp());
        unsub = onAuthStateChanged(auth, (u) => {
          if (cancelled) return;
          window.clearTimeout(safetyTimer);
          setAuthInitError(null);
          setUser(u);
          setLoading(false);
          // Set/clear a lightweight presence cookie so Next.js middleware can
          // redirect unauthenticated visitors from protected paths.
          if (u) {
            document.cookie = "echosoul_authed=1; path=/; SameSite=Lax; max-age=86400";
          } else {
            document.cookie = "echosoul_authed=; path=/; SameSite=Lax; max-age=0";
          }
        });
      } catch (e) {
        if (cancelled) return;
        window.clearTimeout(safetyTimer);
        const message =
          e instanceof Error ? e.message : "Firebase authentication failed to start.";
        console.error("[auth]", e);
        setAuthInitError(message);
        setUser(null);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
      unsub?.();
    };
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    const [{ signInWithEmailAndPassword, getAuth }, { getFirebaseApp }] =
      await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
    const auth = getAuth(getFirebaseApp());
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpEmail = useCallback(async (email: string, password: string, displayName: string) => {
    const [
      { createUserWithEmailAndPassword, sendEmailVerification, updateProfile, getAuth },
      { getFirebaseApp },
    ] = await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
    const auth = getAuth(getFirebaseApp());
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName });
    await sendEmailVerification(user);
  }, []);

  const signInGoogle = useCallback(async () => {
    const [{ GoogleAuthProvider, signInWithPopup, getAuth }, { getFirebaseApp }] =
      await Promise.all([import("firebase/auth"), import("@/lib/firebase")]);
    const auth = getAuth(getFirebaseApp());
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const logout = useCallback(async () => {
    const [{ signOut, getAuth }, { getFirebaseApp }] = await Promise.all([
      import("firebase/auth"),
      import("@/lib/firebase"),
    ]);
    const auth = getAuth(getFirebaseApp());
    await signOut(auth);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      authInitError,
      signInEmail,
      signUpEmail,
      signInGoogle,
      logout,
    }),
    [user, loading, authInitError, signInEmail, signUpEmail, signInGoogle, logout],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
