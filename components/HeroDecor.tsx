"use client";

import { motion, useTransform } from "framer-motion";
import { useMouse } from "@/hooks/useMouse";
import { HERO_SEQUENCE_DELAYS, MOTION_EASE } from "@/lib/motion";

export interface HeroDecorProps {
  /** Optional prop retained for backwards compatibility (no-op). */
  labels?: readonly string[];
}

const GRAIN_PATTERN = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`;

/**
 * Ambient hero decor layer: soft cursor-reactive accent glow behind the
 * portrait head and a subtle SVG grain overlay.
 */
export function HeroDecor(props: HeroDecorProps) {
  void props;
  const { x, y, isTouch, prefersReducedMotion } = useMouse();
  const disableParallax = isTouch || prefersReducedMotion;

  const haloX = useTransform(x, [-1, 1], [-30, 30]);
  const haloY = useTransform(y, [-1, 1], [-30, 30]);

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
      {/* Soft accent glow centered behind the portrait's head */}
      <div className="absolute left-1/2 top-[28%] lg:top-[30%] -translate-x-1/2 -translate-y-1/2">
        <motion.div
          style={disableParallax ? undefined : { x: haloX, y: haloY }}
          className="h-[300px] w-[300px] rounded-full blur-2xl sm:h-[420px] sm:w-[420px] lg:h-[540px] lg:w-[540px] will-change-transform"
        >
          <div
            className="h-full w-full rounded-full"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--accent) 18%, transparent) 0%, color-mix(in srgb, var(--accent) 6%, transparent) 46%, transparent 72%)",
            }}
          />
        </motion.div>
      </div>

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
