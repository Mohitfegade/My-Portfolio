"use client";

import { motion, useTransform } from "framer-motion";
import { useMouse } from "@/hooks/useMouse";

export interface CursorSpotlightProps {
  className?: string;
}

/**
 * Ambient radial accent spotlight that follows the pointer with spring lag
 * without triggering React re-renders. Disabled on touch and reduced-motion.
 */
export function CursorSpotlight({ className = "" }: CursorSpotlightProps) {
  const { x, y, isTouch, prefersReducedMotion } = useMouse();

  const translateX = useTransform(x, [-1, 1], ["-50%", "50%"]);
  const translateY = useTransform(y, [-1, 1], ["-50%", "50%"]);

  if (isTouch || prefersReducedMotion) {
    return null;
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <motion.div
        className="pointer-events-none absolute inset-0 will-change-transform"
        style={{ x: translateX, y: translateY }}
      >
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle at center, color-mix(in srgb, var(--accent) 16%, transparent) 0%, color-mix(in srgb, var(--accent) 7%, transparent) 45%, transparent 78%)",
          }}
        />
      </motion.div>
    </div>
  );
}

export default CursorSpotlight;
