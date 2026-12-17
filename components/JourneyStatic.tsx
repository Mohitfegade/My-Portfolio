"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { getChapterTheme } from "@/lib/colorUtils";
import { getChapterColor } from "@/lib/journeyConfig";
import { SECTION_EASE } from "@/lib/sectionMotion";
import { isDevMode, isTodo } from "@/lib/todo";
import type { Chapter } from "@/types/journey";
import ChapterText from "./ChapterText";
import PhotoCard from "./PhotoCard";
import Sticker from "./Sticker";

export interface JourneyStaticProps {
  chapters: readonly Chapter[];
  totalDefinedChapters?: number;
  reducedMotion?: boolean;
}

export function JourneyStatic({
  chapters,
  totalDefinedChapters = 5,
  reducedMotion = false,
}: JourneyStaticProps) {
  const devMode = isDevMode();
  const [visibleIndex, setVisibleIndex] = useState(0);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || chapters.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idxAttr = entry.target.getAttribute("data-chapter-index");
            const idx = idxAttr !== null ? Number(idxAttr) : NaN;
            if (Number.isFinite(idx) && idx >= 0 && idx < chapters.length) {
              setVisibleIndex(idx);
            }
          }
        }
      },
      { threshold: 0.45 },
    );

    cardRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [chapters]);

  const paddedTotal = String(totalDefinedChapters).padStart(2, "0");
  const activeChapter = chapters[visibleIndex] ?? chapters[0];
  const activeTheme = getChapterTheme(getChapterColor(visibleIndex));

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 md:py-8">
      {/* Mobile-only sticky chapter indicator echoing the card in view */}
      {activeChapter ? (
        <div className="sticky top-20 z-20 mb-6 flex justify-start md:hidden">
          <span
            style={{
              backgroundColor: activeTheme.pillBg,
              color: activeTheme.pillText,
            }}
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] shadow-xs transition-colors duration-200"
          >
            <span
              aria-hidden="true"
              style={{ backgroundColor: activeTheme.pillDot }}
              className="h-1.5 w-1.5 rounded-full"
            />
            <span>
              MY JOURNEY · {activeChapter.number}/{paddedTotal}
            </span>
          </span>
        </div>
      ) : null}

      <div className="flex flex-col gap-6">
        {chapters.map((chapter, idx) => {
          const bgHex = getChapterColor(idx);
          const theme = getChapterTheme(bgHex);
          const photos = chapter.photos.slice(0, 3);
          const showPlaceholderPhoto = photos.length === 0 && devMode;

          return (
            <motion.article
              key={chapter.id}
              ref={(node) => {
                cardRefs.current[idx] = node;
              }}
              data-chapter-index={idx}
              aria-label={`Chapter ${chapter.number}: ${chapter.eyebrow}`}
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.45, ease: SECTION_EASE }
              }
              style={{ backgroundColor: theme.bg }}
              className="relative overflow-hidden rounded-[28px] p-6"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.04]"
                style={{
                  backgroundImage: "radial-gradient(#14110F 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              />

              <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 flex-1">
                  <ChapterText
                    chapterNumber={chapter.number}
                    eyebrow={chapter.eyebrow}
                    title={chapter.title}
                    accentWord={chapter.accentWord}
                    story={chapter.story}
                    chips={chapter.chips}
                    theme={theme}
                    totalChapters={totalDefinedChapters}
                    revealed
                    reducedMotion
                    compactTablet
                    isTitleTodo={isTodo(chapter.title)}
                    isStoryTodo={isTodo(chapter.story)}
                  />
                </div>

                {photos.length > 0 || showPlaceholderPhoto || chapter.stickers.length > 0 ? (
                  <div className="relative flex shrink-0 flex-wrap items-center justify-center gap-4 pt-2 md:w-[44%]">
                    {photos.map((photo, pIdx) => (
                      <PhotoCard
                        key={`${photo.src}-${pIdx}`}
                        photo={photo}
                        index={pIdx}
                        tapeColor={theme.tape}
                        reducedMotion
                        className={photos.length > 1 ? "max-w-[200px]" : "max-w-[260px]"}
                      />
                    ))}
                    {showPlaceholderPhoto ? (
                      <PhotoCard
                        index={0}
                        tapeColor={theme.tape}
                        reducedMotion
                        className="max-w-[220px]"
                      />
                    ) : null}

                    {chapter.stickers.length > 0 ? (
                      <div
                        aria-hidden="true"
                        className="flex items-center gap-2"
                      >
                        {chapter.stickers.slice(0, 2).map((stickerName, sIdx) => (
                          <Sticker
                            key={`${stickerName}-${sIdx}`}
                            name={stickerName}
                            size={64}
                            rotate={sIdx % 2 === 0 ? -8 : 8}
                            theme={theme}
                            reducedMotion
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}

export default JourneyStatic;
