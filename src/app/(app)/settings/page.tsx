"use client";

/**
 * Settings — six sections in a single column, anchor-jump nav on the left (desktop).
 * All forms use --es-* tokens. No emojis. Functionality preserved end-to-end.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { UpgradeButton } from "@/components/pricing/upgrade-button";
import { SettingsSpotifySection } from "@/components/settings/settings-spotify-section";
import { TrustStrip, PREMIUM_SOFT_PITCH } from "@/components/trust-strip";
import {
  focusGuardianDefaults,
  focusGuardianStorageKeys,
} from "@/components/focus-guardian";
import { apiJson } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { useAuth } from "@/contexts/auth-context";
import type { SettingsOverview, UsageSummary } from "@/types/api";

type SectionKey =
  | "profile"
  | "personality"
  | "appearance"
  | "spotify"
  | "wellbeing"
  | "privacy"
  | "notifications"
  | "usage"
  | "billing"
  | "legal";

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "profile", label: "Profile" },
  { key: "personality", label: "EchoSoul personality" },
  { key: "appearance", label: "Appearance & wallpaper" },
  { key: "spotify", label: "Spotify" },
  { key: "wellbeing", label: "Wellbeing & focus" },
  { key: "privacy", label: "Privacy & data" },
  { key: "notifications", label: "Notifications" },
  { key: "usage", label: "Usage & limits" },
  { key: "billing", label: "Billing" },
  { key: "legal", label: "Legal & trust" },
];

function SectionCard({
  id,
  title,
  hint,
  children,
}: {
  id: SectionKey;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-6">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
        {title}
      </p>
      {hint ? <p className="mt-1.5 max-w-2xl text-sm text-[var(--es-text-soft)]">{hint}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
      {label}
      <div className="mt-2 font-normal normal-case tracking-normal">{children}</div>
    </label>
  );
}

const inputCls =
  "w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition";


function isValidImageUrl(url: string): boolean {
  if (!url.trim()) return true; // empty is OK (means "clear")
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function WallpaperPicker({
  value,
  onChange,
  saveOnUpload,
}: {
  value: string;
  onChange: (v: string) => void;
  saveOnUpload?: (url: string) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState(value);

  // Keep local url draft in sync when parent value changes (e.g. on first load)
  const [synced, setSynced] = useState(false);
  if (!synced && value !== urlDraft) {
    setUrlDraft(value);
    setSynced(true);
  }

  function handleUrlInput(raw: string) {
    setUrlDraft(raw);
    if (!raw.trim()) {
      setError(null);
      onChange("");
      return;
    }
    if (!isValidImageUrl(raw)) {
      setError("URL must start with https:// or http://");
      return;
    }
    setError(null);
    onChange(raw.trim());
  }

  return (
    <div className="space-y-3">
      {value && isValidImageUrl(value) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value}
          alt="Wallpaper preview"
          className="h-28 w-full rounded-2xl border border-[var(--es-border)] object-cover"
          onError={() => setError("Could not load image from that URL.")}
        />
      ) : (
        <div className="grid h-28 w-full place-items-center rounded-2xl border border-dashed border-[var(--es-border)] bg-[var(--es-bg-2)] text-xs text-[var(--es-text-soft)]">
          No image selected
        </div>
      )}
      {/* Manual URL input */}
      <input
        type="url"
        value={urlDraft}
        onChange={(e) => handleUrlInput(e.target.value)}
        placeholder="https://example.com/image.jpg"
        className="w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2.5 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-faint)] focus:border-[var(--es-border-accent)]"
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text-soft)] transition hover:border-[var(--es-accent-border)]">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setError(null);
              setBusy(true);
              try {
                const m = await uploadFile(f, "image");
                if (!isValidImageUrl(m.url)) { setError("Uploaded URL is not http/https."); return; }
                setUrlDraft(m.url);
                onChange(m.url);
                if (saveOnUpload) await saveOnUpload(m.url);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed");
              } finally {
                setBusy(false);
              }
            }}
          />
          {busy ? "Uploading…" : value ? "Replace image" : "Choose image from PC"}
        </label>
        {value ? (
          <button
            type="button"
            onClick={() => { onChange(""); setUrlDraft(""); setError(null); }}
            className="rounded-full border border-[var(--es-border)] px-4 py-2 text-sm text-[var(--es-text-soft)] hover:border-[var(--es-accent-border)]"
          >
            Clear
          </button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();
  const router = useRouter();
  const hydrated = useRef(false);
  const [upgradedBanner, setUpgradedBanner] = useState(false);
  // Account deletion flow state
  const [deleteStep, setDeleteStep] = useState<"idle" | "confirm" | "typing">("idle");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    setUpgradedBanner(q.get("upgraded") === "1");
  }, []);

  const settingsQuery = useQuery({
    queryKey: ["settings", uid],
    queryFn: () => apiJson<SettingsOverview>("/settings", { method: "GET" }),
    enabled: !!uid,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const usageQuery = useQuery({
    queryKey: ["usage-summary", uid],
    queryFn: () => apiJson<UsageSummary>("/usage/summary", { method: "GET" }),
    enabled: !!uid,
    staleTime: 90_000,
    refetchOnWindowFocus: false,
  });

  const [empathy, setEmpathy] = useState(50);
  const [warmth, setWarmth] = useState(50);
  const [recall, setRecall] = useState(50);
  const [learn, setLearn] = useState(true);
  const [email, setEmail] = useState(true);
  const [reminder, setReminder] = useState(false);
  const [daily, setDaily] = useState(false);
  const [profileDisplayName, setProfileDisplayName] = useState("");
  const [profileUsername, setProfileUsername] = useState("");
  const [profileBio, setProfileBio] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [photoUploadBusy, setPhotoUploadBusy] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [appearanceOverlay, setAppearanceOverlay] = useState(52);
  const [appearancePattern, setAppearancePattern] = useState<string>("none");
  const [wallpaperDashDraft, setWallpaperDashDraft] = useState("");
  const [wallpaperChatDraft, setWallpaperChatDraft] = useState("");

  // Focus guardian (digital wellness) — localStorage-backed
  const [focusEnabled, setFocusEnabled] = useState<boolean>(focusGuardianDefaults.enabled);
  const [focusThreshold, setFocusThreshold] = useState<number>(focusGuardianDefaults.thresholdMin);
  const [focusBreak, setFocusBreak] = useState<number>(focusGuardianDefaults.breakMin);
  const [focusSaved, setFocusSaved] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const e = window.localStorage.getItem(focusGuardianStorageKeys.enabled);
    if (e != null) setFocusEnabled(e === "1");
    const t = Number(window.localStorage.getItem(focusGuardianStorageKeys.thresholdMin));
    if (Number.isFinite(t) && t > 0) setFocusThreshold(t);
    const b = Number(window.localStorage.getItem(focusGuardianStorageKeys.breakMin));
    if (Number.isFinite(b) && b > 0) setFocusBreak(b);
  }, []);

  function saveFocusGuardian() {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(focusGuardianStorageKeys.enabled, focusEnabled ? "1" : "0");
    window.localStorage.setItem(focusGuardianStorageKeys.thresholdMin, String(focusThreshold));
    window.localStorage.setItem(focusGuardianStorageKeys.breakMin, String(focusBreak));
    // Tell the FocusGuardian component (and other tabs) to pick up the change
    try {
      window.dispatchEvent(new StorageEvent("storage", { key: focusGuardianStorageKeys.enabled }));
      window.dispatchEvent(new StorageEvent("storage", { key: focusGuardianStorageKeys.thresholdMin }));
      window.dispatchEvent(new StorageEvent("storage", { key: focusGuardianStorageKeys.breakMin }));
    } catch {
      /* ignore */
    }
    setFocusSaved(true);
    setTimeout(() => setFocusSaved(false), 2200);
  }

  const data = settingsQuery.data;

  useEffect(() => {
    if (!data?.preferences || hydrated.current) return;
    hydrated.current = true;
    const p = data.preferences;
    setEmpathy(p.empathyLevel);
    setWarmth(p.responseWarmth);
    setRecall(p.memoryRecallIntensity);
    setLearn(p.allowLearnFromChats);
    setEmail(p.emailNotif);
    setReminder(p.reminderNotif);
    setDaily(p.dailyCheckIn);
  }, [data]);
  useEffect(() => {
    if (!data?.profile) return;
    setProfileDisplayName(data.profile.displayName ?? "");
    setProfileUsername(data.profile.username ?? "");
    setProfileBio(data.profile.bio ?? "");
    // Prefer the value from the backend profile; fall back to Firebase photoURL
    setProfilePhotoUrl(data.profile.photoURL ?? user?.photoURL ?? "");
  }, [data?.profile, user?.photoURL]);
  useEffect(() => {
    const p = data?.preferences;
    if (!p) return;
    setAppearanceOverlay(typeof p.appearanceOverlay === "number" ? p.appearanceOverlay : 52);
    setAppearancePattern(p.appearancePattern?.trim() || "none");
    setWallpaperDashDraft(p.wallpaperDashboardUrl ?? "");
    setWallpaperChatDraft(p.wallpaperChatUrl ?? "");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.preferences?.updatedAt]);

  const saveMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiJson<SettingsOverview["preferences"]>("/settings/preferences", {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["settings", uid] }),
  });

  /** Self-service account deletion — soft-deletes, then signs out and redirects. */
  const deleteAccountMut = useMutation({
    mutationFn: () => apiJson<{ id: string }>("/users/me", { method: "DELETE" }),
    onSuccess: async () => {
      try {
        await logout();
      } catch { /* ignore */ }
      router.replace("/");
    },
  });
  const profileMut = useMutation({
    mutationFn: async (body: { displayName?: string; username?: string; bio?: string; photoURL?: string }) => {
      // 1. Update backend user record
      const result = await apiJson<{ id: string; displayName: string | null; username: string | null; bio: string | null }>(
        "/users/me",
        { method: "PATCH", body: JSON.stringify(body) },
      );
      // 2. Mirror displayName + photoURL onto Firebase Auth profile so it shows everywhere
      if (body.displayName !== undefined || body.photoURL !== undefined) {
        try {
          const [{ updateProfile, getAuth }, { getFirebaseApp }] = await Promise.all([
            import("firebase/auth"),
            import("@/lib/firebase"),
          ]);
          const auth = getAuth(getFirebaseApp());
          if (auth.currentUser) {
            await updateProfile(auth.currentUser, {
              ...(body.displayName !== undefined && { displayName: body.displayName }),
              ...(body.photoURL !== undefined && { photoURL: body.photoURL || null }),
            });
          }
        } catch {
          // Firebase update failure is non-fatal; backend is source of truth
        }
      }
      return result;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["settings", uid] }),
  });

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      {/* Side nav (desktop only) */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
          Navigation
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          {SECTIONS.map((s) => (
            <li key={s.key}>
              <a
                href={`#${s.key}`}
                className="block rounded-full px-4 py-2 text-[var(--es-text-soft)] transition hover:border hover:border-violet-500/40 hover:text-[var(--es-text)]"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </aside>

      <div className="space-y-5">
        {/* Page header */}
        <header className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-6">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
            Account
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--es-text)]">
            Settings
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--es-text-soft)]">
            Profile basics live with your account; tuning shapes how EchoSoul speaks back.
          </p>
          <TrustStrip compact className="mt-4 max-w-3xl" />
        </header>

        {upgradedBanner ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-5 py-4 text-sm text-emerald-100/95">
            <p className="font-semibold text-emerald-50">You&apos;re on Premium now.</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
              Limits refresh on your next request — open the dashboard or start a chat.
            </p>
          </div>
        ) : null}

        {settingsQuery.isLoading ? (
          <div className="h-40 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
        ) : null}

        {settingsQuery.isError ? (
          <div className="rounded-2xl border border-rose-500/25 bg-rose-950/25 p-5 text-sm text-rose-100/95">
            <p className="font-semibold text-rose-50">Could not load settings</p>
            <p className="mt-1 text-xs">
              {settingsQuery.error instanceof Error ? settingsQuery.error.message : "Unknown error"}
            </p>
            <button
              type="button"
              onClick={() => void settingsQuery.refetch()}
              className="mt-3 rounded-full border border-[var(--es-border)] px-4 py-2 text-xs font-medium text-[var(--es-text-soft)] hover:border-violet-500/40"
            >
              Try again
            </button>
          </div>
        ) : null}

        {data ? (
          <>
            {/* Profile */}
            <SectionCard id="profile" title="Profile" hint="Email comes from your sign-in provider and cannot be changed here.">
              <div className="space-y-5">
                {/* Avatar row */}
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0">
                    {profilePhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profilePhotoUrl}
                        alt="Profile photo"
                        className="h-full w-full rounded-full border border-[var(--es-border)] object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-full border border-[var(--es-border)] bg-[var(--es-accent)]/15 text-xl font-semibold text-[var(--es-accent)]">
                        {(profileDisplayName || data.profile.email || "?")[0]?.toUpperCase()}
                      </div>
                    )}
                    {photoUploadBusy && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                        <svg className="h-5 w-5 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text-soft)] transition hover:border-[var(--es-border-accent)] hover:text-[var(--es-text)]">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={photoUploadBusy}
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          setPhotoUploadBusy(true);
                          setPhotoUploadError(null);
                          try {
                            const media = await uploadFile(f, "image");
                            setProfilePhotoUrl(media.url);
                          } catch (err) {
                            setPhotoUploadError(err instanceof Error ? err.message : "Upload failed");
                          } finally {
                            setPhotoUploadBusy(false);
                          }
                        }}
                      />
                      {photoUploadBusy ? "Uploading…" : "Change photo"}
                    </label>
                    {profilePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setProfilePhotoUrl("")}
                        className="mt-1.5 block text-xs text-[var(--es-text-muted)] transition hover:text-[var(--es-text-soft)]"
                      >
                        Remove photo
                      </button>
                    )}
                    {photoUploadError && (
                      <p className="mt-1.5 text-xs text-rose-300">{photoUploadError}</p>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[var(--es-text-soft)]">
                  Email{" "}
                  <span className="font-medium text-[var(--es-text)]">{data.profile.email ?? "—"}</span>
                </p>
                <Field label="Display name">
                  <input
                    value={profileDisplayName}
                    onChange={(e) => setProfileDisplayName(e.target.value)}
                    className={inputCls}
                    maxLength={120}
                  />
                </Field>
                <Field label="Username">
                  <input
                    value={profileUsername}
                    onChange={(e) => setProfileUsername(e.target.value)}
                    className={inputCls}
                    maxLength={64}
                  />
                </Field>
                <Field label="Bio">
                  <textarea
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    rows={3}
                    className="w-full resize-y rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                    maxLength={2000}
                  />
                </Field>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={profileMut.isPending}
                    onClick={() =>
                      void profileMut.mutateAsync({
                        displayName: profileDisplayName,
                        username: profileUsername,
                        bio: profileBio,
                        photoURL: profilePhotoUrl,
                      })
                    }
                    className="rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
                  >
                    {profileMut.isPending ? "Saving…" : "Save profile"}
                  </button>
                  {profileMut.isSuccess && !profileMut.isPending && (
                    <p className="text-xs text-emerald-400">Saved!</p>
                  )}
                  {profileMut.isError ? (
                    <p className="text-xs text-amber-200/95">
                      {profileMut.error instanceof Error
                        ? profileMut.error.message
                        : "Could not save profile."}
                    </p>
                  ) : null}
                </div>
              </div>
            </SectionCard>

            {/* Personality */}
            <SectionCard
              id="personality"
              title="EchoSoul personality"
              hint="Sliders shape tone and recall, persona-by-persona overrides still apply."
            >
              <div className="space-y-5">
                {[
                  { v: empathy, set: setEmpathy, label: "Empathy" },
                  { v: warmth, set: setWarmth, label: "Response warmth" },
                  { v: recall, set: setRecall, label: "Memory recall intensity" },
                ].map((row) => (
                  <Field key={row.label} label={`${row.label}  (${row.v})`}>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={row.v}
                      onChange={(e) => row.set(Number(e.target.value))}
                      className="w-full accent-[var(--es-brand-2)]"
                    />
                  </Field>
                ))}
                <button
                  type="button"
                  disabled={saveMut.isPending}
                  onClick={() =>
                    void saveMut.mutateAsync({
                      empathyLevel: empathy,
                      responseWarmth: warmth,
                      memoryRecallIntensity: recall,
                    })
                  }
                  className="rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
                >
                  {saveMut.isPending ? "Saving…" : "Save personality"}
                </button>
              </div>
            </SectionCard>

            {/* Appearance */}
            <SectionCard
              id="appearance"
              title="Appearance & wallpaper"
              hint="Use a memory's Set as wallpaper action, or paste HTTPS URLs."
            >
              <div className="space-y-5">
                <Field label="Home wallpaper image">
                  <WallpaperPicker
                    value={wallpaperDashDraft}
                    onChange={setWallpaperDashDraft}
                    saveOnUpload={(url) => saveMut.mutateAsync({ wallpaperDashboardUrl: url })}
                  />
                </Field>
                <Field label="Chat wallpaper image (optional)">
                  <WallpaperPicker
                    value={wallpaperChatDraft}
                    onChange={setWallpaperChatDraft}
                    saveOnUpload={(url) => saveMut.mutateAsync({ wallpaperChatUrl: url })}
                  />
                </Field>
                <Field label={`Readability scrim (${appearanceOverlay}%)`}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={appearanceOverlay}
                    onChange={(e) => setAppearanceOverlay(Number(e.target.value))}
                    className="w-full accent-[var(--es-brand-2)]"
                  />
                </Field>
                <Field label="Decoration layer">
                  <select
                    value={appearancePattern}
                    onChange={(e) => setAppearancePattern(e.target.value)}
                    className="max-w-xs rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                  >
                    <option value="none">None</option>
                    <option value="dots">Soft dots</option>
                    <option value="grid">Light grid</option>
                    <option value="constellation">Constellation</option>
                  </select>
                </Field>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saveMut.isPending}
                    onClick={() => {
                      const dash = wallpaperDashDraft.trim();
                      const chat = wallpaperChatDraft.trim();
                      if ((dash && !isValidImageUrl(dash)) || (chat && !isValidImageUrl(chat))) {
                        alert("Wallpaper URLs must start with https:// or http://");
                        return;
                      }
                      void saveMut.mutateAsync({ wallpaperDashboardUrl: dash, wallpaperChatUrl: chat });
                    }}
                    className="rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
                  >
                    Save wallpapers
                  </button>
                  <button
                    type="button"
                    disabled={saveMut.isPending}
                    onClick={() =>
                      void saveMut.mutateAsync({ wallpaperDashboardUrl: "", wallpaperChatUrl: "" })
                    }
                    className="rounded-full border border-[var(--es-border)] px-4 py-2 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40 disabled:opacity-40"
                  >
                    Clear both
                  </button>
                  <button
                    type="button"
                    disabled={saveMut.isPending}
                    onClick={() =>
                      void saveMut.mutateAsync({ appearanceOverlay, appearancePattern })
                    }
                    className="rounded-full border border-[var(--es-border)] px-4 py-2 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40 disabled:opacity-40"
                  >
                    Save scrim & decoration
                  </button>
                </div>
              </div>
            </SectionCard>

            {/* Spotify */}
            <div
              id="spotify"
              className="scroll-mt-24 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-6"
            >
              <SettingsSpotifySection />
            </div>

            {/* Wellbeing — Focus Guardian (auto-pause for long sessions) */}
            <SectionCard
              id="wellbeing"
              title="Wellbeing & focus"
              hint="EchoSoul gently nudges you to take a break after long continuous sessions. You stay in control."
            >
              <div className="space-y-5">
                <label className="flex cursor-pointer items-center gap-3 text-sm text-[var(--es-text-soft)]">
                  <input
                    type="checkbox"
                    checked={focusEnabled}
                    onChange={(e) => setFocusEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--es-border)] bg-[var(--es-bg-2)] accent-[var(--es-brand-2)]"
                  />
                  <span>
                    <span className="font-semibold text-[var(--es-text)]">Enable auto-pause reminders</span>
                    <span className="ml-2 text-xs text-[var(--es-text-faint)]">recommended</span>
                  </span>
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={`Show reminder after ${focusThreshold} min`}>
                    <input
                      type="range"
                      min={20}
                      max={180}
                      step={5}
                      value={focusThreshold}
                      onChange={(e) => setFocusThreshold(Number(e.target.value))}
                      disabled={!focusEnabled}
                      className="w-full accent-[var(--es-accent)] disabled:opacity-40"
                    />
                  </Field>
                  <Field label={`Suggested break length: ${focusBreak} min`}>
                    <input
                      type="range"
                      min={2}
                      max={30}
                      step={1}
                      value={focusBreak}
                      onChange={(e) => setFocusBreak(Number(e.target.value))}
                      disabled={!focusEnabled}
                      className="w-full accent-[var(--es-accent)] disabled:opacity-40"
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={saveFocusGuardian}
                    className="rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
                  >
                    Save wellbeing settings
                  </button>
                  {focusSaved ? (
                    <span className="text-xs font-semibold text-emerald-300">Saved!</span>
                  ) : null}
                </div>

                <p className="text-xs leading-relaxed text-[var(--es-text-faint)]">
                  The timer resets after 5 minutes of inactivity or when you switch
                  away from the tab — long-running tabs in the background won&apos;t trigger nudges.
                </p>
              </div>
            </SectionCard>

            {/* Privacy & data — expanded */}
            <SectionCard
              id="privacy"
              title="Privacy & data"
              hint="What we store, how we use it, and how to take it back. Your data stays yours."
            >
              <div className="space-y-6">
                {/* What we store */}
                <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                    What stays in your account
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--es-text-soft)]">
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-accent)]" />
                      <span><strong className="text-[var(--es-text)]">Chats and personas</strong> — encrypted at rest, scoped to your user id</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-accent)]" />
                      <span><strong className="text-[var(--es-text)]">Memories and journal entries</strong> — visible only to you</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-accent)]" />
                      <span><strong className="text-[var(--es-text)]">Wellbeing signals</strong> — mood transitions, derived locally and stored with your consent</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-accent)]" />
                      <span><strong className="text-[var(--es-text)]">Spotify connection</strong> — opt-in, revocable anytime in the Spotify section</span>
                    </li>
                  </ul>
                </div>

                {/* What we don't do */}
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-300/80">
                    What we never do
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-[var(--es-text-soft)]">
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                      Sell or share your conversations with advertisers
                    </li>
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                      Use your chats to train base models without your explicit opt-in below
                    </li>
                    <li className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                      Build advertising profiles from your wellbeing data
                    </li>
                  </ul>
                </div>

                {/* Learn from chats toggle */}
                <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                    Product improvements
                  </p>
                  <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-[var(--es-text-soft)]">
                    <input
                      type="checkbox"
                      checked={learn}
                      onChange={(e) => setLearn(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-[var(--es-border)] bg-[var(--es-bg-2)] accent-[var(--es-brand-2)]"
                    />
                    <span>
                      <span className="font-semibold text-[var(--es-text)]">Allow learning from chats</span>
                      <span className="mt-0.5 block text-xs text-[var(--es-text-faint)]">
                        Helps us improve persona responses. Off by default for new accounts. You can change this anytime.
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={saveMut.isPending}
                    onClick={() => void saveMut.mutateAsync({ allowLearnFromChats: learn })}
                    className="mt-4 rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
                  >
                    {saveMut.isPending ? "Saving…" : "Save preference"}
                  </button>
                </div>

                {/* Your controls */}
                <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                    Your controls
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <Link
                      href="/memories"
                      className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-4 transition hover:border-violet-500/40"
                    >
                      <p className="text-sm font-semibold text-[var(--es-text)]">Review memories</p>
                      <p className="mt-1 text-xs text-[var(--es-text-soft)]">
                        See and delete anything stored about you.
                      </p>
                    </Link>
                    <Link
                      href="/chat"
                      className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-4 transition hover:border-violet-500/40"
                    >
                      <p className="text-sm font-semibold text-[var(--es-text)]">Manage conversations</p>
                      <p className="mt-1 text-xs text-[var(--es-text-soft)]">
                        Pin, archive, or delete any thread.
                      </p>
                    </Link>
                  </div>
                  {/* ── Danger zone: Delete account ─────────────────── */}
                  <div className="mt-6 rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-400">
                      Danger zone
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">
                      Permanently delete your account and all associated data — personas,
                      memories, journal entries, and conversations. This action enters a{" "}
                      <strong className="text-[var(--es-text)]">30-day grace period</strong>{" "}
                      after which everything is permanently removed. You cannot undo this.
                    </p>

                    {deleteStep === "idle" ? (
                      <button
                        type="button"
                        onClick={() => setDeleteStep("confirm")}
                        className="mt-4 rounded-full border border-rose-500/40 px-5 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15"
                      >
                        Delete my account
                      </button>
                    ) : deleteStep === "confirm" ? (
                      <div className="mt-4 space-y-3">
                        <p className="text-sm font-semibold text-rose-300">
                          Are you sure? This cannot be undone.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setDeleteStep("typing")}
                            className="rounded-full bg-rose-600/90 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
                          >
                            Yes, I want to delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteStep("idle")}
                            className="rounded-full border border-[var(--es-border)] px-5 py-2.5 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        <p className="text-sm text-rose-300">
                          Type <strong>DELETE</strong> to confirm permanent deletion:
                        </p>
                        <input
                          value={deleteConfirmText}
                          onChange={(e) => setDeleteConfirmText(e.target.value)}
                          placeholder="DELETE"
                          className="w-full max-w-xs rounded-xl border border-rose-500/40 bg-[var(--es-bg-2)] px-4 py-2.5 text-sm font-mono text-[var(--es-text)] outline-none focus:border-rose-400/70 focus:ring-2 focus:ring-rose-500/20"
                        />
                        {deleteAccountMut.isError ? (
                          <p className="text-xs text-rose-300">
                            {deleteAccountMut.error instanceof Error
                              ? deleteAccountMut.error.message
                              : "Deletion failed. Please try again or email privacy@echosoul.app."}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={deleteConfirmText !== "DELETE" || deleteAccountMut.isPending}
                            onClick={() => void deleteAccountMut.mutateAsync()}
                            className="rounded-full bg-rose-600/90 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {deleteAccountMut.isPending ? "Deleting…" : "Delete permanently"}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setDeleteStep("idle"); setDeleteConfirmText(""); }}
                            className="rounded-full border border-[var(--es-border)] px-5 py-2.5 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Notifications */}
            <SectionCard id="notifications" title="Notifications">
              <div className="space-y-3">
                {[
                  { v: email, set: setEmail, label: "Email" },
                  { v: reminder, set: setReminder, label: "Reminders" },
                  { v: daily, set: setDaily, label: "Daily check-in" },
                ].map((row) => (
                  <label key={row.label} className="flex cursor-pointer items-center gap-3 text-sm text-[var(--es-text-soft)]">
                    <input
                      type="checkbox"
                      checked={row.v}
                      onChange={(e) => row.set(e.target.checked)}
                      className="h-4 w-4 rounded border-[var(--es-border)] bg-[var(--es-bg-2)] accent-[var(--es-brand-2)]"
                    />
                    {row.label}
                  </label>
                ))}
              </div>
              <button
                type="button"
                disabled={saveMut.isPending}
                onClick={() =>
                  void saveMut.mutateAsync({
                    emailNotif: email,
                    reminderNotif: reminder,
                    dailyCheckIn: daily,
                  })
                }
                className="mt-5 rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-40"
              >
                Save notifications
              </button>
            </SectionCard>

            {/* Usage */}
            <SectionCard id="usage" title="Usage & limits">
              {usageQuery.isLoading ? (
                <div className="h-24 animate-pulse rounded-xl bg-white/5" />
              ) : usageQuery.data ? (
                <dl className="space-y-3 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
                    <dt className="text-[var(--es-text-soft)]">Messages today</dt>
                    <dd className="font-semibold text-[var(--es-text)]">
                      {usageQuery.data.messagesToday}
                      {usageQuery.data.messagesLimit != null
                        ? ` / ${usageQuery.data.messagesLimit}`
                        : ""}
                      {usageQuery.data.isPremium ? (
                        <span className="ml-2 text-xs font-normal text-emerald-300/90">Premium</span>
                      ) : null}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
                    <dt className="text-[var(--es-text-soft)]">Saved memories</dt>
                    <dd className="font-semibold text-[var(--es-text)]">
                      {usageQuery.data.memoriesCount}
                      {usageQuery.data.memoriesLimit != null
                        ? ` / ${usageQuery.data.memoriesLimit}`
                        : ""}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-[var(--es-text-soft)]">
                  Could not load usage. Try again in a moment.
                </p>
              )}
              {usageQuery.data && !usageQuery.data.isPremium ? (
                <p className="mt-4 text-xs leading-relaxed text-rose-200/85">
                  {PREMIUM_SOFT_PITCH}{" "}
                  <UpgradeButton className="font-semibold text-rose-300 underline-offset-2 hover:underline">
                    View pricing
                  </UpgradeButton>
                  .
                </p>
              ) : (
                <p className="mt-4 text-xs leading-relaxed text-[var(--es-text-soft)]">
                  Free tier: 20 messages/day, 20 memories. Premium unlocks unlimited chat and deeper
                  model routing.
                </p>
              )}
            </SectionCard>

            {/* Billing */}
            <SectionCard id="billing" title="Billing">
              <p className="text-sm text-[var(--es-text-soft)]">
                Plan{" "}
                <span className="font-semibold text-[var(--es-text)]">{data.billing.plan}</span> ·
                Status{" "}
                <span className="font-semibold text-[var(--es-text)]">{data.billing.status}</span>
              </p>
              <UpgradeButton className="mt-4 inline-flex rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90">
                Plans &amp; pricing
              </UpgradeButton>
              <p className="mt-3 text-xs text-[var(--es-text-soft)]">
                Invoice history will appear here when paid plans launch.
              </p>
            </SectionCard>

            {/* Legal & Trust */}
            <SectionCard
              id="legal"
              title="Legal & Trust"
              hint="Our commitments to you — how we handle your data, how our AI works, and how we keep the platform safe."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    href: "/privacy",
                    title: "Privacy Policy",
                    desc: "What we store, why, and how to request deletion.",
                  },
                  {
                    href: "/ai-ethics",
                    title: "AI Ethics",
                    desc: "Our principles for responsible, safe AI in emotional contexts.",
                  },
                  {
                    href: "/security",
                    title: "Security",
                    desc: "Encryption, auth, infrastructure controls, and responsible disclosure.",
                  },
                  {
                    href: "/terms",
                    title: "Terms of Service",
                    desc: "Rules, rights, and obligations for using EchoSoul.",
                  },
                ].map((card) => (
                  <Link
                    key={card.href}
                    href={card.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-violet-500/40 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--es-text)]">{card.title}</p>
                      <svg
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--es-text-faint)] transition group-hover:text-violet-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                      </svg>
                    </div>
                    <p className="mt-1 text-xs text-[var(--es-text-soft)]">{card.desc}</p>
                  </Link>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[var(--es-text-faint)]">
                Questions about privacy or data? Email{" "}
                <a
                  href="mailto:privacy@echosoul.app"
                  className="font-semibold text-[var(--es-accent-hover)] hover:underline"
                >
                  privacy@echosoul.app
                </a>{" "}
                — we respond within 14 days.
              </p>
            </SectionCard>
          </>
        ) : null}
      </div>
    </div>
  );
}
