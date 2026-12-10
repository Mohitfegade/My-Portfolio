"use client";

import { motion } from "framer-motion";
import type { ChapterTheme } from "@/lib/colorUtils";

export interface ChapterTextProps {
  chapterNumber: string;
  eyebrow: string;
  title: string;
  accentWord?: string;
  story: string;
  chips: readonly string[];
  theme: ChapterTheme;
  totalChapters?: number;
  revealed?: boolean;
  reducedMotion?: boolean;
  compactTablet?: boolean;
  isTitleTodo?: boolean;
  isStoryTodo?: boolean;
  className?: string;
}

import type { ReactNode } from "react";
import { SECTION_EASE } from "@/lib/sectionMotion";
import { isDevMode } from "@/lib/todo";

function renderTitleWithAccent(
  title: string,
  accentWord?: string,
): ReactNode {
  const cleanAccent = accentWord?.trim();
  if (!cleanAccent) {
    return title;
  }

  const regex = new RegExp(
    `(${cleanAccent.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
    "i",
  );
  const parts = title.split(regex);
  if (parts.length === 1) {
    return title;
  }

  return parts.map((part, idx) =>
    part.toLowerCase() === cleanAccent.toLowerCase() ? (
      <span
        key={`${part}-${idx}`}
        className="font-sans italic font-normal tracking-[-0.02em]"
      >
        {part}
      </span>
    ) : (
      <span key={`${part}-${idx}`}>{part}</span>
    ),
  );
}

export function ChapterText({
  chapterNumber,
  eyebrow,
  title,
  accentWord,
  story,
  chips,
  theme,
  totalChapters = 5,
  revealed = true,
  reducedMotion = false,
  compactTablet = false,
  isTitleTodo = false,
  isStoryTodo = false,
  className = "",
}: ChapterTextProps) {
  const devMode = isDevMode();
  const paddedTotal = String(totalChapters).padStart(2, "0");

  const stepReveal = (stepIndex: number) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
          transition: {
            duration: 0.45,
            delay: revealed ? stepIndex * 0.07 : 0,
            ease: SECTION_EASE,
          },
        };

  return (
    <div
      style={{ color: theme.text }}
      className={`flex flex-col items-start ${className}`.trim()}
    >
      <motion.div
        {...stepReveal(0)}
        style={{
          backgroundColor: theme.pillBg,
          color: theme.pillText,
        }}
        className="mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
      >
        <span
          aria-hidden="true"
          style={{ backgroundColor: theme.pillDot }}
          className="h-1.5 w-1.5 shrink-0 rounded-full"
        />
        <span>
          Chapter {chapterNumber} of {paddedTotal} · {eyebrow}
        </span>
      </motion.div>

      <motion.h3
        {...stepReveal(1)}
        style={{ color: theme.text }}
        className={`font-display normal-case leading-[0.95] tracking-tight ${
          compactTablet
            ? "text-[clamp(40px,8vw,72px)]"
            : "text-[clamp(40px,8vw,72px)] lg:text-[clamp(44px,7.2vw,120px)]"
        }`}
      >
        {isTitleTodo && devMode ? (
          <span
            style={{
              backgroundColor: theme.chipBg,
              borderColor: theme.chipBorder,
              color: theme.text,
            }}
            className="inline-block rounded-xl border border-dashed px-4 py-2 font-mono text-base uppercase tracking-[0.16em]"
          >
            Title TODO
          </span>
        ) : (
          renderTitleWithAccent(title, accentWord)
        )}
      </motion.h3>

      <motion.div {...stepReveal(2)} className="mt-5 max-w-[46ch]">
        {isStoryTodo && devMode ? (
          <p
            style={{
              backgroundColor: theme.chipBg,
              borderColor: theme.chipBorder,
              color: theme.textMuted,
            }}
            className="inline-block rounded-xl border border-dashed px-4 py-3 font-mono text-xs uppercase tracking-[0.14em]"
          >
            Story TODO
          </p>
        ) : (
          <p
            style={{ color: theme.text }}
            className="font-sans text-[17px] leading-[1.55] sm:text-[18px]"
          >
            {story}
          </p>
        )}
      </motion.div>

      {chips.length > 0 ? (
        <motion.ul
          {...stepReveal(3)}
          aria-label={`${eyebrow} highlights`}
          className="mt-6 flex flex-wrap gap-2"
        >
          {chips.map((chip) => (
            <li
              key={chip}
              style={{
                backgroundColor: theme.chipBg,
                borderColor: theme.chipBorder,
                color: theme.text,
              }}
              className="rounded-full border px-3 py-1 font-mono text-xs font-medium"
            >
              {chip}
            </li>
          ))}
        </motion.ul>
      ) : null}
    </div>
  );
}

export default ChapterText;
