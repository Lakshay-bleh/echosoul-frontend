/**
 * Short trust / privacy reassurance used under headers (dashboard, settings, memories).
 * Exports a gentle Premium pitch reused on pricing and usage callouts.
 */

export const PREMIUM_SOFT_PITCH =
  "Premium is optional — higher limits and deeper routing when billing goes live, with the same privacy promise.";

const ITEMS = [
  { label: "Private by default", detail: "Chats and memories stay tied to your account." },
  { label: "You own the thread", detail: "Export or delete from Settings when you need to." },
  { label: "No ad profiles", detail: "We do not sell what you say to advertisers." },
] as const;

export function TrustStrip({
  compact = false,
  className,
}: {
  /** Tighter typography and padding for in-app headers. */
  compact?: boolean;
  className?: string;
}) {
  const shell =
    "rounded-2xl border border-[var(--es-border)] bg-[var(--es-surface)] px-3 py-2.5 shadow-inner shadow-black/20 sm:px-4" +
    (compact ? " max-w-full" : "") +
    (className ? ` ${className}` : "");
  const list =
    "flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-4 sm:gap-y-2 " +
    (compact ? "text-[10px] leading-snug sm:text-[11px]" : "text-[11px] leading-snug sm:text-xs");

  return (
    <div role="note" className={shell.trim()}>
      <ul className={list}>
        {ITEMS.map((item) => (
          <li key={item.label} className="min-w-0 sm:max-w-[13rem]">
            <span className="font-medium text-rose-200/90">{item.label}</span>
            <span className="mt-0.5 block text-[var(--es-text-muted)]">{item.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
