"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { getChapterTheme } from "@/lib/colorUtils";
import { getChapterColor, PANEL_INSET } from "@/lib/journeyConfig";
import { isDevMode, isTodo } from "@/lib/todo";
import type { Chapter } from "@/types/journey";
import BigNumeral from "./BigNumeral";
import ChapterText from "./ChapterText";
import PhotoCard from "./PhotoCard";
import StickerLayer from "./StickerLayer";

export interface ChapterSlideProps {
  chapter: Chapter;
  index: number;
  totalChapters?: number;
  stageWidth?: number;
  activeIndex: number;
  revealed: boolean;
  trackProgress: MotionValue<number>;
  reducedMotion?: boolean;
}

const PHOTO_OFFSETS = [
  "lg:-translate-y-4 lg:-translate-x-2",
  "lg:translate-y-8 lg:translate-x-2",
  "lg:-translate-y-2 lg:translate-x-1",
] as const;

export function ChapterSlide({
  chapter,
  index,
  totalChapters = 5,
  stageWidth = 0,
  activeIndex,
  revealed,
  trackProgress,
  reducedMotion = false,
}: ChapterSlideProps) {
  const devMode = isDevMode();
  const isOutsideActiveRange = Math.abs(index - activeIndex) > 1.5;

  const chapterHex = getChapterColor(index);
  const theme = getChapterTheme(chapterHex);

  const numeralX = useTransform(
    trackProgress,
    [index - 1, index, index + 1],
    [-52, 0, 52],
    { clamp: true },
  );
  const photosX = useTransform(
    trackProgress,
    [index - 1, index, index + 1],
    [42, 0, -42],
    { clamp: true },
  );
  const stickersX = useTransform(
    trackProgress,
    [index - 1, index, index + 1],
    [56, 0, -56],
    { clamp: true },
  );

  const visiblePhotos = chapter.photos.slice(0, 3);
  const showDevPlaceholderPhoto = visiblePhotos.length === 0 && devMode;

  return (
    <article
      aria-label={`Chapter ${chapter.number}: ${chapter.eyebrow}`}
      style={{
        width: stageWidth > 0 ? stageWidth : "100vw",
        paddingLeft: PANEL_INSET + 28,
        paddingRight: PANEL_INSET + 28,
        visibility: isOutsideActiveRange ? "hidden" : "visible",
      }}
      className="relative flex h-full shrink-0 items-center pt-[88px] pb-[84px] md:pt-[96px] md:pb-[88px]"
    >
      <div className="relative mx-auto flex h-full w-full max-w-[1280px] flex-col justify-center gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 z-[1] -translate-y-1/2 lg:right-6"
        >
          <BigNumeral
            number={chapter.number}
            strokeColor={theme.numeralStroke}
            x={reducedMotion ? undefined : numeralX}
          />
        </div>

        <div className="relative z-[5] w-full lg:w-[42%] lg:shrink-0">
          <ChapterText
            chapterNumber={chapter.number}
            eyebrow={chapter.eyebrow}
            title={chapter.title}
            accentWord={chapter.accentWord}
            story={chapter.story}
            chips={chapter.chips}
            theme={theme}
            totalChapters={totalChapters}
            revealed={revealed}
            reducedMotion={reducedMotion}
            isTitleTodo={isTodo(chapter.title)}
            isStoryTodo={isTodo(chapter.story)}
          />
        </div>

        <div className="relative z-[5] flex min-h-[200px] w-full flex-1 items-center justify-center pr-2 md:min-h-[240px] lg:h-full lg:max-h-[540px] lg:w-[54%] lg:pr-8">
          <motion.div
            style={reducedMotion ? undefined : { x: photosX }}
            className="relative z-[5] flex w-full flex-wrap items-center justify-center gap-3.5 lg:gap-5"
          >
            {visiblePhotos.map((photo, photoIdx) => (
              <PhotoCard
                key={`${photo.src}-${photoIdx}`}
                photo={photo}
                index={photoIdx}
                tapeColor={theme.tape}
                reducedMotion={reducedMotion}
                className={`${
                  visiblePhotos.length > 1
                    ? "w-[43%] max-w-[196px] lg:w-[40%] lg:max-w-[205px]"
                    : "w-[72%] max-w-[300px]"
                } ${PHOTO_OFFSETS[photoIdx % PHOTO_OFFSETS.length]}`.trim()}
              />
            ))}

            {showDevPlaceholderPhoto ? (
              <PhotoCard
                index={0}
                tapeColor={theme.tape}
                reducedMotion={reducedMotion}
              />
            ) : null}
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={reducedMotion ? undefined : { x: stickersX }}
            className="pointer-events-none absolute inset-0 z-[8]"
          >
            <StickerLayer
              stickers={chapter.stickers}
              theme={theme}
              reducedMotion={reducedMotion}
            />
          </motion.div>
        </div>
      </div>
    </article>
  );
}

export default ChapterSlide;
