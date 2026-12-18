"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type RefObject,
} from "react";
import {
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  BAR_RADIUS,
  BAR_SIDE_INSET_VW,
  BAR_START_HEIGHT,
  getChapterColor,
  getJourneyScrollSvh,
  PANEL_BOTTOM,
  PANEL_INSET,
  PANEL_RADIUS,
  PANEL_TOP,
  SPRING,
} from "@/lib/journeyConfig";
import type { Chapter } from "@/types/journey";

export interface JourneyContextValue {
  chapters: readonly Chapter[];
  stageWidth: number;
  stageHeight: number;
  scrollYProgress: MotionValue<number>;
  trackProgress: MotionValue<number>;
  trackX: MotionValue<number>;
  outerClipPath: MotionValue<string>;
  innerClipPath: MotionValue<string>;
  borderOpacity: MotionValue<number>;
  capsuleShellOpacity: MotionValue<number>;
  contentOpacity: MotionValue<number>;
  chapterProgressRatio: MotionValue<number>;
  bgColor: MotionValue<string>;
  activeIndex: number;
  revealedMask: readonly boolean[];
  scrollToChapter: (index: number) => void;
}

export const JourneyContext = createContext<JourneyContextValue | null>(null);

export function useJourneyContext(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) {
    throw new Error("useJourneyContext must be used inside JourneySection.");
  }
  return ctx;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 2.3);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getPhaseBounds(chapterCount: number): {
  emergeEnd: number;
  shrinkStart: number;
} {
  const totalSvhUnits = getJourneyScrollSvh(chapterCount);
  // Start pinning occurs strictly after 100svh of travel ("start end" -> "start start")
  const emergeEnd = clamp01(100 / totalSvhUnits);
  const shrinkStart = 1;
  return { emergeEnd, shrinkStart };
}

/**
 * Builds piecewise scroll-to-track stops with comfortable lead-in/lead-out dwell
 * at first & last chapters and subtle mid-chapter settle plateaus, plus exact
 * target progress centers for click/keyboard navigation.
 */
function buildTrackProgressCurve(
  count: number,
  emergeEnd: number,
  shrinkStart: number,
): {
  input: number[];
  output: number[];
  chapterCenters: number[];
} {
  if (count <= 1) {
    return {
      input: [0, 1],
      output: [0, 0],
      chapterCenters: [Math.min(1, emergeEnd + (shrinkStart - emergeEnd) * 0.5)],
    };
  }

  const pinnedSpan = Math.max(0.05, shrinkStart - emergeEnd);
  const leadInSpan = pinnedSpan * 0.08;
  const leadOutSpan = pinnedSpan * 0.14;
  const slideStart = emergeEnd + leadInSpan;
  const slideEnd = shrinkStart - leadOutSpan;
  const activeSpan = Math.max(0.05, slideEnd - slideStart);
  const segments = count - 1;
  const segSpan = activeSpan / segments;
  const midDwellHalf = Math.min(segSpan * 0.12, pinnedSpan * 0.035);

  const input: number[] = [0, emergeEnd, slideStart];
  const output: number[] = [0, 0, 0];
  const chapterCenters: number[] = [emergeEnd + leadInSpan * 0.45];

  for (let i = 1; i < count - 1; i += 1) {
    const knot = slideStart + i * segSpan;
    const dwellStart = Math.max(input[input.length - 1] + 0.001, knot - midDwellHalf);
    const dwellEnd = Math.min(slideEnd - 0.001, knot + midDwellHalf);
    input.push(dwellStart, dwellEnd);
    output.push(i, i);
    chapterCenters.push((dwellStart + dwellEnd) * 0.5);
  }

  input.push(slideEnd, shrinkStart);
  output.push(count - 1, count - 1);
  chapterCenters.push(slideEnd + leadOutSpan * 0.42);

  return { input, output, chapterCenters };
}

