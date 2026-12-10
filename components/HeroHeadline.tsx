"use client";

import { motion, useTransform } from "framer-motion";
import { siteData } from "@/data/site";
import { useMouse } from "@/hooks/useMouse";
import { MOTION_EASE } from "@/lib/motion";

export interface HeroHeadlineProps {
  line1?: string;
  line2?: string;
  srLabel?: string;
  className?: string;
}

const DEFAULT_LINE_1 = siteData.tagline.prefix.trim().toUpperCase();
const DEFAULT_LINE_2 = siteData.tagline.accent.toUpperCase();
const DEFAULT_SR_LABEL = `${siteData.fullName}, ${siteData.role.toLowerCase()} in ${siteData.location}`;

export function HeroHeadline({
  line1 = DEFAULT_LINE_1,
  line2 = DEFAULT_LINE_2,
  srLabel = DEFAULT_SR_LABEL,
  className = "",
}: HeroHeadlineProps) {
  const { x, y, isTouch, prefersReducedMotion } = useMouse();
  const disableParallax = isTouch || prefersReducedMotion;

  // Inverse cursor parallax relative to HeroPortrait ([-14, 14] / [-10, 10])
  const parallaxX = useTransform(x, [-1, 1], [16, -16]);
  const parallaxY = useTransform(y, [-1, 1], [12, -12]);

  const getLineTransition = (delay: number) =>
    prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.7, delay, ease: MOTION_EASE };

  return (
    <div className={`w-full ${className}`.trim()}>
      <motion.div
        className={`w-full ${disableParallax ? "" : "will-change-transform"}`.trim()}
        style={
          disableParallax
            ? undefined
            : {
                x: parallaxX,
                y: parallaxY,
              }
        }
      >
        <h1 className="w-full font-display text-[calc(22.5vw*var(--headline-scale,1))] lg:text-[calc(min(22.5vw,49svh)*var(--headline-scale,1))] uppercase leading-[0.9] tracking-tight text-center select-none">
          <span className="block overflow-hidden py-[0.02em] -my-[0.02em]">
            <motion.span
              className="block text-[var(--ink)]"
              initial={prefersReducedMotion ? false : { y: "110%" }}
              animate={{ y: "0%" }}
              transition={getLineTransition(0)}
            >
              {line1}
            </motion.span>
          </span>
          <span className="sr-only"> </span>
          <span className="block overflow-hidden py-[0.02em] -my-[0.02em]">
            <motion.span
              className="block text-[var(--accent)] lg:tracking-[0.055em]"
              initial={prefersReducedMotion ? false : { y: "110%" }}
              animate={{ y: "0%" }}
              transition={getLineTransition(0.15)}
            >
              {line2}
            </motion.span>
          </span>
        </h1>
        <span className="sr-only">{srLabel}</span>
      </motion.div>
    </div>
  );
}

export default HeroHeadline;
