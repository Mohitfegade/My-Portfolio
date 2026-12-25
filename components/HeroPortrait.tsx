"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useTransform } from "framer-motion";
import { useMouse } from "@/hooks/useMouse";
import { MOTION_EASE } from "@/lib/motion";
import { markReady } from "@/lib/readiness";

export interface HeroPortraitProps {
  src?: string;
  fallbackSrc?: string;
  alt?: string;
}

const DEFAULT_PORTRAIT_SRC = "/portrait-dissolved.png";
const DEFAULT_FALLBACK_SRC = "/portrait.png";
const SVG_FALLBACK_SRC = "/portrait-fallback.svg";

/**
 * Inline 20×16 WebP LQIP generated from public/portrait.png via sharp
 * (316 raw bytes, 447 data-URI chars, alpha preserved) so the portrait slot
 * is never blank on Slow 4G while the full asset streams in.
 */
const PORTRAIT_BLUR_DATA_URL =
  "data:image/webp;base64,UklGRjQBAABXRUJQVlA4WAoAAAAQAAAAEwAADwAAQUxQSK0AAAABgJpt27Llfp7/x90tUt2ZgBWo7tAYgE6k0RmABpkFqE5yd32f58belxUiYgIQF1X8VwSAapoIigZbskgWNK0dmW/0QWKC4k26G/dLIJEshvluHridn7TAQAauQBFVtL3T6ZxNgWCdgYFDyCQoej9ofGyGJmRQtkPeTUAQlYxilR/cb0BOTFG59EJ3XnQiE8nOHNNIGrcGIL8Uy7TgJGnGRSggqL5g4N+fvGyCAABWUDggYAAAAHADAJ0BKhQAEAA/EXKwUCwmpKKwCAGAIgliAABcBpH0Wtcu6AD+6/VKgBVhlfzXJtePMPgNwQTGXDUu1U01zNyAds6wQyLRT7HpTj58e+Z077kziiC17cFn9rGHuKQAAA==";

/**
 * 1.5px cream (#FAF7F2) top/left/right rim light separates dark hair and
 * collar edges from the #14110F display headline while blending seamlessly
 * into the #FAF7F2 page background, with zero downward or dark shadow.
 */
const CREAM_RIM_LIGHT_FILTER =
  "drop-shadow(1.5px 0 0 #FAF7F2) drop-shadow(-1.5px 0 0 #FAF7F2) drop-shadow(0 -1.5px 0 #FAF7F2)";

export function HeroPortrait({
  src = DEFAULT_PORTRAIT_SRC,
  fallbackSrc = DEFAULT_FALLBACK_SRC,
  alt = "Illustrated portrait of Mohit",
}: HeroPortraitProps) {
  const { x, y, isTouch, prefersReducedMotion } = useMouse();
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});
  const imgRef = useRef<HTMLImageElement | null>(null);

  const parallaxX = useTransform(x, [-1, 1], [-14, 14]);
  const parallaxY = useTransform(y, [-1, 1], [-10, 10]);
  const rotateY = useTransform(x, [-1, 1], [-5, 5]);
  const rotateX = useTransform(y, [-1, 1], [5, -5]);

  const enableInteractiveMotion = !isTouch && !prefersReducedMotion;
  const enableIdleFloat = isTouch && !prefersReducedMotion;

  const portraitCandidates = Array.from(
    new Set(
      [src, fallbackSrc, SVG_FALLBACK_SRC].filter(
        (candidate): candidate is string => Boolean(candidate)
      )
    )
  );
  const currentSrc =
    portraitCandidates.find((candidate) => !failedUrls[candidate]) ?? null;
  const isSvg = currentSrc?.endsWith(".svg") ?? false;

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      markReady("hero-image");
    }
  }, [currentSrc]);

  const handleImageError = () => {
    if (!currentSrc) return;
    setFailedUrls((prev) =>
      prev[currentSrc] ? prev : { ...prev, [currentSrc]: true }
    );
  };

  return (
    <div
      data-cursor="view"
      className="relative flex h-full w-full select-none items-end justify-center"
      style={{ perspective: "1000px" }}
    >
      <motion.div
        data-hero-handoff="true"
        data-intentional-motion="true"
        className="relative flex h-full w-full items-end justify-center"
        initial={prefersReducedMotion ? false : { opacity: 1, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : {
                duration: 0.65,
                delay: 0,
                ease: MOTION_EASE,
              }
        }
      >
        <motion.div
          data-intentional-motion="true"
          className="relative flex h-full w-full items-end justify-center"
          animate={enableIdleFloat ? { y: [0, -6, 0] } : { y: 0 }}
          transition={
            enableIdleFloat
              ? { duration: 4.2, ease: "easeInOut", repeat: Infinity }
              : { duration: 0.25, ease: MOTION_EASE }
          }
        >
          <motion.div
            data-intentional-motion="true"
            className={`relative h-full w-full ${
              enableInteractiveMotion ? "will-change-transform" : ""
            }`}
            style={
              enableInteractiveMotion
                ? {
                    x: parallaxX,
                    y: parallaxY,
                    rotateX,
                    rotateY,
                    transformOrigin: "bottom center",
                    transformStyle: "preserve-3d",
                  }
                : {
                    transformOrigin: "bottom center",
                  }
            }
          >
            {currentSrc ? (
              <div className="relative h-full w-full">
                <Image
                  ref={imgRef}
                  key={currentSrc}
                  src={currentSrc}
                  alt={alt}
                  fill
                  preload
                  fetchPriority="high"
                  placeholder={isSvg ? "empty" : "blur"}
                  blurDataURL={isSvg ? undefined : PORTRAIT_BLUR_DATA_URL}
                  unoptimized={
                    isSvg || currentSrc.includes("portrait-dissolved")
                  }
                  sizes="(min-width: 1024px) 42vw, 80vw"
                  className="object-contain object-bottom"
                  style={{ filter: CREAM_RIM_LIGHT_FILTER }}
                  draggable={false}
                  onLoad={() => markReady("hero-image")}
                  onError={handleImageError}
                />
              </div>
            ) : (
              <PortraitInlineFallback alt={alt} />
            )}
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function PortraitInlineFallback({ alt }: { alt: string }) {
  useEffect(() => {
    markReady("hero-image");
  }, []);

  return (
    <div
      role="img"
      aria-label={alt}
      className="relative flex h-full w-full items-end justify-center"
    >
      <svg
        viewBox="0 0 400 500"
        className="h-full w-full object-contain object-bottom"
        style={{ filter: CREAM_RIM_LIGHT_FILTER }}
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="portrait-coat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#241F1C" />
            <stop offset="100%" stopColor="#14110F" />
          </linearGradient>
        </defs>
        <circle
          cx="200"
          cy="185"
          r="116"
          fill="var(--accent)"
          fillOpacity="0.14"
        />
        <path
          d="M72 500C76 382 118 320 200 320C282 320 324 382 328 500H72Z"
          fill="url(#portrait-coat)"
        />
        <path
          d="M168 322L200 368L232 322"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="176" y="256" width="48" height="72" rx="22" fill="#E8D7C5" />
        <ellipse cx="200" cy="186" rx="58" ry="72" fill="#F2E4D5" />
        <path
          d="M142 174C142 126 168 96 202 96C238 96 260 124 258 172C244 150 226 142 200 142C176 142 156 150 142 174Z"
          fill="#14110F"
        />
        <path
          d="M168 184H192M208 184H232"
          stroke="#14110F"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="200" cy="184" r="3" fill="var(--accent)" />
      </svg>
    </div>
  );
}

export default HeroPortrait;
