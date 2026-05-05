"use client";

/**
 * Settings — six sections in a single column, anchor-jump nav on the left (desktop).
 * All forms use --es-* tokens. No emojis. Functionality preserved end-to-end.
 */
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { SettingsSpotifySection } from "@/components/settings/settings-spotify-section";
import { TrustStrip, PREMIUM_SOFT_PITCH } from "@/components/trust-strip";
import { apiJson } from "@/lib/api";
import { uploadFile } from "@/lib/file-upload";
import { useAuth } from "@/contexts/auth-context";
import type { SettingsOverview, UsageSummary } from "@/types/api";

type SectionKey =
  | "profile"
  | "personality"
  | "appearance"
  | "spotify"
  | "privacy"
  | "notifications"
  | "usage"
  | "billing";

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "profile", label: "Profile" },
  { key: "personality", label: "EchoSoul personality" },
  { key: "appearance", label: "Appearance & wallpaper" },
  { key: "spotify", label: "Spotify" },
  { key: "privacy", label: "Privacy & data" },
  { key: "notifications", label: "Notifications" },
  { key: "usage", label: "Usage & limits" },
  { key: "billing", label: "Billing" },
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
    <section id={id} className="es-card-strong scroll-mt-24 rounded-2xl p-5 sm:p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
        {title}
      </p>
      {hint ? <p className="mt-1 max-w-2xl text-xs text-[var(--es-text-muted)]">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--es-text-muted)]">
      {label}
      <div className="mt-1.5 font-normal normal-case tracking-normal">{children}</div>
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-[var(--es-border)] bg-[var(--es-bg-2)] px-3 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]";


