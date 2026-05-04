/**
 * Subtle fixed decoration above wallpaper, below chrome — pointer-events none.
 */
import type { AppearancePattern } from "@/contexts/personalization-context";

export function AppearancePatternOverlay({
  pattern,
}: {
  pattern: AppearancePattern;
}) {
  if (!pattern || pattern === "none") return null;

  const base =
    "pointer-events-none fixed inset-0 z-[1] bg-repeat";

  if (pattern === "dots") {
    return (
      <div
        className={`${base} opacity-[0.06]`}
        style={{
          backgroundImage:
            "radial-gradient(circle at center, rgba(255,255,255,0.9) 1px, transparent 1.5px)",
          backgroundSize: "14px 14px",
        }}
        aria-hidden
      />
    );
  }

  if (pattern === "grid") {
    return (
      <div
        className={`${base} opacity-[0.05]`}
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
        aria-hidden
      />
    );
  }

  /* constellation */
  return (
    <div
      className={`${base} opacity-[0.07]`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.85) 0.5px, transparent 2px), radial-gradient(circle at 78% 62%, rgba(255,255,255,0.75) 0.5px, transparent 2px), radial-gradient(circle at 45% 80%, rgba(255,255,255,0.6) 0.5px, transparent 2px)",
        backgroundSize: "140px 120px, 180px 160px, 220px 200px",
      }}
      aria-hidden
    />
  );
}
