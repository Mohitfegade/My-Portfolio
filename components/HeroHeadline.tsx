"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, useTransform } from "framer-motion";
import { HERO_TEXT_SHADER_PAD_PX } from "@/components/hero/HeroForegroundCanvas";
import { siteData } from "@/data/site";
import { useMouse } from "@/hooks/useMouse";
import { MOTION_EASE } from "@/lib/motion";

const HeroForegroundCanvas = dynamic(
  () => import("@/components/hero/HeroForegroundCanvas"),
  { ssr: false, loading: () => null }
);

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

  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const line1Ref = useRef<HTMLSpanElement | null>(null);
  const line2Ref = useRef<HTMLSpanElement | null>(null);
  const [entranceDone, setEntranceDone] = useState(Boolean(prefersReducedMotion));
  const [shaderReady, setShaderReady] = useState(false);

  useEffect(() => {
    if (entranceDone) return;
    const timer = window.setTimeout(() => setEntranceDone(true), 1000);
    return () => window.clearTimeout(timer);
  }, [entranceDone]);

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
        <div className="relative w-full">
          <h1
            ref={h1Ref}
            className={`w-full font-display text-[calc(22.5vw*var(--headline-scale,1))] lg:text-[calc(min(22.5vw,49svh)*var(--headline-scale,1))] uppercase leading-[0.9] tracking-tight text-center select-none transition-opacity duration-300 ${
              shaderReady ? "opacity-0" : "opacity-100"
            }`}
          >
            <span className="block overflow-hidden py-[0.02em] -my-[0.02em]">
              <motion.span
                ref={line1Ref}
                data-hero-handoff="true"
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
                ref={line2Ref}
                data-hero-handoff="true"
                className="block text-[var(--accent)] lg:tracking-[0.055em]"
                initial={prefersReducedMotion ? false : { y: "110%" }}
                animate={{ y: "0%" }}
                transition={getLineTransition(0.15)}
                onAnimationComplete={() => setEntranceDone(true)}
              >
                {line2}
              </motion.span>
            </span>
          </h1>
          <HeroForegroundCanvas
            kind="headline"
            headlineRef={h1Ref}
            line1Ref={line1Ref}
            line2Ref={line2Ref}
            line1Text={line1}
            line2Text={line2}
            active={entranceDone}
            onReadyChange={setShaderReady}
            style={{
              inset: -HERO_TEXT_SHADER_PAD_PX,
              width: `calc(100% + ${HERO_TEXT_SHADER_PAD_PX * 2}px)`,
              height: `calc(100% + ${HERO_TEXT_SHADER_PAD_PX * 2}px)`,
            }}
            className="absolute"
          />
        </div>
        <span className="sr-only">{srLabel}</span>
      </motion.div>
    </div>
  );
}

export default HeroHeadline;
