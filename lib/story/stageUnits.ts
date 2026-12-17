/**
 * Viewport-relative cutting-mat coordinate system (SPEC 1 & SPEC 2).
 * Unit `c = stageHeight / 13.9` (~62.37px at 1918x867).
 */

export const C_DIVISOR = 13.9;

export const MAT_INSETS = {
  leftPct: 7.7,
  rightPct: 7.7,
  topPct: 8.1,
  bottomPct: 11.4,
} as const;

export const RULER_POS = {
  topPct: 5.7,
  bottomPct: 90.5,
  leftPct: 6.4,
  rightPct: 93.6,
  rowCount: 10,
} as const;

export const BOOK_ANCHOR = {
  centerXPct: 49.3,
  centerYPct: 50.2,
} as const;

export const CLOSED_BOOK_C = {
  width: 6.92,
  height: 9.57,
  radiusRight: 0.45,
  radiusLeft: 0.1,
  spineWidth: 0.6,
  monogramWidth: 3.7,
  monogramCenterYPct: 48,
} as const;

export const OPEN_SPREAD_C = {
  pageWidth: 7.15,
  pageHeight: 10.0,
  spreadWidth: 14.3,
  radiusOuter: 0.35,
  radiusInner: 0.08,
} as const;

export const CONTROLS_C = {
  chevronSizePx: 44,
  chevronEdgeInsetPct: 3.2,
} as const;

/** Returns a CSS calc length scaled to the stage unit `c = stageHeight / 13.9`. */
export function c(units: number): string {
  return `calc(${units} * var(--c, calc(100cqh / 13.9)))`;
}
