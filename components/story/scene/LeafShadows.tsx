import { foliageConfig } from "@/lib/story/foliageConfig";

export interface LeafShadowsProps {
  /** "under" renders over the mat below the book (0.38); "over" renders over the book (0.16). */
  layer?: "under" | "over";
  inView?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Baked static canopy shadow layer (normal blending, zero runtime SVG/blur/animation).
 * Shares unified sun geometry between `foliage-under.webp` (z-2) and `foliage-over.webp` (z-18).
 */
export function LeafShadows({
  layer = "over",
  className = "",
}: LeafShadowsProps) {
  const isUnder = layer === "under";

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={
        isUnder
          ? "/story/shadows/foliage-under.webp"
          : "/story/shadows/foliage-over.webp"
      }
      alt=""
      aria-hidden="true"
      decoding="async"
      loading="eager"
      draggable={false}
      width={1920}
      height={1080}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover select-none ${
        isUnder ? "z-[2]" : "z-[18]"
      } ${className}`.trim()}
      style={{
        opacity: isUnder
          ? foliageConfig.UNDER_OPACITY
          : foliageConfig.OVER_OPACITY,
      }}
    />
  );
}

export default LeafShadows;
