"use client";

import { motion, useReducedMotion, type MotionValue } from "framer-motion";
import { getChapterTheme } from "@/lib/colorUtils";
import { getChapterColor } from "@/lib/journeyConfig";
import type { Chapter } from "@/types/journey";

export interface ChapterDotsProps {
  chapters: readonly Chapter[];
  activeIndex: number;
  contentOpacity: MotionValue<number>;
  chapterProgressRatio: MotionValue<number>;
  onSelectChapter: (index: number) => void;
}

export function ChapterDots({
  chapters,
  activeIndex,
  contentOpacity,
  chapterProgressRatio,
  onSelectChapter,
}: ChapterDotsProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  if (chapters.length === 0) return null;

  const activeTheme = getChapterTheme(getChapterColor(activeIndex));
  const surfaceBg =
    activeTheme.text === "#FFFDF8"
      ? "rgba(20, 17, 15, 0.28)"
      : "rgba(255, 253, 248, 0.28)";

  return (
    <motion.div
      style={{ opacity: contentOpacity }}
      className="pointer-events-auto absolute bottom-6 left-1/2 z-20 -translate-x-1/2"
    >
      <div
        style={{
          backgroundColor: surfaceBg,
          borderColor: activeTheme.chipBorder,
        }}
        className="flex flex-col items-center gap-2 rounded-full border px-4 py-2.5 backdrop-blur-sm transition-colors duration-200"
      >
        <div
          role="group"
          aria-label="Journey chapters"
          className="flex items-center gap-2"
        >
          {chapters.map((chapter, idx) => {
            const isActive = idx === activeIndex;
            const titleLabel =
              chapter.title === "TODO" ? chapter.eyebrow : chapter.title;
            return (
              <button
                key={chapter.id}
                type="button"
                aria-label={`Go to chapter ${chapter.number}: ${titleLabel}`}
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelectChapter(idx)}
                style={{
                  backgroundColor: isActive
                    ? activeTheme.dotActive
                    : activeTheme.dotInactive,
                  outlineColor: activeTheme.dotActive,
                }}
                className={`h-2.5 rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  prefersReducedMotion ? "transition-none" : ""
                } ${isActive ? "w-7" : "w-2.5"}`}
              />
            );
          })}
        </div>

        <div
          aria-hidden="true"
          style={{ backgroundColor: activeTheme.dotTrack }}
          className="h-[2px] w-full overflow-hidden rounded-full"
        >
          <motion.div
            style={{
              scaleX: chapterProgressRatio,
              backgroundColor: activeTheme.dotActive,
            }}
            className="h-full w-full origin-left rounded-full"
          />
        </div>
      </div>
    </motion.div>
  );
}

export default ChapterDots;