function WallpaperPicker({
  value,
  onChange,
  inputCls,
  saveOnUpload,
}: {
  value: string;
  onChange: (v: string) => void;
  inputCls: string;
  saveOnUpload?: (url: string) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value}
          alt="Wallpaper preview"
          className="h-28 w-full rounded-xl border border-[var(--es-border)] object-cover"
        />
      ) : (
        <div className={`grid h-28 w-full place-items-center rounded-xl border border-dashed border-[var(--es-border)] bg-[var(--es-bg-2)] text-xs text-[var(--es-text-muted)]`}>
          No image selected
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${inputCls} flex w-auto cursor-pointer items-center gap-2 px-3 py-1.5 text-xs font-medium`}>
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
            onClick={() => onChange("")}
            className="es-btn-ghost rounded-full px-3 py-1.5 text-xs font-medium"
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
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();
  const hydrated = useRef(false);
  const [upgradedBanner, setUpgradedBanner] = useState(false);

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
  const [appearanceOverlay, setAppearanceOverlay] = useState(52);
  const [appearancePattern, setAppearancePattern] = useState<string>("none");
  const [wallpaperDashDraft, setWallpaperDashDraft] = useState("");
  const [wallpaperChatDraft, setWallpaperChatDraft] = useState("");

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
  }, [data?.profile]);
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
  const profileMut = useMutation({
    mutationFn: (body: { displayName?: string; username?: string; bio?: string }) =>
      apiJson<{ id: string; displayName: string | null; username: string | null; bio: string | null }>(
        "/users/me",
        { method: "PATCH", body: JSON.stringify(body) },
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["settings", uid] }),
  });

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      {/* Side nav (desktop only) */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
          Settings
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          {SECTIONS.map((s) => (
            <li key={s.key}>
              <a
                href={`#${s.key}`}
                className="block rounded-lg px-3 py-1.5 text-[var(--es-text-soft)] hover:bg-white/5 hover:text-[var(--es-text)]"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </aside>

      <div className="space-y-5">
        <header>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--es-text-muted)]">
            ACCOUNT
          </p>
          <h1 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Settings
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--es-text-soft)]">
            Profile basics live with your account; tuning shapes how EchoSoul speaks back.
          </p>
          <TrustStrip compact className="mt-4 max-w-3xl" />
        </header>

        {upgradedBanner ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-sm text-emerald-100/95">
            <p className="font-semibold text-emerald-50">You&apos;re on Premium now.</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
              Limits refresh on your next request — open the dashboard or start a chat.
            </p>
          </div>
        ) : null}

        {settingsQuery.isLoading ? <div className="es-card h-40 animate-pulse rounded-2xl" /> : null}
        {settingsQuery.isError ? (
          <div className="rounded-2xl border border-rose-500/25 bg-rose-950/25 p-4 text-sm text-rose-100/95">
            <p className="font-semibold text-rose-50">Could not load settings</p>
            <p className="mt-1 text-xs">
              {settingsQuery.error instanceof Error ? settingsQuery.error.message : "Unknown error"}
            </p>
            <button
              type="button"
              onClick={() => void settingsQuery.refetch()}
              className="es-btn-ghost mt-3 rounded-full px-4 py-1.5 text-xs font-medium"
            >
              Try again
            </button>
          </div>
        ) : null}

        {data ? (
          <>
            <SectionCard id="profile" title="Profile" hint="Email comes from your sign-in provider.">
              <div className="space-y-4">
                <p className="text-xs text-[var(--es-text-muted)]">
                  Email <span className="text-[var(--es-text-soft)]">{data.profile.email ?? "—"}</span>
                </p>
                <Field label="Display name">
                  <input value={profileDisplayName} onChange={(e) => setProfileDisplayName(e.target.value)} className={inputCls} maxLength={120} />
                </Field>
                <Field label="Username">
                  <input value={profileUsername} onChange={(e) => setProfileUsername(e.target.value)} className={inputCls} maxLength={64} />
                </Field>
                <Field label="Bio">
                  <textarea value={profileBio} onChange={(e) => setProfileBio(e.target.value)} rows={3} className={`${inputCls} resize-y`} maxLength={2000} />
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={profileMut.isPending}
                    onClick={() => void profileMut.mutateAsync({ displayName: profileDisplayName, username: profileUsername, bio: profileBio })}
                    className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40">
                    {profileMut.isPending ? "Saving…" : "Save profile"}
                  </button>
                  {profileMut.isError ? (
                    <p className="text-xs text-amber-200/95">
                      {profileMut.error instanceof Error ? profileMut.error.message : "Could not save profile."}
                    </p>
                  ) : null}
                </div>
              </div>
            </SectionCard>

            <SectionCard id="personality" title="EchoSoul personality" hint="Sliders shape tone and recall, persona-by-persona overrides still apply.">
              <div className="space-y-5">
                {[
                  { v: empathy,  set: setEmpathy,  label: "Empathy" },
                  { v: warmth,   set: setWarmth,   label: "Response warmth" },
                  { v: recall,   set: setRecall,   label: "Memory recall intensity" },
                ].map((row) => (
                  <Field key={row.label} label={`${row.label}  (${row.v})`}>
                    <input type="range" min={0} max={100} value={row.v}
                      onChange={(e) => row.set(Number(e.target.value))}
                      className="w-full accent-[var(--es-brand-2)]" />
                  </Field>
                ))}
                <button type="button" disabled={saveMut.isPending}
                  onClick={() => void saveMut.mutateAsync({ empathyLevel: empathy, responseWarmth: warmth, memoryRecallIntensity: recall })}
                  className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40">
                  {saveMut.isPending ? "Saving…" : "Save personality"}
                </button>
              </div>
            </SectionCard>

            <SectionCard id="appearance" title="Appearance & wallpaper" hint="Use a memory's Set as wallpaper action, or paste HTTPS URLs.">
              <div className="space-y-4">
                <Field label="Home wallpaper image">
                  <WallpaperPicker
                    value={wallpaperDashDraft}
                    onChange={setWallpaperDashDraft}
                    inputCls={inputCls}
                    saveOnUpload={(url) =>
                      saveMut.mutateAsync({ wallpaperDashboardUrl: url })
                    }
                  />
                </Field>
                <Field label="Chat wallpaper image (optional)">
                  <WallpaperPicker
                    value={wallpaperChatDraft}
                    onChange={setWallpaperChatDraft}
                    inputCls={inputCls}
                    saveOnUpload={(url) =>
                      saveMut.mutateAsync({ wallpaperChatUrl: url })
                    }
                  />
                </Field>
                <Field label={`Readability scrim (${appearanceOverlay}%)`}>
                  <input type="range" min={0} max={100} value={appearanceOverlay} onChange={(e) => setAppearanceOverlay(Number(e.target.value))} className="w-full accent-[var(--es-brand-2)]" />
                </Field>
                <Field label="Decoration layer">
                  <select value={appearancePattern} onChange={(e) => setAppearancePattern(e.target.value)} className={`${inputCls} max-w-xs`}>
                    <option value="none">None</option>
                    <option value="dots">Soft dots</option>
                    <option value="grid">Light grid</option>
                    <option value="constellation">Constellation</option>
                  </select>
                </Field>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={saveMut.isPending}
                    onClick={() => void saveMut.mutateAsync({ wallpaperDashboardUrl: wallpaperDashDraft.trim(), wallpaperChatUrl: wallpaperChatDraft.trim() })}
                    className="es-btn-brand rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-40">
                    Save wallpapers
                  </button>
                  <button type="button" disabled={saveMut.isPending}
                    onClick={() => void saveMut.mutateAsync({ wallpaperDashboardUrl: "", wallpaperChatUrl: "" })}
                    className="es-btn-ghost rounded-full px-5 py-2 text-xs font-medium disabled:opacity-40">
                    Clear both
                  </button>
                  <button type="button" disabled={saveMut.isPending}
                    onClick={() => void saveMut.mutateAsync({ appearanceOverlay, appearancePattern })}
                    className="es-btn-ghost rounded-full px-5 py-2 text-xs font-medium disabled:opacity-40">
                    Save scrim & decoration
                  </button>
                </div>
              </div>
            </SectionCard>

            <div id="spotify" className="scroll-mt-24">
              <SettingsSpotifySection />
            </div>

            <SectionCard id="privacy" title="Privacy & data" hint="Delete individual entries from their detail pages anytime.">
              <label className="flex items-center gap-3 text-sm text-[var(--es-text-soft)]">
                <input type="checkbox" checked={learn} onChange={(e) => setLearn(e.target.checked)} className="h-3.5 w-3.5 rounded border-[var(--es-border)] bg-[var(--es-bg-2)] accent-[var(--es-brand-2)]" />
                Allow learning from chats (product-side preference)
              </label>
              <button type="button" disabled={saveMut.isPending}
                onClick={() => void saveMut.mutateAsync({ allowLearnFromChats: learn })}
                className="es-btn-ghost mt-4 rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40">
                Save privacy toggle
              </button>
              <p className="mt-4 text-xs leading-relaxed text-[var(--es-text-muted)]">
                A one-tap account export and full account-deletion flow are on the roadmap — contact support if you need help sooner.
              </p>
            </SectionCard>

            <SectionCard id="notifications" title="Notifications">
              <div className="space-y-3 text-sm text-[var(--es-text-soft)]">
                {[
                  { v: email,    set: setEmail,    label: "Email" },
                  { v: reminder, set: setReminder, label: "Reminders" },
                  { v: daily,    set: setDaily,    label: "Daily check-in" },
                ].map((row) => (
                  <label key={row.label} className="flex items-center gap-3">
                    <input type="checkbox" checked={row.v} onChange={(e) => row.set(e.target.checked)} className="h-3.5 w-3.5 rounded border-[var(--es-border)] bg-[var(--es-bg-2)] accent-[var(--es-brand-2)]" />
                    {row.label}
                  </label>
                ))}
              </div>
              <button type="button" disabled={saveMut.isPending}
                onClick={() => void saveMut.mutateAsync({ emailNotif: email, reminderNotif: reminder, dailyCheckIn: daily })}
                className="es-btn-brand mt-4 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40">
                Save notifications
              </button>
            </SectionCard>

            <SectionCard id="usage" title="Usage & limits">
              {usageQuery.isLoading ? (
                <div className="h-24 animate-pulse rounded-xl bg-white/5" />
              ) : usageQuery.data ? (
                <dl className="space-y-3 text-sm text-[var(--es-text-soft)]">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <dt className="text-[var(--es-text-muted)]">Messages today</dt>
                    <dd className="text-[var(--es-text)]">
                      {usageQuery.data.messagesToday}
                      {usageQuery.data.messagesLimit != null ? ` / ${usageQuery.data.messagesLimit}` : ""}
                      {usageQuery.data.isPremium ? <span className="ml-2 text-xs text-emerald-300/90">Premium</span> : null}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <dt className="text-[var(--es-text-muted)]">Saved memories</dt>
                    <dd className="text-[var(--es-text)]">
                      {usageQuery.data.memoriesCount}
                      {usageQuery.data.memoriesLimit != null ? ` / ${usageQuery.data.memoriesLimit}` : ""}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-[var(--es-text-muted)]">Could not load usage. Try again in a moment.</p>
              )}
              {usageQuery.data && !usageQuery.data.isPremium ? (
                <p className="mt-4 text-xs leading-relaxed text-rose-200/85">
                  {PREMIUM_SOFT_PITCH}{" "}
                  <Link href="/pricing" className="font-semibold text-rose-300 underline-offset-2 hover:underline">
                    View pricing
                  </Link>
                  .
                </p>
              ) : (
                <p className="mt-4 text-xs leading-relaxed text-[var(--es-text-muted)]">
                  Free tier: 20 messages/day, 20 memories. Premium unlocks unlimited chat and deeper model routing.
                </p>
              )}
            </SectionCard>

            <SectionCard id="billing" title="Billing">
              <p className="text-sm text-[var(--es-text-soft)]">
                Plan <span className="text-[var(--es-text)]">{data.billing.plan}</span> · Status{" "}
                <span className="text-[var(--es-text)]">{data.billing.status}</span>
              </p>
              <Link href="/pricing" className="es-btn-brand mt-4 inline-flex rounded-full px-4 py-2 text-xs font-semibold">
                Plans &amp; pricing
              </Link>
              <p className="mt-2 text-xs text-[var(--es-text-muted)]">
                Invoice history will appear here when paid plans launch.
              </p>
            </SectionCard>
          </>
        ) : null}
      </div>
    </div>
  );
}