function computeClipMetrics(
  p: number,
  stageW: number,
  stageH: number,
  emergeEnd: number,
): { t: number; r: number; b: number; l: number; rad: number } {
  const safeP = clamp01(p);
  const barSidePx = Math.max(PANEL_INSET, (BAR_SIDE_INSET_VW / 100) * stageW);

  // EMERGE: section top scrolls from screen bottom -> top (p in [0, emergeEnd]).
  // Bar starts at local top=16px, 56px tall, 90% wide so it rises visibly right after Projects.
  if (safeP < emergeEnd) {
    const rawT = clamp01(safeP / emergeEnd);
    const grow = easeOutCubic(rawT);
    const barInitialTop = 16;
    const barInitialBottom = Math.max(
      PANEL_BOTTOM,
      stageH - barInitialTop - BAR_START_HEIGHT,
    );

    return {
      t: lerp(barInitialTop, PANEL_TOP, grow),
      r: lerp(barSidePx, PANEL_INSET, grow),
      b: lerp(barInitialBottom, PANEL_BOTTOM, grow),
      l: lerp(barSidePx, PANEL_INSET, grow),
      rad: lerp(BAR_RADIUS, PANEL_RADIUS, grow),
    };
  }

  return {
    t: PANEL_TOP,
    r: PANEL_INSET,
    b: PANEL_BOTTOM,
    l: PANEL_INSET,
    rad: PANEL_RADIUS,
  };
}

function buildTrackColorStops(chapters: readonly Chapter[]): {
  input: number[];
  output: string[];
} {
  if (chapters.length === 0) {
    return { input: [0, 1], output: ["#19b573", "#19b573"] };
  }
  if (chapters.length === 1) {
    const hex = getChapterColor(0);
    return { input: [0, 1], output: [hex, hex] };
  }

  const count = chapters.length;
  const input: number[] = [0];
  const output: string[] = [getChapterColor(0)];

  for (let i = 0; i < count - 1; i += 1) {
    input.push(i + 0.34, i + 0.66);
    output.push(getChapterColor(i), getChapterColor(i + 1));
  }

  input.push(count - 1);
  output.push(getChapterColor(count - 1));

  return { input, output };
}

