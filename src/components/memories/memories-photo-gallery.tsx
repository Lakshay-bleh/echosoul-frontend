/**
 * Google Photos–style library grid: dense square tiles, sticky month bands, hover captions,
 * video play affordance, and optional multi-select (checkbox + batch actions from parent).
 */
"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { UserMemory, UserMemoryType } from "@/types/api";

function monthKey(d: string): string {
  return d.slice(0, 7);
}

function formatMonthHeading(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function memoryThumbUrl(m: UserMemory): string | null {
  // Spotify memories store album art URL in the description field
  if (m.source === "spotify") {
    const art = (m.description ?? "").trim();
    return art.length > 0 ? art : null;
  }
  const media = m.media;
  if (!media) return null;
  const visual =
    m.type === "IMAGE" ||
    m.type === "SCREENSHOT" ||
    m.type === "VIDEO" ||
    m.type === "IMPORTED_CHAT";
  if (!visual) return null;
  const u = (media.thumbnailUrl ?? "").trim() || (media.url ?? "").trim();
  return u.length > 0 ? u : null;
}

function typeGlyph(type: UserMemoryType): string {
  switch (type) {
    case "VIDEO": return "VIDEO";
    case "AUDIO": return "AUDIO";
    case "NOTE": return "NOTE";
    case "TEXT": return "TEXT";
    case "IMPORTED_CHAT": return "CHAT";
    case "SCREENSHOT": return "SHOT";
    default: return "MEM";
  }
}

function PlaceholderTile({ m }: { m: UserMemory }) {
  const title = m.title?.trim() || "Memory";
  const initial = (title.replace(/\s+/g, "").charAt(0) || "M").toUpperCase();

  if (m.source === "spotify") {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 p-2 text-center">
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 text-emerald-400/60"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>
        <p className="mt-1.5 line-clamp-2 px-1 text-[10px] font-medium leading-snug text-white/80">{title}</p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-2 text-center">
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">{typeGlyph(m.type)}</span>
      <span className="mt-1 text-lg font-medium text-white/90">{initial}</span>
      <p className="mt-1 line-clamp-3 px-1 text-[10px] leading-snug text-slate-400">{m.contentText}</p>
    </div>
  );
}

export function MemoriesPhotoGallery({
  items,
  newMemoryHref,
  trashedLinks,
  selectionMode,
  selectedIds,
  onToggleSelect,
}: {
  items: UserMemory[];
  newMemoryHref: string;
  trashedLinks?: boolean;
  selectionMode?: boolean;
  selectedIds?: ReadonlySet<string>;
  onToggleSelect?: (id: string) => void;
}) {
  const byMonth = useMemo(() => {
    const map = items.reduce<Record<string, UserMemory[]>>((acc, m) => {
      const k = monthKey(m.memoryDate);
      acc[k] = acc[k] ?? [];
      acc[k].push(m);
      return acc;
    }, {});
    for (const k of Object.keys(map)) {
      map[k].sort(
        (a, b) => new Date(b.memoryDate).getTime() - new Date(a.memoryDate).getTime(),
      );
    }
    return map;
  }, [items]);

  const months = useMemo(() => Object.keys(byMonth).sort().reverse(), [byMonth]);

  const sel = selectionMode ?? false;
  const selected = selectedIds ?? new Set<string>();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-20 text-center sm:py-28">
        <div className="rounded-full border border-dashed border-white/15 p-8">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} className="h-10 w-10 text-white/20">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <path d="m21 15-5-5L5 21"/>
          </svg>
        </div>
        <p className="mt-6 text-base font-normal text-slate-200">No photos or items yet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          Add images, notes, or imports — they appear here in a single library, grouped by month.
        </p>
        <Link
          href={newMemoryHref}
          className="mt-8 inline-flex h-12 items-center rounded-full bg-rose-500 px-8 text-sm font-medium text-white shadow-lg shadow-rose-900/30 transition hover:bg-rose-400"
        >
          Add
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {months.map((month) => (
        <section key={month} className="mb-1">
          <h2 className="sticky top-0 z-10 border-b border-white/10 bg-slate-950/95 px-1 py-3 text-base font-normal tracking-tight text-slate-100 backdrop-blur-md supports-backdrop-filter:bg-slate-950/80">
            {formatMonthHeading(month)}
          </h2>
          <div className="grid grid-cols-3 gap-px sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {byMonth[month].map((m) => {
              const thumb = memoryThumbUrl(m);
              const title = m.title?.trim() || "Memory";
              const href = trashedLinks
                ? `/memories/${m.id}?trashed=1`
                : `/memories/${m.id}`;
              const isSelected = selected.has(m.id);
              return (
                <Link
                  key={m.id}
                  href={href}
                  onClick={(e) => {
                    if (sel && onToggleSelect) {
                      e.preventDefault();
                      onToggleSelect(m.id);
                    }
                  }}
                  className={`group relative aspect-square overflow-hidden bg-slate-900 outline-none ring-inset transition focus-visible:ring-2 focus-visible:ring-rose-400/60 ${
                    isSelected
                      ? "ring-2 ring-rose-400 ring-offset-0 ring-offset-slate-950"
                      : "ring-0 hover:ring-1 hover:ring-white/20"
                  }`}
                >
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element -- user media URLs from API
                    <img
                      src={thumb}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  ) : (
                    <PlaceholderTile m={m} />
                  )}

                  {m.type === "VIDEO" ? (
                    <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 shadow-lg backdrop-blur-[2px]">
                      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-white"><path d="M8 5v14l11-7z"/></svg>
                    </span>
                  ) : null}

                  {/* Google Photos–style: metadata only on hover (or when selecting) */}
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent transition-opacity duration-150 ${
                      sel ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  />
                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 p-2 transition-opacity duration-150 ${
                      sel ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <p className="line-clamp-2 text-left text-[11px] font-medium leading-snug text-white drop-shadow-md">
                      {title}
                    </p>
                    <p className="mt-0.5 text-left text-[10px] text-white/75">
                      {new Date(m.memoryDate).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                      {m.persona?.name ? (
                        <span className="text-rose-200/90"> · {m.persona.name}</span>
                      ) : null}
                    </p>
                  </div>

                  {m.isFavorite && !sel ? (
                    <span
                      className="pointer-events-none absolute right-1 top-1 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label="Favorite"
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 text-rose-300 drop-shadow-md">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                      </svg>
                    </span>
                  ) : null}

                  {sel ? (
                    <span
                      className={`absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded border-2 text-[10px] font-bold shadow-md backdrop-blur-sm ${
                        isSelected
                          ? "border-rose-300 bg-rose-500 text-white"
                          : "border-white/90 bg-black/40"
                      }`}
                      aria-hidden
                    >
                      {isSelected ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="h-3 w-3"><path d="M20 6 9 17l-5-5"/></svg> : null}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Google Photos “Library” list: small thumb + title + date in rows. */
export function MemoriesTimelineList({
  items,
  trashedLinks,
}: {
  items: UserMemory[];
  trashedLinks?: boolean;
}) {
  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) => new Date(b.memoryDate).getTime() - new Date(a.memoryDate).getTime(),
      ),
    [items],
  );

  if (sorted.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-slate-500">Nothing in this view.</p>
    );
  }

  return (
    <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-950/40">
      {sorted.map((m) => {
        const thumb = memoryThumbUrl(m);
        const href = trashedLinks ? `/memories/${m.id}?trashed=1` : `/memories/${m.id}`;
        const title = m.title?.trim() || "Untitled";
        return (
          <li key={m.id}>
            <Link
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-white/[0.04]"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-slate-800">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                    {typeGlyph(m.type)}
                  </div>
                )}
                {m.type === "VIDEO" ? (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-white/90 drop-shadow"><path d="M8 5v14l11-7z"/></svg>
                  </span>
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-100">{title}</p>
                <p className="truncate text-xs text-slate-500">
                  {new Date(m.memoryDate).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  {m.persona?.name ? ` · ${m.persona.name}` : ""}
                </p>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 shrink-0 text-slate-600"><path d="m9 18 6-6-6-6"/></svg>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
