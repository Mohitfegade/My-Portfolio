"use client";

import { useState } from "react";
import Image from "next/image";
import BentoCard from "@/components/BentoCard";
import aboutData from "@/data/about";
import {
  isTodo,
  shouldRenderTodoValue,
  TODO_DEV_OUTLINE_CLASS,
} from "@/lib/todo";

export interface AboutPortraitCardProps {
  src?: string;
  alt?: string;
  caption?: string;
  className?: string;
}

const PORTRAIT_FALLBACK_SRC = "/portrait-fallback.svg";

/**
 * Subtle flat SVG turbulence grain data URI rendered at 4% opacity
 * over the warm orange portrait panel without CSS gradients.
 */
const GRAIN_TEXTURE_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)'/%3E%3C/svg%3E\")";

export function AboutPortraitCard({
  src = aboutData.portrait.src,
  alt = aboutData.portrait.alt,
  caption = aboutData.portrait.caption,
  className = "",
}: AboutPortraitCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const resolvedSrc =
    !src || failedSrc === src ? PORTRAIT_FALLBACK_SRC : src;
  const showCaption = Boolean(caption) && shouldRenderTodoValue(caption);
  const captionIsTodo = isTodo(caption);

  return (
    <BentoCard
      tilt
      maxTiltDeg={3}
      className={`overflow-hidden p-3.5 sm:p-4 ${className}`.trim()}
    >
      <figure className="m-0 flex h-full flex-col justify-between">
        <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[16px] border border-[#D8D0C4]/70 bg-[#FF6A13]/14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 opacity-[0.04]"
            style={{
              backgroundImage: GRAIN_TEXTURE_DATA_URI,
              backgroundRepeat: "repeat",
            }}
          />
          <div className="absolute inset-x-0 top-2.5 bottom-0">
            <Image
              src={resolvedSrc}
              alt={alt}
              fill
              sizes="(min-width: 1024px) 460px, 90vw"
              className="object-cover object-top select-none"
              onError={() => {
                if (resolvedSrc !== PORTRAIT_FALLBACK_SRC) {
                  setFailedSrc(src);
                }
              }}
            />
          </div>
        </div>

        {showCaption && (
          <figcaption
            className={
              captionIsTodo
                ? `mt-3.5 inline-flex items-center gap-2 rounded-md px-2 py-1 font-mono text-xs leading-snug tracking-[0.18em] uppercase ${TODO_DEV_OUTLINE_CLASS}`
                : "mt-3.5 flex items-center gap-2.5 px-1 font-mono text-xs leading-snug tracking-[0.18em] uppercase text-[#14110F]/80"
            }
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-[#FF6A13]"
            />
            <span>{caption}</span>
          </figcaption>
        )}
      </figure>
    </BentoCard>
  );
}

export default AboutPortraitCard;
