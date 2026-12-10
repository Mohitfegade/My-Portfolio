"use client";

import { motion, type MotionValue } from "framer-motion";
import type { Chapter } from "@/types/journey";
import ChapterSlide from "./ChapterSlide";

export interface JourneyTrackProps {
  chapters: readonly Chapter[];
  totalDefinedChapters?: number;
  stageWidth?: number;
  activeIndex: number;
  revealedMask: readonly boolean[];
  trackX: MotionValue<number>;
  trackProgress: MotionValue<number>;
  contentOpacity: MotionValue<number>;
  reducedMotion?: boolean;
}

export function JourneyTrack({
  chapters,
  totalDefinedChapters = 5,
  stageWidth = 0,
  activeIndex,
  revealedMask,
  trackX,
  trackProgress,
  contentOpacity,
  reducedMotion = false,
}: JourneyTrackProps) {
  return (
    <motion.div
      style={{
        x: trackX,
        opacity: contentOpacity,
      }}
      className="relative z-[5] flex h-full w-max will-change-transform"
    >
      {chapters.map((chapter, idx) => (
        <ChapterSlide
          key={chapter.id}
          chapter={chapter}
          index={idx}
          totalChapters={totalDefinedChapters}
          stageWidth={stageWidth}
          activeIndex={activeIndex}
          revealed={Boolean(revealedMask[idx])}
          trackProgress={trackProgress}
          reducedMotion={reducedMotion}
        />
      ))}
    </motion.div>
  );
}

export default JourneyTrack;
