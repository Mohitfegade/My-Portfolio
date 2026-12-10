"use client";

import type { RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useJourneyContext } from "@/hooks/useJourneyProgress";
import ChapterDots from "./ChapterDots";
import JourneyPanel from "./JourneyPanel";
import JourneyTrack from "./JourneyTrack";

export interface JourneyStageProps {
  stageRef: RefObject<HTMLDivElement | null>;
  totalDefinedChapters?: number;
}

export function JourneyStage({
  stageRef,
  totalDefinedChapters = 5,
}: JourneyStageProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const {
    chapters,
    stageWidth,
    trackProgress,
    trackX,
    outerClipPath,
    innerClipPath,
    borderOpacity,
    capsuleShellOpacity,
    capsuleLabelOpacity,
    contentOpacity,
    chapterProgressRatio,
    bgColor,
    activeIndex,
    revealedMask,
    scrollToChapter,
  } = useJourneyContext();

  if (chapters.length === 0) return null;

  return (
    <div
      ref={stageRef}
      className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[var(--bg)] will-change-transform"
    >
      <JourneyPanel
        chapterCount={chapters.length}
        outerClipPath={outerClipPath}
        innerClipPath={innerClipPath}
        borderOpacity={borderOpacity}
        capsuleShellOpacity={capsuleShellOpacity}
        capsuleLabelOpacity={capsuleLabelOpacity}
        bgColor={bgColor}
      />

      <motion.div
        style={{ clipPath: innerClipPath }}
        className="absolute inset-0 z-[5]"
      >
        <JourneyTrack
          chapters={chapters}
          totalDefinedChapters={totalDefinedChapters}
          stageWidth={stageWidth}
          activeIndex={activeIndex}
          revealedMask={revealedMask}
          trackX={trackX}
          trackProgress={trackProgress}
          contentOpacity={contentOpacity}
          reducedMotion={reducedMotion}
        />
      </motion.div>

      <ChapterDots
        chapters={chapters}
        activeIndex={activeIndex}
        contentOpacity={contentOpacity}
        chapterProgressRatio={chapterProgressRatio}
        onSelectChapter={scrollToChapter}
      />
    </div>
  );
}

export default JourneyStage;
