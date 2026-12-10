"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Camera } from "lucide-react";
import { isDevMode, isTodo, TODO_DEV_OUTLINE_CLASS } from "@/lib/todo";
import type { ChapterPhoto } from "@/types/journey";

export interface PhotoCardProps {
  photo?: ChapterPhoto;
  index?: number;
  tapeColor?: string;
  reducedMotion?: boolean;
  className?: string;
}

const DEFAULT_ROTATIONS = [-4.5, 3.5, -2.5] as const;

export function PhotoCard({
  photo,
  index = 0,
  tapeColor = "rgba(255, 253, 248, 0.7)",
  reducedMotion = false,
  className = "",
}: PhotoCardProps) {
  const [hasError, setHasError] = useState(false);
  const devMode = isDevMode();

  const srcIsTodo = !photo || !photo.src || isTodo(photo.src);
  if (srcIsTodo && !devMode) {
    return null;
  }

  const rotation =
    photo?.rotate ?? DEFAULT_ROTATIONS[index % DEFAULT_ROTATIONS.length];

  const aspectClass =
    photo?.ratio === "portrait"
      ? "aspect-[4/5]"
      : photo?.ratio === "square"
        ? "aspect-square"
        : "aspect-[4/3]";

  const captionVisible =
    Boolean(photo?.caption) &&
    (!isTodo(photo?.caption) || devMode);

  const floatDuration = 5.4 + (index % 3) * 0.7;
  const floatDelay = index * 0.45;

  return (
    <motion.figure
      initial={false}
      animate={
        reducedMotion
          ? undefined
          : {
              y: [-3, 4, -3],
            }
      }
      transition={
        reducedMotion
          ? undefined
          : {
              duration: floatDuration,
              delay: floatDelay,
              repeat: Infinity,
              ease: "easeInOut",
            }
      }
      style={{ rotate: `${rotation}deg` }}
      className={`relative m-0 w-full max-w-[260px] rounded-[6px] border border-[#14110F]/15 bg-[#FFFDF8] p-2.5 shadow-[0_12px_28px_-16px_rgba(20,17,15,0.3)] sm:max-w-[280px] ${className}`.trim()}
    >
      {/* Flat paper masking tape colored by chapter theme */}
      <span
        aria-hidden="true"
        style={{ backgroundColor: tapeColor }}
        className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-14 -translate-x-1/2 -rotate-2 rounded-[2px] border border-[#14110F]/15"
      />

      {srcIsTodo || hasError ? (
        <div
          className={`flex ${aspectClass} w-full flex-col items-center justify-center gap-2 rounded-[4px] ${TODO_DEV_OUTLINE_CLASS}`}
        >
          <Camera className="h-5 w-5 opacity-60" aria-hidden="true" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
            Photo TODO
          </span>
        </div>
      ) : (
        <div
          className={`relative ${aspectClass} w-full overflow-hidden rounded-[4px] bg-[#FAF7F2]`}
        >
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            loading="lazy"
            priority={false}
            sizes="(min-width: 1024px) 280px, (min-width: 768px) 240px, 85vw"
            className="object-cover"
            onError={() => setHasError(true)}
          />
        </div>
      )}

      {captionVisible && photo?.caption ? (
        <figcaption className="mt-2 truncate px-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#14110F]/80">
          {photo.caption}
        </figcaption>
      ) : null}
    </motion.figure>
  );
}

export default PhotoCard;
