"use client";

import { Fragment, useMemo, useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import aboutData from "@/data/about";
import { SECTION_EASE } from "@/lib/sectionMotion";
import {
  TODO_DEV_OUTLINE_CLASS,
  isTodo,
  shouldRenderTodoValue,
} from "@/lib/todo";

export interface AboutIntroProps {
  statement?: string;
  highlightedPhrases?: readonly string[];
  bio?: string | readonly string[];
  scrollProgress?: MotionValue<number>;
  className?: string;
}

interface WordSegment {
  text: string;
  isAccent: boolean;
}

type StatementToken =
  | { type: "space"; text: string; key: string }
  | {
      type: "word";
      text: string;
      wordIndex: number;
      segments: WordSegment[];
      key: string;
    };

interface StatementLine {
  key: string;
  tokens: StatementToken[];
}

const UNDERLINE_PHRASE = "things that actually work";
const UNDERLINE_ARC_LENGTH = 244;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitStatementIntoLines(statement: string): string[] {
  const sentences = statement
    .split(/(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return sentences.length > 0 ? sentences : [statement];
}

function tokenizeStatementLines(
  statement: string,
  highlightedPhrases: readonly string[],
): { lines: StatementLine[]; totalWords: number } {
  const normalizedPhrases = highlightedPhrases
    .map((phrase) => phrase.trim())
    .filter((phrase) => phrase.length > 0 && !isTodo(phrase))
    .sort((a, b) => b.length - a.length);

  const rawLines = splitStatementIntoLines(statement);
  const lines: StatementLine[] = [];
  let wordIndex = 0;

  rawLines.forEach((lineText, lineIdx) => {
    const accentMask = new Array<boolean>(lineText.length).fill(false);

    for (const phrase of normalizedPhrases) {
      const patternBody = escapeRegExp(phrase).replace(/\s+/g, "\\s+");
      const leadingBoundary = /^\w/.test(phrase) ? "\\b" : "";
      const trailingBoundary = /\w$/.test(phrase) ? "\\b" : "";
      const regex = new RegExp(
        `${leadingBoundary}${patternBody}${trailingBoundary}`,
        "gi",
      );

      for (const match of lineText.matchAll(regex)) {
        const startIndex = match.index ?? 0;
        const endIndex = startIndex + match[0].length;
        for (let i = startIndex; i < endIndex; i += 1) {
          accentMask[i] = true;
        }
      }
    }

    const tokens: StatementToken[] = [];
    const splitter = /(\S+|\s+)/g;

    for (const match of lineText.matchAll(splitter)) {
      const tokenText = match[0];
      const tokenStart = match.index ?? 0;

      if (/^\s+$/.test(tokenText)) {
        tokens.push({
          type: "space",
          text: tokenText,
          key: `line-${lineIdx}-space-${tokenStart}`,
        });
        continue;
      }

      const segments: WordSegment[] = [];
      let currentAccent = accentMask[tokenStart] ?? false;
      let currentBuffer = tokenText[0] ?? "";

      for (let offset = 1; offset < tokenText.length; offset += 1) {
        const charAccent = accentMask[tokenStart + offset] ?? false;
        if (charAccent === currentAccent) {
          currentBuffer += tokenText[offset];
        } else {
          segments.push({ text: currentBuffer, isAccent: currentAccent });
          currentAccent = charAccent;
          currentBuffer = tokenText[offset] ?? "";
        }
      }
      if (currentBuffer.length > 0) {
        segments.push({ text: currentBuffer, isAccent: currentAccent });
      }

      tokens.push({
        type: "word",
        text: tokenText,
        wordIndex,
        segments,
        key: `line-${lineIdx}-word-${wordIndex}-${tokenStart}`,
      });
      wordIndex += 1;
    }

    lines.push({
      key: `statement-line-${lineIdx}`,
      tokens,
    });
  });

  return { lines, totalWords: wordIndex };
}

interface WordRevealProps {
  text: string;
  segments: WordSegment[];
  wordIndex: number;
  totalWords: number;
  progress: MotionValue<number>;
  reducedMotion: boolean;
}

function WordReveal({
  text,
  segments,
  wordIndex,
  totalWords,
  progress,
  reducedMotion,
}: WordRevealProps) {
  const safeTotal = Math.max(totalWords, 1);
  const rangeStart = 0.04;
  const rangeEnd = 0.92;
  const span = rangeEnd - rangeStart;
  const windowWidth = span / safeTotal;
  const overlapFactor = safeTotal > 1 ? 1.6 : 1;

  const start =
    safeTotal === 1
      ? rangeStart
      : rangeStart + (wordIndex / safeTotal) * span * 0.82;
  const end =
    safeTotal === 1
      ? 0.72
      : Math.min(rangeEnd, start + windowWidth * overlapFactor);

  const opacity = useTransform(progress, [start, end], [0, 1], {
    clamp: true,
  });

  return (
    <span className="relative inline-block whitespace-nowrap align-baseline">
      <span
        className="block select-none text-[#BDB3A5]"
        style={reducedMotion ? { opacity: 0 } : undefined}
      >
        {text}
      </span>
      <motion.span
        className="pointer-events-auto absolute inset-0 block"
        style={{ opacity: reducedMotion ? 1 : opacity }}
      >
        {segments.map((segment, index) => (
          <span
            key={index}
            className={
              segment.isAccent ? "text-[var(--accent)]" : "text-[var(--ink)]"
            }
          >
            {segment.text}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function renderParagraphWithUnderline(
  paragraph: string,
  underlineDashOffset: MotionValue<number>,
  reducedMotion: boolean,
): ReactNode {
  const matchIndex = paragraph.indexOf(UNDERLINE_PHRASE);
  if (matchIndex === -1) {
    return paragraph;
  }

  const before = paragraph.slice(0, matchIndex);
  const phrase = paragraph.slice(matchIndex, matchIndex + UNDERLINE_PHRASE.length);
  const after = paragraph.slice(matchIndex + UNDERLINE_PHRASE.length);

  return (
    <>
      {before}
      <span className="relative inline-block whitespace-nowrap font-medium text-[var(--ink)]">
        <span>{phrase}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 240 12"
          preserveAspectRatio="none"
          focusable="false"
          className="pointer-events-none absolute -bottom-1 left-0 h-[8px] w-full overflow-visible"
        >
          <motion.path
            d="M 2 7.5 Q 64 2.5 124 6.5 T 238 4.5"
            fill="none"
            stroke="#FF6A13"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray={UNDERLINE_ARC_LENGTH}
            style={{
              strokeDashoffset: reducedMotion ? 0 : underlineDashOffset,
            }}
          />
        </svg>
      </span>
      {after}
    </>
  );
}

export function AboutIntro({
  statement = aboutData.statement,
  highlightedPhrases = aboutData.highlightedPhrases,
  bio = aboutData.bio,
  scrollProgress,
  className = "",
}: AboutIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);

  const { scrollYProgress: fallbackProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.9", "start 0.2"],
  });

  const activeProgress = scrollProgress ?? fallbackProgress;
  const underlineDashOffset = useTransform(
    activeProgress,
    [0.2, 0.78],
    [UNDERLINE_ARC_LENGTH, 0],
    { clamp: true },
  );

  const { lines, totalWords } = useMemo(
    () => tokenizeStatementLines(statement, highlightedPhrases),
    [statement, highlightedPhrases],
  );

  const paragraphs = useMemo(() => {
    if (Array.isArray(bio)) {
      return bio.filter((entry) => entry.trim().length > 0);
    }
    if (typeof bio === "string" && bio.trim().length > 0) {
      return [bio];
    }
    return [];
  }, [bio]);

  const showStatement = shouldRenderTodoValue(statement);
  const statementIsTodo = isTodo(statement);
  const bioIsTodo =
    paragraphs.length === 1 && isTodo(paragraphs[0]);
  const visibleParagraphs = paragraphs.filter((entry) =>
    shouldRenderTodoValue(entry),
  );
  const showBio = visibleParagraphs.length > 0;

  return (
    <div ref={containerRef} className={className}>
      {showStatement ? (
        statementIsTodo ? (
          <h2
            id="about-heading"
            className={`inline-block rounded-lg px-3 py-1.5 font-mono text-xs uppercase tracking-[0.18em] ${TODO_DEV_OUTLINE_CLASS}`}
          >
            TODO
          </h2>
        ) : (
          <h2
            id="about-heading"
            className="font-display text-[clamp(2.15rem,4.5vw,3.9rem)] leading-[1.03] tracking-tight text-[#BDB3A5]"
          >
            <span className="sr-only">{statement}</span>
            <span aria-hidden="true" className="block space-y-1">
              {lines.map((line) => (
                <span key={line.key} className="block">
                  {line.tokens.map((token) =>
                    token.type === "space" ? (
                      <Fragment key={token.key}>{token.text}</Fragment>
                    ) : (
                      <WordReveal
                        key={token.key}
                        text={token.text}
                        segments={token.segments}
                        wordIndex={token.wordIndex}
                        totalWords={totalWords}
                        progress={activeProgress}
                        reducedMotion={reducedMotion}
                      />
                    ),
                  )}
                </span>
              ))}
            </span>
          </h2>
        )
      ) : null}

      {showBio ? (
        bioIsTodo ? (
          <p
            className={`mt-6 inline-block rounded-lg px-3 py-1.5 font-mono text-xs uppercase tracking-[0.18em] ${TODO_DEV_OUTLINE_CLASS}`}
          >
            TODO
          </p>
        ) : (
          <div className="mt-6 max-w-[52ch] space-y-4">
            {visibleParagraphs.map((paragraph, idx) => (
              <motion.p
                key={`about-bio-${idx}`}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.45,
                        delay: idx * 0.08,
                        ease: SECTION_EASE,
                      }
                }
                className="font-sans text-base leading-[1.6] text-[var(--ink)]/85 sm:text-[1.0625rem]"
              >
                {idx === 0
                  ? renderParagraphWithUnderline(
                      paragraph,
                      underlineDashOffset,
                      reducedMotion,
                    )
                  : paragraph}
              </motion.p>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}

export default AboutIntro;
