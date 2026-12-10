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
  CAPSULE_H,
  CAPSULE_LEFT,
  CAPSULE_RADIUS,
  CAPSULE_W,
  getChapterColor,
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
  capsuleLabelOpacity: MotionValue<number>;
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

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getPhaseBounds(chapterCount: number): {
  emergeEnd: number;
  shrinkStart: number;
} {
  const totalSvhUnits = Math.max(2.2, chapterCount + 0.8);
  // Start pinning occurs at 1.0 * 100svh into ["start end", "end end"]
  const emergeEnd = clamp01(1 / totalSvhUnits);
  const shrinkUnits = 0.58;
  const shrinkStart = Math.max(
    emergeEnd + 0.15,
    1 - shrinkUnits / totalSvhUnits,
  );
  return { emergeEnd, shrinkStart };
}

function computeClipMetrics(
  p: number,
  stageW: number,
  stageH: number,
  emergeEnd: number,
  shrinkStart: number,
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

  // SHRINK: panel shrinks to solid borderless left capsule (p in [shrinkStart, 1.0])
  if (safeP > shrinkStart) {
    const rawS = clamp01((safeP - shrinkStart) / (1 - shrinkStart));
    const s = easeInOutCubic(Math.min(1, rawS / 0.85));

    const capsuleTop = Math.max(PANEL_TOP, (stageH - CAPSULE_H) / 2);
    const capsuleBottom = Math.max(PANEL_BOTTOM, (stageH - CAPSULE_H) / 2);
    const capsuleRight = Math.max(
      PANEL_INSET,
      stageW - CAPSULE_LEFT - CAPSULE_W,
    );

    return {
      t: lerp(PANEL_TOP, capsuleTop, s),
      r: lerp(PANEL_INSET, capsuleRight, s),
      b: lerp(PANEL_BOTTOM, capsuleBottom, s),
      l: lerp(PANEL_INSET, CAPSULE_LEFT, s),
      rad: lerp(PANEL_RADIUS, CAPSULE_RADIUS, s),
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

function buildBackgroundColorStops(
  chapters: readonly Chapter[],
  emergeEnd: number,
  shrinkStart: number,
): {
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
  const span = shrinkStart - emergeEnd;
  const step = span / (count - 1);
  const fadeHalf = step * 0.1;

  const input: number[] = [0];
  const output: string[] = [getChapterColor(0)];

  for (let i = 0; i < count - 1; i += 1) {
    const boundary = emergeEnd + step * (i + 0.5);
    const startFade = Math.max(
      input[input.length - 1] + 0.001,
      boundary - fadeHalf,
    );
    const endFade = Math.min(0.999, boundary + fadeHalf);
    input.push(startFade, endFade);
    output.push(getChapterColor(i), getChapterColor(i + 1));
  }

  input.push(1);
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

  // "start end" -> "end end": EMERGE begins the instant Journey enters bottom edge right under Projects
  const { scrollYProgress: liveScrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end end"],
  });
  const fallbackProgress = useMotionValue(0);
  const scrollYProgress = enabled ? liveScrollYProgress : fallbackProgress;

  const rawTrackProgress = useTransform(
    scrollYProgress,
    [emergeEnd, shrinkStart],
    [0, Math.max(0, count - 1)],
    { clamp: true },
  );

  const trackProgress = useSpring(rawTrackProgress, SPRING);

  const trackX = useTransform(trackProgress, (value) => {
    const clamped = Math.max(0, Math.min(Math.max(0, count - 1), value));
    return -clamped * stageSize.width;
  });

  const outerClipPath = useTransform(scrollYProgress, (p) => {
    const { t, r, b, l, rad } = computeClipMetrics(
      p,
      stageSize.width,
      stageSize.height,
      emergeEnd,
      shrinkStart,
    );
    return `inset(${t.toFixed(2)}px ${r.toFixed(2)}px ${b.toFixed(2)}px ${l.toFixed(2)}px round ${rad.toFixed(2)}px)`;
  });

  const shrinkBorderEnd = shrinkStart + (1 - shrinkStart) * 0.5;
  const innerClipPath = useTransform(scrollYProgress, (p) => {
    const { t, r, b, l, rad } = computeClipMetrics(
      p,
      stageSize.width,
      stageSize.height,
      emergeEnd,
      shrinkStart,
    );
    const insetPad = p >= shrinkBorderEnd ? 0 : 1.5;
    return `inset(${(t + insetPad).toFixed(2)}px ${(r + insetPad).toFixed(2)}px ${(b + insetPad).toFixed(2)}px ${(l + insetPad).toFixed(2)}px round ${Math.max(0, rad - insetPad).toFixed(2)}px)`;
  });

  // Border fades out cleanly during first half of shrink (invisible in capsule state)
  const borderOpacity = useTransform(
    scrollYProgress,
    [0, shrinkStart, shrinkBorderEnd, 1],
    [1, 1, 0, 0],
    { clamp: true },
  );

  // Capsule stays 100% opaque at p = 1 so it scrolls upward naturally off screen with the page
  const capsuleShellOpacity = useMotionValue(1);

  // End capsule label fades in during shrink and stays visible to scroll away with the capsule
  const endLabelStart = shrinkStart + (1 - shrinkStart) * 0.55;
  const endLabelPeak = shrinkStart + (1 - shrinkStart) * 0.78;
  const capsuleLabelOpacity = useTransform(
    scrollYProgress,
    [0, endLabelStart, endLabelPeak, 1],
    [0, 0, 1, 1],
    { clamp: true },
  );

  // Content fades in during last 40% of EMERGE and out during first 35% of SHRINK
  const emergeContentStart = emergeEnd * 0.6;
  const shrinkContentEnd = shrinkStart + (1 - shrinkStart) * 0.35;
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, emergeContentStart, emergeEnd, shrinkStart, shrinkContentEnd, 1],
    [0, 0, 1, 1, 0, 0],
    { clamp: true },
  );

  const chapterProgressRatio = useTransform(
    scrollYProgress,
    [emergeEnd, shrinkStart],
    [0, 1],
    { clamp: true },
  );

  const colorStops = useMemo(
    () => buildBackgroundColorStops(chapters, emergeEnd, shrinkStart),
    [chapters, emergeEnd, shrinkStart],
  );
  const bgColor = useTransform(
    scrollYProgress,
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
        count <= 1
          ? emergeEnd
          : emergeEnd +
            (clampedIndex / (count - 1)) * (shrinkStart - emergeEnd);

      const sectionTop = window.scrollY + section.getBoundingClientRect().top;
      // With offset ["start end", "end end"], totalTravel = section.offsetHeight starting at (sectionTop - stageHeight)
      const targetScrollY =
        sectionTop - stageSize.height + section.offsetHeight * targetProgress;

      window.scrollTo({
        top: targetScrollY,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    },
    [count, emergeEnd, reducedMotion, sectionRef, shrinkStart, stageSize.height],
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
    capsuleLabelOpacity,
    contentOpacity,
    chapterProgressRatio,
    bgColor,
    activeIndex,
    revealedMask,
    scrollToChapter,
  };
}

export default useJourneyProgress;
