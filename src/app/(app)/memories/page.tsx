"use client";

import { useMutation, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useCallback, useEffect, useRef } from "react";
import { MemoryCapsulesPanel } from "@/components/memories/memory-capsules-panel";
import {
  MemoriesPhotoGallery,
  MemoriesTimelineList,
} from "@/components/memories/memories-photo-gallery";
import { apiJson } from "@/lib/api";
import { invalidateDashboardQueries } from "@/lib/dashboard-cache";
import { useAuth } from "@/contexts/auth-context";
import type { PaginatedUserMemories, Persona, UserMemory } from "@/types/api";

const PAGE_SIZE = 24;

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

  const memoriesQuery = useInfiniteQuery({
    queryKey: ["memories", uid, view, personaFilter],
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams();
      params.set("limit", String(PAGE_SIZE));
      params.set("page", String(pageParam));
      if (view === "trash") params.set("trashOnly", "true");
      else params.set("includeArchived", "true");
      if (personaFilter) params.set("personaId", personaFilter);
      return apiJson<PaginatedUserMemories>(`/memories?${params.toString()}`, {
        method: "GET",
      });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: !!uid && mainTab === "library",
  });

  // Sentinel ref for IntersectionObserver infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          memoriesQuery.hasNextPage &&
          !memoriesQuery.isFetchingNextPage
        ) {
          void memoriesQuery.fetchNextPage();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoriesQuery.hasNextPage, memoriesQuery.isFetchingNextPage, memoriesQuery.fetchNextPage]);

  const allItems = useMemo<UserMemory[]>(
    () => memoriesQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [memoriesQuery.data],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((m) => {
      const t = (m.title ?? "").toLowerCase();
      const c = (m.contentText ?? "").toLowerCase();
      const p = (m.persona?.name ?? "").toLowerCase();
      return t.includes(q) || c.includes(q) || p.includes(q);
    });
  }, [allItems, searchQuery]);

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

  return (
    <div className="-mx-4 flex min-h-[calc(100vh-8rem)] flex-col sm:mx-0">
      {/* Page header chrome */}
      <div className="sticky top-0 z-20 border-b border-[var(--es-border)] bg-[var(--es-overlay)] px-4 pb-0 pt-4 backdrop-blur-md supports-backdrop-filter:bg-[var(--es-overlay)] sm:rounded-t-2xl sm:border sm:border-b-0 sm:border-[var(--es-border)]">

        {/* Main tab row: Library / Capsules */}
        <div className="mb-4 flex items-center gap-2">
          <Link
            href={memoriesListHref("library", view, personaFilter)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              mainTab === "library"
                ? "bg-[var(--es-accent)] text-white shadow-lg"
                : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
            }`}
          >
            Library
          </Link>
          <Link
            href={memoriesListHref("capsules", "gallery", personaFilter)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              mainTab === "capsules"
                ? "bg-[var(--es-accent)] text-white shadow-lg"
                : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
            }`}
          >
            Capsules
          </Link>
        </div>

        {mainTab === "library" ? (
          <>
            {/* Header row: title + search + add */}
            <div className="flex flex-wrap items-center gap-3 pb-3 sm:flex-nowrap">
              <div className="min-w-0 shrink-0">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--es-text)]">
                  {personaFilter ? "Album" : "Memories"}
                </h1>
                <p className="text-sm text-[var(--es-text-soft)]">
                  Private library · {personaFilter ? "Filtered" : "All photos"}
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
                  className="h-11 w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-5 py-3 text-sm text-[var(--es-text)] outline-none transition placeholder:text-[var(--es-text-faint)] focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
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
                    className={`hidden rounded-full px-4 py-2 text-sm font-semibold transition sm:inline-flex ${
                      selectionMode
                        ? "bg-[var(--es-accent)] text-white shadow-lg"
                        : "border border-[var(--es-border)] text-[var(--es-text-soft)] hover:border-violet-500/40"
                    }`}
                  >
                    {selectionMode ? "Done" : "Select"}
                  </button>
                ) : null}
                <Link
                  href={newMemoryHref}
                  className="flex h-10 items-center justify-center rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90"
                  aria-label="Add memory"
                  title="Add memory"
                >
                  + Add memory
                </Link>
              </div>
            </div>

            {/* Persona filter chips */}
            <div className="flex gap-2 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link
                href={memoriesListHref("library", view, "")}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  !personaFilter
                    ? "bg-[var(--es-accent)] text-white shadow-lg"
                    : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
                }`}
              >
                All
              </Link>
              {(personasQuery.data ?? []).map((p) => (
                <Link
                  key={p.id}
                  href={memoriesListHref("library", view, p.id)}
                  className={`max-w-40 shrink-0 truncate rounded-full px-4 py-2 text-sm font-semibold transition ${
                    personaFilter === p.id
                      ? "bg-[var(--es-accent)] text-white shadow-lg"
                      : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
                  }`}
                  title={p.name}
                >
                  {p.name}
                </Link>
              ))}
            </div>

            {/* Sub-view tabs: Photos / Timeline / Trash */}
            <div className="flex gap-2 border-t border-[var(--es-border)] pt-3 pb-3">
              <Link
                href={memoriesListHref("library", "gallery", personaFilter)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  view === "gallery"
                    ? "bg-[var(--es-accent)] text-white shadow-lg"
                    : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
                }`}
              >
                Photos
              </Link>
              <Link
                href={memoriesListHref("library", "timeline", personaFilter)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  view === "timeline"
                    ? "bg-[var(--es-accent)] text-white shadow-lg"
                    : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
                }`}
              >
                Timeline
              </Link>
              <Link
                href={memoriesListHref("library", "trash", personaFilter)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  view === "trash"
                    ? "bg-[var(--es-accent)] text-white shadow-lg"
                    : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
                }`}
              >
                Trash
              </Link>
            </div>
          </>
        ) : (
          <>
            {/* Capsules header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--es-border)] py-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[var(--es-text)]">Capsules</h1>
                <p className="text-sm text-[var(--es-text-soft)]">Themed bundles · same memory center</p>
              </div>
              <Link
                href={newMemoryHref}
                className="flex items-center justify-center rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90"
                aria-label="Add memory"
                title="Add memory"
              >
                + Add memory
              </Link>
            </div>

            {/* Capsules persona chips */}
            <div className="flex gap-2 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link
                href={memoriesListHref("capsules", "gallery", "")}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  !personaFilter
                    ? "bg-[var(--es-accent)] text-white shadow-lg"
                    : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
                }`}
              >
                All
              </Link>
              {(personasQuery.data ?? []).map((p) => (
                <Link
                  key={p.id}
                  href={memoriesListHref("capsules", "gallery", p.id)}
                  className={`max-w-40 shrink-0 truncate rounded-full px-4 py-2 text-sm font-semibold transition ${
                    personaFilter === p.id
                      ? "bg-[var(--es-accent)] text-white shadow-lg"
                      : "border border-[var(--es-border)] text-[var(--es-text-muted)] hover:border-violet-500/40"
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

      {/* Content area */}
      <div
        className={`flex-1 px-0 pt-4 sm:px-0 ${
          mainTab === "library" &&
          selectionMode &&
          selectedIds.size > 0 &&
          view === "gallery"
            ? "pb-28 sm:pb-24"
            : ""
        }`}
      >
        {mainTab === "capsules" ? (
          <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />}>
            <div className="rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-5">
              <MemoryCapsulesPanel />
            </div>
          </Suspense>
        ) : null}

        {personaFilter ? (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-[var(--es-border)] bg-white/[0.03] px-4 py-3 text-sm text-[var(--es-text-soft)]">
            <span>
              Persona:{" "}
              <span className="font-semibold text-[var(--es-text)]">
                {personaLabel ?? (personasQuery.isLoading ? "…" : "Persona")}
              </span>
            </span>
            <Link
              href={
                mainTab === "capsules"
                  ? memoriesListHref("capsules", "gallery", "")
                  : memoriesListHref("library", view, "")
              }
              className="rounded-full border border-[var(--es-border)] px-4 py-2 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40"
            >
              Clear filter
            </Link>
          </div>
        ) : null}

        {mainTab === "library" && memoriesQuery.isError ? (
          <div className="rounded-2xl border border-amber-500/25 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
            Could not load memories.
          </div>
        ) : null}

        {mainTab === "library" && memoriesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-px sm:grid-cols-2 md:grid-cols-3">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse bg-white/5" />
            ))}
          </div>
        ) : mainTab === "library" && view === "trash" ? (
          filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-sm text-[var(--es-text-soft)]">Trash is empty.</p>
            </div>
          ) : (
            <>
              <MemoriesPhotoGallery
                items={filteredItems}
                newMemoryHref={newMemoryHref}
                trashedLinks
              />
              <div ref={sentinelRef} className="h-1" />
              {memoriesQuery.isFetchingNextPage ? (
                <div className="flex justify-center py-6">
                  <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--es-border)] border-t-[var(--es-accent)]" />
                </div>
              ) : null}
            </>
          )
        ) : mainTab === "library" && view === "gallery" ? (
          filteredItems.length === 0 && searchQuery.trim() ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-sm text-[var(--es-text-soft)]">
                No results for &quot;{searchQuery.trim()}&quot;
              </p>
              <Link
                href={memoriesListHref("library", "gallery", personaFilter)}
                className="mt-4 rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90"
              >
                Clear search
              </Link>
            </div>
          ) : (
            <>
              <MemoriesPhotoGallery
                items={filteredItems}
                newMemoryHref={newMemoryHref}
                selectionMode={selectionMode}
                selectedIds={selectedIds}
                onToggleSelect={toggleSelect}
              />
              <div ref={sentinelRef} className="h-1" />
              {memoriesQuery.isFetchingNextPage ? (
                <div className="flex justify-center py-6">
                  <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--es-border)] border-t-[var(--es-accent)]" />
                </div>
              ) : null}
            </>
          )
        ) : mainTab === "library" ? (
          <>
            <MemoriesTimelineList items={filteredItems} />
            <div ref={sentinelRef} className="h-1" />
            {memoriesQuery.isFetchingNextPage ? (
              <div className="flex justify-center py-6">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--es-border)] border-t-[var(--es-accent)]" />
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {/* Batch selection bar */}
      {mainTab === "library" && selectionMode && view === "gallery" && selectedIds.size > 0 ? (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--es-border)] bg-[var(--es-overlay)]/95 px-4 py-3 shadow-[0_-8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md"
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          style={{ left: "var(--sidebar-w, 0px)" } as any}
        >
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--es-text)]">
              {selectedIds.size} selected
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-full border border-[var(--es-border)] px-4 py-2 text-sm text-[var(--es-text-soft)] hover:border-violet-500/40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={trashBatchMut.isPending}
                onClick={() => void trashBatchMut.mutate([...selectedIds])}
                className="rounded-full bg-[var(--es-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-50"
              >
                {trashBatchMut.isPending ? "Moving…" : "Move to trash"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile: selection toggle */}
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
            className={`rounded-full px-4 py-2 text-sm font-semibold shadow-lg backdrop-blur-md transition ${
              selectionMode
                ? "bg-[var(--es-accent)] text-white"
                : "border border-[var(--es-border)] bg-[var(--es-bg-2)] text-[var(--es-text-soft)] hover:border-violet-500/40"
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
          <div className="h-24 animate-pulse rounded-2xl border border-[var(--es-border)] bg-white/[0.03]" />
          <div className="grid grid-cols-1 gap-px sm:grid-cols-2 md:grid-cols-3">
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
