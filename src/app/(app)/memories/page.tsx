"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useCallback } from "react";
import { MemoryCapsulesPanel } from "@/components/memories/memory-capsules-panel";
import {
  MemoriesPhotoGallery,
  MemoriesTimelineList,
} from "@/components/memories/memories-photo-gallery";
import { apiJson } from "@/lib/api";
import { invalidateDashboardQueries } from "@/lib/dashboard-cache";
import { useAuth } from "@/contexts/auth-context";
import type { PaginatedUserMemories, Persona } from "@/types/api";

function memoriesListHref(
  main: "library" | "capsules",
  view: "gallery" | "timeline" | "trash",
  personaId: string,
): string {
  const sp = new URLSearchParams();
  if (main === "capsules") {
    sp.set("tab", "capsules");
    if (personaId) sp.set("personaId", personaId);
    return `/memories?${sp}`;
  }
  if (view === "timeline") sp.set("view", "timeline");
  if (view === "trash") sp.set("view", "trash");
  if (personaId) sp.set("personaId", personaId);
  const q = sp.toString();
  return q ? `/memories?${q}` : "/memories";
}

function MemoriesPageContent() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const tabRaw = searchParams.get("tab");
  const mainTab = tabRaw === "capsules" ? "capsules" : "library";
  const viewRaw = searchParams.get("view");
  const view =
    viewRaw === "timeline" ? "timeline" : viewRaw === "trash" ? "trash" : "gallery";
  const personaFilter = searchParams.get("personaId")?.trim() ?? "";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const personasQuery = useQuery({
    queryKey: ["personas", uid],
    queryFn: () => apiJson<Persona[]>("/personas", { method: "GET" }),
    enabled: !!uid,
    staleTime: 45_000,
  });

  const personaLabel = useMemo(() => {
    if (!personaFilter) return null;
    const p = personasQuery.data?.find((x) => x.id === personaFilter);
    return p?.name ?? null;
  }, [personaFilter, personasQuery.data]);

  const memoriesQuery = useQuery({
    queryKey: ["memories", uid, view, personaFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set("limit", "100");
      if (view === "trash") params.set("trashOnly", "true");
      else params.set("includeArchived", "true");
      if (personaFilter) params.set("personaId", personaFilter);
      return apiJson<PaginatedUserMemories>(`/memories?${params.toString()}`, {
        method: "GET",
      });
    },
    enabled: !!uid && mainTab === "library",
  });

  const filteredItems = useMemo(() => {
    const items = memoriesQuery.data?.items ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((m) => {
      const t = (m.title ?? "").toLowerCase();
      const c = (m.contentText ?? "").toLowerCase();
      const p = (m.persona?.name ?? "").toLowerCase();
      return t.includes(q) || c.includes(q) || p.includes(q);
    });
  }, [memoriesQuery.data?.items, searchQuery]);

  const newMemoryHref = personaFilter
    ? `/memories/new?personaId=${encodeURIComponent(personaFilter)}`
    : "/memories/new";

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  }, []);

  const trashBatchMut = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map((id) =>
          apiJson<{ ok: true }>(`/memories/${id}/trash`, { method: "PATCH" }),
        ),
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["memories", uid] });
      invalidateDashboardQueries(qc);
      clearSelection();
    },
  });

  const tabClass = (active: boolean) =>
    `relative flex-1 py-3 text-center text-sm font-medium transition ${
      active ? "text-rose-100" : "text-[var(--es-text)]0 hover:text-slate-300"
    }`;

  const tabUnderline = (active: boolean) =>
    active ? "absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-rose-400" : "";

  return (
    <div className="-mx-4 flex min-h-[calc(100vh-8rem)] flex-col sm:mx-0">
      {/* Google Photos–style top chrome (dark theme) */}
      <div className="sticky top-0 z-20 border-b border-white/10 bg-[var(--es-overlay)] px-4 pb-0 pt-1 backdrop-blur-md supports-backdrop-filter:bg-[var(--es-overlay)] sm:rounded-t-2xl sm:border sm:border-b-0 sm:border-white/10">
        <div className="flex border-b border-white/10">
          <Link
            href={memoriesListHref("library", view, personaFilter)}
            className={`relative flex-1 ${tabClass(mainTab === "library")}`}
          >
            Library
            <span className={tabUnderline(mainTab === "library")} />
          </Link>
          <Link
            href={memoriesListHref("capsules", "gallery", personaFilter)}
            className={`relative flex-1 ${tabClass(mainTab === "capsules")}`}
          >
            Capsules
            <span className={tabUnderline(mainTab === "capsules")} />
          </Link>
        </div>

        {mainTab === "library" ? (
          <>
            <div className="flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap">
              <div className="min-w-0 shrink-0">
                <h1 className="text-lg font-normal tracking-tight text-[var(--es-text)] sm:text-xl">Photos</h1>
                <p className="text-[11px] text-[var(--es-text)]0">
                  PRIVATE LIBRARY · {personaFilter ? "Album" : "All"}
                </p>
              </div>
              <div className="order-3 flex min-w-0 flex-1 basis-full sm:order-0 sm:basis-auto">
                <label className="sr-only" htmlFor="memories-search">
                  Search library
                </label>
                <input
                  id="memories-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search your library"
                  className="h-10 w-full rounded-full border border-white/10 bg-slate-900/80 px-4 text-sm text-[var(--es-text)] outline-none ring-rose-400/0 transition placeholder:text-slate-600 focus:border-rose-400/35 focus:ring-2 focus:ring-rose-400/25"
                  autoComplete="off"
                />
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {view === "gallery" && !personaFilter ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectionMode((v) => !v);
                      setSelectedIds(new Set());
                    }}
                    className={`hidden rounded-full px-3 py-2 text-xs font-medium sm:inline-flex ${
                      selectionMode
                        ? "bg-rose-500/25 text-rose-100 ring-1 ring-rose-400/30"
                        : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    {selectionMode ? "Done" : "Select"}
                  </button>
                ) : null}
                <Link
                  href={newMemoryHref}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-500 text-xl font-light leading-none text-white shadow-md shadow-rose-900/40 transition hover:bg-rose-400"
                  aria-label="Add"
                  title="Add"
                >
                  +
                </Link>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link
                href={memoriesListHref("library", view, "")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  !personaFilter
                    ? "bg-white/10 text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                }`}
              >
                All
              </Link>
              {(personasQuery.data ?? []).map((p) => (
                <Link
                  key={p.id}
                  href={memoriesListHref("library", view, p.id)}
                  className={`max-w-40 shrink-0 truncate rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    personaFilter === p.id
                      ? "bg-rose-500/25 text-rose-50 ring-1 ring-[var(--es-border-accent)]"
                      : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                  }`}
                  title={p.name}
                >
                  {p.name}
                </Link>
              ))}
            </div>

            <div className="flex border-t border-white/10">
              <Link
                href={memoriesListHref("library", "gallery", personaFilter)}
                className={`relative flex-1 ${tabClass(view === "gallery")}`}
              >
                Photos
                <span className={tabUnderline(view === "gallery")} />
              </Link>
              <Link
                href={memoriesListHref("library", "timeline", personaFilter)}
                className={`relative flex-1 ${tabClass(view === "timeline")}`}
              >
                Timeline
                <span className={tabUnderline(view === "timeline")} />
              </Link>
              <Link
                href={memoriesListHref("library", "trash", personaFilter)}
                className={`relative flex-1 ${tabClass(view === "trash")}`}
              >
                Trash
                <span className={tabUnderline(view === "trash")} />
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-4">
              <div>
                <h1 className="text-lg font-normal tracking-tight text-[var(--es-text)] sm:text-xl">Capsules</h1>
                <p className="text-[11px] text-[var(--es-text)]0">Themed bundles · same memory center</p>
              </div>
              <Link
                href={newMemoryHref}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-500 text-xl font-light leading-none text-white shadow-md shadow-rose-900/40 transition hover:bg-rose-400"
                aria-label="Add memory"
                title="Add memory"
              >
                +
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link
                href={memoriesListHref("capsules", "gallery", "")}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  !personaFilter
                    ? "bg-white/10 text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                }`}
              >
                All
              </Link>
              {(personasQuery.data ?? []).map((p) => (
                <Link
                  key={p.id}
                  href={memoriesListHref("capsules", "gallery", p.id)}
                  className={`max-w-40 shrink-0 truncate rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    personaFilter === p.id
                      ? "bg-rose-500/25 text-rose-50 ring-1 ring-[var(--es-border-accent)]"
                      : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                  }`}
                  title={p.name}
                >
                  {p.name}
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      <div
        className={`flex-1 px-0 pt-2 sm:px-0 ${
          mainTab === "library" &&
          selectionMode &&
          selectedIds.size > 0 &&
          view === "gallery"
            ? "pb-28 sm:pb-24"
            : ""
        }`}
      >
        {mainTab === "capsules" ? (
          <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/5" />}>
            <MemoryCapsulesPanel />
          </Suspense>
        ) : null}

        {personaFilter ? (
          <div className="mb-3 flex items-center justify-between gap-2 px-1 text-xs text-[var(--es-text)]0">
            <span>
              Persona:{" "}
              <span className="font-medium text-slate-300">
                {personaLabel ?? (personasQuery.isLoading ? "…" : "Persona")}
              </span>
            </span>
            <Link
              href={
                mainTab === "capsules"
                  ? memoriesListHref("capsules", "gallery", "")
                  : memoriesListHref("library", view, "")
              }
              className="text-rose-300 hover:underline"
            >
              Clear filter
            </Link>
          </div>
        ) : null}

        {mainTab === "library" && memoriesQuery.isError ? (
          <p className="mx-4 rounded-xl border border-amber-500/25 bg-amber-950/30 px-3 py-2 text-sm text-amber-100 sm:mx-0">
            Could not load memories.
          </p>
        ) : null}

        {mainTab === "library" && memoriesQuery.isLoading ? (
          <div className="grid grid-cols-3 gap-px sm:grid-cols-4 md:grid-cols-5">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse bg-white/5" />
            ))}
          </div>
        ) : mainTab === "library" && view === "trash" ? (
          filteredItems.length === 0 ? (
            <p className="py-20 text-center text-sm text-[var(--es-text)]0">Trash is empty.</p>
          ) : (
            <MemoriesPhotoGallery
              items={filteredItems}
              newMemoryHref={newMemoryHref}
              trashedLinks
            />
          )
        ) : mainTab === "library" && view === "gallery" ? (
          filteredItems.length === 0 && searchQuery.trim() ? (
            <p className="py-20 text-center text-sm text-[var(--es-text)]0">
              No results for &quot;{searchQuery.trim()}&quot;
            </p>
          ) : (
            <MemoriesPhotoGallery
              items={filteredItems}
              newMemoryHref={newMemoryHref}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
            />
          )
        ) : mainTab === "library" ? (
          <MemoriesTimelineList items={filteredItems} />
        ) : null}
      </div>

      {/* Batch bar — Google Photos selection strip */}
      {mainTab === "library" && selectionMode && view === "gallery" && selectedIds.size > 0 ? (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-slate-950/95 px-4 py-3 shadow-[0_-8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md md:left-56">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <p className="text-sm text-slate-300">
              {selectedIds.size} selected
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-full px-4 py-2 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={trashBatchMut.isPending}
                onClick={() => void trashBatchMut.mutate([...selectedIds])}
                className="rounded-full bg-amber-600/90 px-4 py-2 text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-50"
              >
                {trashBatchMut.isPending ? "…" : "Move to trash"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile: selection toggle in toolbar when gallery */}
      {mainTab === "library" && view === "gallery" && !personaFilter ? (
        <div
          className={`fixed left-4 z-30 sm:hidden ${
            selectionMode && selectedIds.size > 0 ? "bottom-24" : "bottom-16"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setSelectionMode((v) => !v);
              setSelectedIds(new Set());
            }}
            className={`rounded-full border px-3 py-2 text-xs font-medium shadow-lg backdrop-blur-md ${
              selectionMode
                ? "border-rose-400/40 bg-rose-950/90 text-rose-100"
                : "border-white/15 bg-slate-900/90 text-slate-300"
            }`}
          >
            {selectionMode ? "Done" : "Select"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function MemoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-white/5" />
          <div className="grid grid-cols-3 gap-px sm:grid-cols-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse bg-white/5" />
            ))}
          </div>
        </div>
      }
    >
      <MemoriesPageContent />
    </Suspense>
  );
}
