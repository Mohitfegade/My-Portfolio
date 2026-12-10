import type { Chapter } from "@/types/journey";
import { isDevMode, isTodo } from "./todo";

export const CHAPTER_COLORS = [
  "#19b573",
  "#dc4e2f",
  "#2b54eb",
  "#ebc747",
] as const;

export const BAR_SIDE_INSET_VW = 5;
export const BAR_RADIUS = 40;
export const BAR_START_HEIGHT = 56;
export const PANEL_INSET = 12;
export const PANEL_TOP = 76;
export const PANEL_BOTTOM = 16;
export const PANEL_RADIUS = 36;
export const CAPSULE_W = 168;
export const CAPSULE_H = 56;
export const CAPSULE_RADIUS = 28;
export const CAPSULE_LEFT = 12;

export const PHASE = {
  emerge: 0.12,
  shrink: 0.88,
} as const;

export const SPRING = {
  stiffness: 120,
  damping: 30,
  mass: 0.4,
} as const;

export const MIN_PRODUCTION_CHAPTERS = 2;

export function getChapterColor(index: number): string {
  const safeIdx =
    ((index % CHAPTER_COLORS.length) + CHAPTER_COLORS.length) %
    CHAPTER_COLORS.length;
  return CHAPTER_COLORS[safeIdx];
}

export function getVisibleJourneyChapters(
  chapters: readonly Chapter[],
  devMode: boolean = isDevMode(),
): Chapter[] {
  if (devMode) {
    return [...chapters];
  }
  return chapters.filter((chapter) => !isTodo(chapter.story));
}

export function shouldRenderJourneySection(
  chapters: readonly Chapter[],
  devMode: boolean = isDevMode(),
): boolean {
  if (devMode) {
    return chapters.length > 0;
  }
  return getVisibleJourneyChapters(chapters, false).length >= MIN_PRODUCTION_CHAPTERS;
}