export function useJourneyProgress(
  sectionRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
  chapters: readonly Chapter[],
  enabled = true,
): JourneyContextValue {
  const reducedMotion = Boolean(useReducedMotion());
  const count = chapters.length;
  const { emergeEnd, shrinkStart } = useMemo(
    () => getPhaseBounds(count),
    [count],
  );

  const [stageSize, setStageSize] = useState({ width: 1440, height: 900 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasEnteredStage, setHasEnteredStage] = useState(false);
  const [visitedMask, setVisitedMask] = useState<boolean[]>(() =>
    chapters.map((_, i) => i === 0),
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const nextWidth = Math.max(1, stage.clientWidth || window.innerWidth);
      const nextHeight = Math.max(1, stage.clientHeight || window.innerHeight);
      setStageSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight },
      );
    };

    const rafId = window.requestAnimationFrame(measure);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(stage);
    }
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [enabled, stageRef]);

  const { scrollYProgress: liveScrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end end"],
  });
  const fallbackProgress = useMotionValue(0);
  const scrollYProgress = enabled ? liveScrollYProgress : fallbackProgress;

  const trackCurve = useMemo(
    () => buildTrackProgressCurve(count, emergeEnd, shrinkStart),
    [count, emergeEnd, shrinkStart],
  );

  const rawTrackProgress = useTransform(
    scrollYProgress,
    trackCurve.input,
    trackCurve.output,
    { clamp: true },
  );

  const trackProgress = useSpring(rawTrackProgress, SPRING);

  const trackX = useTransform(trackProgress, (value) => {
    const clamped = Math.max(0, Math.min(Math.max(0, count - 1), value));
    return -clamped * stageSize.width;
  });

  const fixedOuterClip = useMemo(
    () =>
      `inset(${PANEL_TOP.toFixed(2)}px ${PANEL_INSET.toFixed(2)}px ${PANEL_BOTTOM.toFixed(2)}px ${PANEL_INSET.toFixed(2)}px round ${PANEL_RADIUS.toFixed(2)}px)`,
    [],
  );
  const fixedInnerClip = useMemo(() => {
    const insetPad = 1.5;
    return `inset(${(PANEL_TOP + insetPad).toFixed(2)}px ${(PANEL_INSET + insetPad).toFixed(2)}px ${(PANEL_BOTTOM + insetPad).toFixed(2)}px ${(PANEL_INSET + insetPad).toFixed(2)}px round ${Math.max(0, PANEL_RADIUS - insetPad).toFixed(2)}px)`;
  }, []);

  const outerClipPath = useTransform(scrollYProgress, (p) => {
    if (p >= emergeEnd) return fixedOuterClip;
    const { t, r, b, l, rad } = computeClipMetrics(
      p,
      stageSize.width,
      stageSize.height,
      emergeEnd,
    );
    return `inset(${t.toFixed(2)}px ${r.toFixed(2)}px ${b.toFixed(2)}px ${l.toFixed(2)}px round ${rad.toFixed(2)}px)`;
  });

  const innerClipPath = useTransform(scrollYProgress, (p) => {
    if (p >= emergeEnd) return fixedInnerClip;
    const { t, r, b, l, rad } = computeClipMetrics(
      p,
      stageSize.width,
      stageSize.height,
      emergeEnd,
    );
    const insetPad = 1.5;
    return `inset(${(t + insetPad).toFixed(2)}px ${(r + insetPad).toFixed(2)}px ${(b + insetPad).toFixed(2)}px ${(l + insetPad).toFixed(2)}px round ${Math.max(0, rad - insetPad).toFixed(2)}px)`;
  });

  const borderOpacity = useMotionValue(1);

  const capsuleShellOpacity = useMotionValue(1);

  // Content fades in during last 40% of EMERGE and stays visible through p = 1
  const emergeContentStart = emergeEnd * 0.6;
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, emergeContentStart, emergeEnd, 1],
    [0, 0, 1, 1],
    { clamp: true },
  );

  const chapterProgressRatio = useTransform(
    trackProgress,
    [0, Math.max(1, count - 1)],
    [0, 1],
    { clamp: true },
  );

  const colorStops = useMemo(
    () => buildTrackColorStops(chapters),
    [chapters],
  );
  const bgColor = useTransform(
    trackProgress,
    colorStops.input,
    colorStops.output,
  );

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (!hasEnteredStage && value >= emergeEnd * 0.55) {
      setHasEnteredStage(true);
    }
  });

  useMotionValueEvent(trackProgress, "change", (value) => {
    if (count === 0) return;
    const rounded = Math.max(0, Math.min(count - 1, Math.round(value)));
    setActiveIndex((prev) => (prev === rounded ? prev : rounded));
    setVisitedMask((prev) => {
      if (prev[rounded] && prev.length === count) return prev;
      return Array.from({ length: count }, (_, idx) =>
        Boolean(prev[idx]) || idx === rounded,
      );
    });
  });

  const revealedMask = useMemo(
    () =>
      Array.from({ length: count }, (_, idx) => {
        if (!hasEnteredStage && idx === 0) return false;
        return Boolean(visitedMask[idx]);
      }),
    [count, hasEnteredStage, visitedMask],
  );

  const scrollToChapter = useCallback(
    (index: number) => {
      const section = sectionRef.current;
      if (!section || count === 0) return;

      const clampedIndex = Math.max(0, Math.min(count - 1, index));
      const targetProgress =
        trackCurve.chapterCenters[clampedIndex] ?? emergeEnd;

      const sectionTop = window.scrollY + section.getBoundingClientRect().top;
      // Offset ["start end", "end end"] spans section.offsetHeight starting at (sectionTop - stageHeight)
      const targetScrollY = Math.max(
        0,
        sectionTop - stageSize.height + section.offsetHeight * targetProgress,
      );

      window.scrollTo({
        top: targetScrollY,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    },
    [count, emergeEnd, reducedMotion, sectionRef, stageSize.height, trackCurve.chapterCenters],
  );

  return {
    chapters,
    stageWidth: stageSize.width,
    stageHeight: stageSize.height,
    scrollYProgress,
    trackProgress,
    trackX,
    outerClipPath,
    innerClipPath,
    borderOpacity,
    capsuleShellOpacity,
    contentOpacity,
    chapterProgressRatio,
    bgColor,
    activeIndex,
    revealedMask,
    scrollToChapter,
  };
}

export default useJourneyProgress;
