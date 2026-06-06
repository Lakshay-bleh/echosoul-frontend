"use client";

/**
 * Settings — sidebar tab navigation with six panels.
 * All forms use --es-* tokens. Functionality preserved end-to-end.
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

type TabKey =
  | "profile"
  | "voice"
  | "notifications"
  | "privacy"
  | "plan"
  | "danger";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "profile", label: "Profile", icon: "👤" },
  { key: "voice", label: "Voice", icon: "🎙" },
  { key: "notifications", label: "Notifications", icon: "🔔" },
  { key: "privacy", label: "Privacy", icon: "🔒" },
  { key: "plan", label: "Plan", icon: "💳" },
  { key: "danger", label: "Danger", icon: "⚠️" },
];

const inputCls =
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition";

function isValidImageUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm text-[var(--es-text)]">{label}</span>
        {description ? (
          <span className="text-xs text-[var(--es-text-muted)]">{description}</span>
        ) : null}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div className="h-6 w-11 rounded-full border border-[var(--es-border)] bg-white/10 transition-colors peer-checked:border-violet-500/50 peer-checked:bg-violet-500/70 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500/40" />
        <div className="pointer-events-none absolute left-1 h-4 w-4 rounded-full bg-white/60 shadow transition-transform peer-checked:translate-x-5 peer-checked:bg-white" />
      </span>
    </label>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();
  const router = useRouter();
  const hydrated = useRef(false);

  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [upgradedBanner, setUpgradedBanner] = useState(false);

  // Account deletion flow state
  const [deleteStep, setDeleteStep] = useState<"idle" | "confirm" | "typing">("idle");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    setUpgradedBanner(q.get("upgraded") === "1");
  }, []);

  // ── Queries ────────────────────────────────────────────────────────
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

  // ── Local state (preferences) ──────────────────────────────────────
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
    try {
      window.dispatchEvent(new StorageEvent("storage", { key: focusGuardianStorageKeys.enabled }));
      window.dispatchEvent(new StorageEvent("storage", { key: focusGuardianStorageKeys.thresholdMin }));
      window.dispatchEvent(new StorageEvent("storage", { key: focusGuardianStorageKeys.breakMin }));
    } catch { /* ignore */ }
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

  // ── Mutations ──────────────────────────────────────────────────────
  const saveMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiJson<SettingsOverview["preferences"]>("/settings/preferences", {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["settings", uid] }),
  });

  const deleteAccountMut = useMutation({
    mutationFn: () => apiJson<{ id: string }>("/users/me", { method: "DELETE" }),
    onSuccess: async () => {
      try { await logout(); } catch { /* ignore */ }
      router.replace("/");
    },
  });

  const profileMut = useMutation({
    mutationFn: async (body: { displayName?: string; username?: string; bio?: string; photoURL?: string }) => {
      const result = await apiJson<{ id: string; displayName: string | null; username: string | null; bio: string | null }>(
        "/users/me",
        { method: "PATCH", body: JSON.stringify(body) },
      );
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
        } catch { /* Firebase update failure is non-fatal */ }
      }
      return result;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["settings", uid] }),
  });

  // ── Render helpers ─────────────────────────────────────────────────
  function TabButton({ tab }: { tab: typeof TABS[number] }) {
    const active = activeTab === tab.key;
    return (
      <button
        type="button"
        onClick={() => setActiveTab(tab.key)}
        className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-left w-full transition ${
          active
            ? "bg-violet-500/15 text-violet-300 font-medium"
            : "text-[var(--es-text-muted)] hover:bg-white/5"
        }`}
      >
        <span role="img" aria-hidden>{tab.icon}</span>
        {tab.label}
      </button>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      {/* Page header */}
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">Account</p>
        <h1 className="es-text-gradient text-3xl font-bold">Settings</h1>
      </div>

      {upgradedBanner ? (
        <div className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-5 py-4 text-sm text-emerald-100/95">
          <p className="font-semibold text-emerald-50">You&apos;re on Premium now.</p>
          <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
            Limits refresh on your next request — open the dashboard or start a chat.
          </p>
        </div>
      ) : null}

      {/* Mobile horizontal chips */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`shrink-0 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === tab.key
                ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)]"
            }`}
          >
            <span role="img" aria-hidden>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="flex gap-6 mt-2 md:mt-0">
        {/* Sidebar (desktop) */}
        <aside className="hidden md:block shrink-0 w-[200px]">
          <nav className="sticky top-24 space-y-0.5 rounded-2xl border border-[var(--es-border)] bg-[var(--es-bg-2)]/60 p-2 backdrop-blur-sm">
            {TABS.map((tab) => (
              <TabButton key={tab.key} tab={tab} />
            ))}
          </nav>
        </aside>

        {/* Panel content */}
        <main className="min-w-0 flex-1">
          {settingsQuery.isLoading ? (
            <div className="h-48 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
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

          {/* ── Profile ──────────────────────────────────────── */}
          {activeTab === "profile" && data ? (
            <div className="es-card rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Profile</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">Your public-facing identity on EchoSoul.</p>
                <TrustStrip compact className="mt-3" />
              </div>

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

              {/* Email (read-only) */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-2">
                  Email (read-only)
                </label>
                <div className="rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)]/50 px-4 py-3 text-sm text-[var(--es-text-muted)]">
                  {data.profile.email ?? "—"}
                </div>
              </div>

              {/* Display name */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-2">
                  Display name
                </label>
                <input
                  value={profileDisplayName}
                  onChange={(e) => setProfileDisplayName(e.target.value)}
                  className={inputCls}
                  maxLength={120}
                  placeholder="How others see you"
                />
              </div>

              {/* Username */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-2">
                  Username
                </label>
                <input
                  value={profileUsername}
                  onChange={(e) => setProfileUsername(e.target.value)}
                  className={inputCls}
                  maxLength={64}
                  placeholder="@yourhandle"
                />
              </div>

              {/* Bio */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-2">
                  Bio
                </label>
                <textarea
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  rows={3}
                  className="w-full resize-y rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-3 text-sm text-[var(--es-text)] outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
                  maxLength={2000}
                  placeholder="A short intro about yourself…"
                />
              </div>

              {/* Avatar URL input */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-2">
                  Avatar URL (optional)
                </label>
                <input
                  type="url"
                  value={profilePhotoUrl}
                  onChange={(e) => setProfilePhotoUrl(e.target.value)}
                  className={inputCls}
                  placeholder="https://example.com/photo.jpg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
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
                  className="es-btn-brand px-5 py-2.5 text-sm"
                >
                  {profileMut.isPending ? "Saving…" : "Save profile"}
                </button>
                {profileMut.isSuccess && !profileMut.isPending && (
                  <p className="text-xs text-emerald-400">Saved!</p>
                )}
                {profileMut.isError ? (
                  <p className="text-xs text-amber-200/95">
                    {profileMut.error instanceof Error ? profileMut.error.message : "Could not save profile."}
                  </p>
                ) : null}
              </div>

              {/* Personality sliders */}
              <div className="border-t border-[var(--es-border)] pt-5 mt-2 space-y-4">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                  EchoSoul personality
                </p>
                {[
                  { v: empathy, set: setEmpathy, label: "Empathy" },
                  { v: warmth, set: setWarmth, label: "Response warmth" },
                  { v: recall, set: setRecall, label: "Memory recall intensity" },
                ].map((row) => (
                  <div key={row.label}>
                    <label className="block text-xs text-[var(--es-text-soft)] mb-1.5">
                      {row.label} <span className="text-[var(--es-text-muted)]">({row.v})</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={row.v}
                      onChange={(e) => row.set(Number(e.target.value))}
                      className="w-full accent-[var(--es-brand-2)]"
                    />
                  </div>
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
                  className="es-btn-brand px-5 py-2.5 text-sm"
                >
                  {saveMut.isPending ? "Saving…" : "Save personality"}
                </button>
              </div>

              {/* Appearance */}
              <div className="border-t border-[var(--es-border)] pt-5 mt-2 space-y-4">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">
                  Appearance & wallpaper
                </p>
                <div>
                  <label className="block text-xs text-[var(--es-text-soft)] mb-2">
                    Readability scrim ({appearanceOverlay}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={appearanceOverlay}
                    onChange={(e) => setAppearanceOverlay(Number(e.target.value))}
                    className="w-full accent-[var(--es-brand-2)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--es-text-soft)] mb-2">Decoration layer</label>
                  <select
                    value={appearancePattern}
                    onChange={(e) => setAppearancePattern(e.target.value)}
                    className="rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2.5 text-sm text-[var(--es-text)] outline-none transition focus:border-violet-500/60"
                  >
                    <option value="none">None</option>
                    <option value="dots">Soft dots</option>
                    <option value="grid">Light grid</option>
                    <option value="constellation">Constellation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--es-text-soft)] mb-2">Home wallpaper URL</label>
                  <input
                    type="url"
                    value={wallpaperDashDraft}
                    onChange={(e) => setWallpaperDashDraft(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--es-text-soft)] mb-2">Chat wallpaper URL (optional)</label>
                  <input
                    type="url"
                    value={wallpaperChatDraft}
                    onChange={(e) => setWallpaperChatDraft(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className={inputCls}
                  />
                </div>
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
                    className="es-btn-brand px-5 py-2.5 text-sm"
                  >
                    Save wallpapers
                  </button>
                  <button
                    type="button"
                    disabled={saveMut.isPending}
                    onClick={() => void saveMut.mutateAsync({ appearanceOverlay, appearancePattern })}
                    className="es-btn-ghost px-4 py-2 text-sm"
                  >
                    Save scrim & decoration
                  </button>
                  <button
                    type="button"
                    disabled={saveMut.isPending}
                    onClick={() => void saveMut.mutateAsync({ wallpaperDashboardUrl: "", wallpaperChatUrl: "" })}
                    className="es-btn-ghost px-4 py-2 text-sm"
                  >
                    Clear both
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* ── Voice ────────────────────────────────────────── */}
          {activeTab === "voice" && (
            <div className="es-card rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Voice</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">
                  Voice is configured per-persona inside the Voice Studio. Each persona has its own voice, tone, and speaking style.
                </p>
              </div>

              <Link
                href="/personas"
                className="es-btn-brand inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                Open Voice Studio
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                  <path d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </Link>

              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Your personas</p>
                {[
                  { name: "Default Persona", voice: "Configure in Voice Studio" },
                ].map((p) => (
                  <div key={p.name} className="flex items-center justify-between rounded-xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[var(--es-text)]">{p.name}</p>
                      <p className="text-xs text-[var(--es-text-muted)]">{p.voice}</p>
                    </div>
                    <Link
                      href="/personas"
                      className="rounded-full border border-[var(--es-border)] px-3 py-1 text-xs text-[var(--es-text-soft)] transition hover:border-violet-500/40 hover:text-violet-300"
                    >
                      Configure
                    </Link>
                  </div>
                ))}
              </div>

              {/* Spotify */}
              <div className="border-t border-[var(--es-border)] pt-5">
                <SettingsSpotifySection />
              </div>
            </div>
          )}

          {/* ── Notifications ─────────────────────────────────── */}
          {activeTab === "notifications" && (
            <div className="es-card rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Notifications</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">Choose what you hear from EchoSoul.</p>
              </div>

              <div className="space-y-2">
                <ToggleRow
                  label="Email notifications"
                  description="Receive important updates and summaries via email."
                  checked={email}
                  onChange={setEmail}
                />
                <ToggleRow
                  label="Reminders"
                  description="Gentle nudges for journaling or check-ins you've scheduled."
                  checked={reminder}
                  onChange={setReminder}
                />
                <ToggleRow
                  label="Daily check-in"
                  description="A short morning prompt to set your intention for the day."
                  checked={daily}
                  onChange={setDaily}
                />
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
                className="es-btn-brand px-5 py-2.5 text-sm"
              >
                {saveMut.isPending ? "Saving…" : "Save notifications"}
              </button>
              {saveMut.isSuccess && !saveMut.isPending && (
                <p className="text-xs text-emerald-400">Saved!</p>
              )}
            </div>
          )}

          {/* ── Privacy ───────────────────────────────────────── */}
          {activeTab === "privacy" && (
            <div className="es-card rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Privacy & data</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">What we store, how we use it, and how to take it back. Your data stays yours.</p>
              </div>

              {/* What we store */}
              <div className="rounded-xl border border-[var(--es-border)] bg-white/[0.02] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">What stays in your account</p>
                <ul className="mt-3 space-y-2 text-sm text-[var(--es-text-soft)]">
                  {[
                    ["Chats and personas", "encrypted at rest, scoped to your user id"],
                    ["Memories and journal entries", "visible only to you"],
                    ["Wellbeing signals", "mood transitions, derived locally and stored with your consent"],
                    ["Spotify connection", "opt-in, revocable anytime in the Voice tab"],
                  ].map(([title, desc]) => (
                    <li key={title} className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-accent)]" />
                      <span><strong className="text-[var(--es-text)]">{title}</strong> — {desc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* What we never do */}
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-300/80">What we never do</p>
                <ul className="mt-3 space-y-2 text-sm text-[var(--es-text-soft)]">
                  {[
                    "Sell or share your conversations with advertisers",
                    "Use your chats to train base models without your explicit opt-in below",
                    "Build advertising profiles from your wellbeing data",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Allow learning toggle */}
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-3">Product improvements</p>
                <ToggleRow
                  label="Allow learning from chats"
                  description="Helps us improve persona responses. Off by default for new accounts."
                  checked={learn}
                  onChange={setLearn}
                />
                <button
                  type="button"
                  disabled={saveMut.isPending}
                  onClick={() => void saveMut.mutateAsync({ allowLearnFromChats: learn })}
                  className="mt-3 es-btn-brand px-5 py-2.5 text-sm"
                >
                  {saveMut.isPending ? "Saving…" : "Save preference"}
                </button>
              </div>

              {/* Wellbeing focus guardian */}
              <div className="border-t border-[var(--es-border)] pt-5 space-y-4">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Wellbeing & focus</p>
                <ToggleRow
                  label="Enable auto-pause reminders"
                  description="EchoSoul gently nudges you to take a break after long sessions."
                  checked={focusEnabled}
                  onChange={setFocusEnabled}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-[var(--es-text-soft)] mb-1.5">
                      Show reminder after {focusThreshold} min
                    </label>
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
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--es-text-soft)] mb-1.5">
                      Suggested break length: {focusBreak} min
                    </label>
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
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={saveFocusGuardian}
                    className="es-btn-brand px-5 py-2.5 text-sm"
                  >
                    Save wellbeing settings
                  </button>
                  {focusSaved ? (
                    <span className="text-xs font-semibold text-emerald-300">Saved!</span>
                  ) : null}
                </div>
                <p className="text-xs leading-relaxed text-[var(--es-text-faint)]">
                  The timer resets after 5 minutes of inactivity or when you switch away from the tab.
                </p>
              </div>

              {/* Your controls */}
              <div className="border-t border-[var(--es-border)] pt-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-3">Your controls</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/memories"
                    className="rounded-xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-violet-500/40"
                  >
                    <p className="text-sm font-semibold text-[var(--es-text)]">Review memories</p>
                    <p className="mt-1 text-xs text-[var(--es-text-soft)]">See and delete anything stored about you.</p>
                  </Link>
                  <Link
                    href="/chat"
                    className="rounded-xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-violet-500/40"
                  >
                    <p className="text-sm font-semibold text-[var(--es-text)]">Manage conversations</p>
                    <p className="mt-1 text-xs text-[var(--es-text-soft)]">Pin, archive, or delete any thread.</p>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* ── Plan ─────────────────────────────────────────── */}
          {activeTab === "plan" && (
            <div className="es-card rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Plan & billing</p>
                <p className="mt-1 text-sm text-[var(--es-text-soft)]">Your current subscription and usage limits.</p>
              </div>

              {data ? (
                <>
                  {/* Current plan badge */}
                  <div className="flex items-center gap-4 rounded-xl border border-[var(--es-border)] bg-white/[0.02] p-5">
                    <div className="flex-1">
                      <p className="text-xs text-[var(--es-text-muted)] mb-1">Current plan</p>
                      <div className="flex items-center gap-2">
                        <p className="text-2xl font-bold text-[var(--es-text)]">{data.billing.plan}</p>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          data.billing.plan === "FREE"
                            ? "border-[var(--es-border)] bg-white/5 text-[var(--es-text-muted)]"
                            : "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                        }`}>
                          {data.billing.status}
                        </span>
                      </div>
                    </div>
                    {data.billing.plan === "FREE" ? (
                      <UpgradeButton className="es-btn-brand px-5 py-2.5 text-sm">
                        Upgrade
                      </UpgradeButton>
                    ) : null}
                  </div>

                  {/* Usage */}
                  {usageQuery.data ? (
                    <div className="space-y-2">
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Usage</p>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
                        <span className="text-sm text-[var(--es-text-soft)]">Messages today</span>
                        <span className="font-semibold text-[var(--es-text)]">
                          {usageQuery.data.messagesToday}
                          {usageQuery.data.messagesLimit != null ? ` / ${usageQuery.data.messagesLimit}` : ""}
                          {usageQuery.data.isPremium ? (
                            <span className="ml-2 text-xs font-normal text-emerald-300/90">Premium</span>
                          ) : null}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-[var(--es-border)] bg-white/[0.02] px-4 py-3">
                        <span className="text-sm text-[var(--es-text-soft)]">Saved memories</span>
                        <span className="font-semibold text-[var(--es-text)]">
                          {usageQuery.data.memoriesCount}
                          {usageQuery.data.memoriesLimit != null ? ` / ${usageQuery.data.memoriesLimit}` : ""}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  {!usageQuery.data?.isPremium ? (
                    <p className="text-xs leading-relaxed text-rose-200/85">
                      {PREMIUM_SOFT_PITCH}{" "}
                      <UpgradeButton className="font-semibold text-rose-300 underline-offset-2 hover:underline">
                        View pricing
                      </UpgradeButton>
                      .
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-[var(--es-text-soft)]">
                      Free tier: 20 messages/day, 20 memories. Premium unlocks unlimited chat and deeper model routing.
                    </p>
                  )}

                  <UpgradeButton className="es-btn-ghost px-5 py-2.5 text-sm inline-flex">
                    Plans &amp; pricing
                  </UpgradeButton>
                  <p className="text-xs text-[var(--es-text-soft)]">Invoice history will appear here when paid plans launch.</p>
                </>
              ) : settingsQuery.isLoading ? (
                <div className="h-32 animate-pulse rounded-xl bg-white/5" />
              ) : null}

              {/* Legal links */}
              <div className="border-t border-[var(--es-border)] pt-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)] mb-3">Legal & trust</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { href: "/privacy", title: "Privacy Policy", desc: "What we store, why, and how to request deletion." },
                    { href: "/ai-ethics", title: "AI Ethics", desc: "Our principles for responsible, safe AI in emotional contexts." },
                    { href: "/security", title: "Security", desc: "Encryption, auth, infrastructure controls." },
                    { href: "/terms", title: "Terms of Service", desc: "Rules, rights, and obligations." },
                  ].map((card) => (
                    <Link
                      key={card.href}
                      href={card.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-violet-500/40"
                    >
                      <p className="text-sm font-semibold text-[var(--es-text)]">{card.title}</p>
                      <p className="mt-1 text-xs text-[var(--es-text-soft)]">{card.desc}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Danger Zone ───────────────────────────────────── */}
          {activeTab === "danger" && (
            <div className="space-y-4">
              <div className="es-card rounded-2xl p-6">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--es-text-faint)]">Danger zone</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">
                  Actions in this section are irreversible or have long-lasting effects. Proceed with care.
                </p>
              </div>

              <div className="rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] p-6">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-400">Delete account</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">
                  Permanently delete your account and all associated data — personas, memories, journal entries, and conversations.
                  This action enters a{" "}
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
                    <p className="text-sm font-semibold text-rose-300">Are you sure? This cannot be undone.</p>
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
                        onClick={() => {
                          setDeleteStep("idle");
                          setDeleteConfirmText("");
                          deleteAccountMut.reset();
                        }}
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
                        onClick={() => {
                          setDeleteStep("idle");
                          setDeleteConfirmText("");
                          deleteAccountMut.reset();
                        }}
                        className="rounded-full border border-[var(--es-border)] px-5 py-2.5 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
