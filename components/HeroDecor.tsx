"use client";

import { motion } from "framer-motion";
import { useMouse } from "@/hooks/useMouse";
import { HERO_SEQUENCE_DELAYS, MOTION_EASE } from "@/lib/motion";

export interface HeroDecorProps {
  /** Optional prop retained for backwards compatibility (no-op). */
  labels?: readonly string[];
}

const GRAIN_PATTERN = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`;

/**
 * Ambient hero decor layer: subtle warm paper SVG grain overlay (no orange glow).
 */
export function HeroDecor(props: HeroDecorProps) {
  void props;
  const { prefersReducedMotion } = useMouse();

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none relative h-full w-full overflow-hidden select-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              duration: 0.25,
              delay: HERO_SEQUENCE_DELAYS.decor,
              ease: MOTION_EASE,
            }
      }
    >
      {/* Subtle SVG grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: GRAIN_PATTERN,
          backgroundRepeat: "repeat",
          backgroundSize: "180px 180px",
        }}
      />
    </motion.div>
  );
}

export default HeroDecor;
