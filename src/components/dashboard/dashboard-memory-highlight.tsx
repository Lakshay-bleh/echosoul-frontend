/**
 * Featured memory card on the dashboard overview — links to the full memory detail page.
 */
import Link from "next/link";
import type { DashboardOverview } from "@/types/api";

type Highlight = NonNullable<DashboardOverview["memoryHighlight"]>;

function formatMemoryDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" });
}

export function DashboardMemoryHighlight({ highlight }: { highlight: Highlight }) {
  const title = highlight.title?.trim() || "Untitled memory";
  const thumb = highlight.mediaPreviewUrl?.trim();
  const isImageThumb =
    !!thumb &&
    (highlight.mimeType?.startsWith("image/") === true ||
      /\.(jpe?g|png|gif|webp)(\?|$)/i.test(thumb));
  return (
    <Link
      href={`/memories/${highlight.id}`}
      className="mt-2 block rounded-2xl border border-white/10 bg-slate-950/45 p-4 transition hover:border-rose-400/35 hover:bg-slate-900/60"
    >
      {isImageThumb ? (
        <div className="mb-3 overflow-hidden rounded-xl border border-white/10 bg-black/30">
          {/* eslint-disable-next-line @next/next/no-img-element -- small dashboard preview; URL is API-filtered https only */}
          <img
            src={thumb}
            alt=""
            className="max-h-36 w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-sm font-medium leading-snug text-rose-50">{title}</p>
        <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-slate-400">
          {highlight.type}
        </span>
        {highlight.hasMedia ? (
          <span className="shrink-0 rounded-md border border-violet-500/25 bg-violet-950/40 px-2 py-0.5 text-[9px] font-medium text-violet-200/90">
            Media
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-[10px] text-slate-500">{formatMemoryDate(highlight.memoryDate)}</p>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">{highlight.preview}</p>
      <p className="mt-3 text-[10px] font-medium text-rose-300/80">Open memory →</p>
    </Link>
  );
}
