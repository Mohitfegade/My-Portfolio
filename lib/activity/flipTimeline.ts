/**
 * Single source of truth for the multi-platform activity flip choreography:
 * durations, delays, easing, and responsive card layout tokens.
 */

export const FLIP_EASING = "cubic-bezier(0.65, 0, 0.35, 1)" as const;
export const FLIP_TOTAL_MS = 1100;

/* Header crossfade / slide */
export const HEADER_OUT_START_MS = 0;
export const HEADER_OUT_DURATION_MS = 250;
export const HEADER_IN_START_MS = 250;
export const HEADER_IN_DURATION_MS = 300;
export const HEADER_SLIDE_PX = 8;

/* Avatar 3D coin flip */
export const AVATAR_FLIP_START_MS = 0;
export const AVATAR_FLIP_DURATION_MS = 800;
export const AVATAR_FLIP_MID_SCALE = 0.96;
export const AVATAR_PERSPECTIVE_PX = 900;

/* Center activity ring retract -> extend + center numeral roll */
export const RING_RETRACT_START_MS = 0;
export const RING_RETRACT_DURATION_MS = 420;
export const RING_SWEEP_STAGGER_TOTAL_MS = 350;
export const RING_EXTEND_START_MS = 380;
export const RING_EXTEND_DURATION_MS = 520;
export const RING_CENTER_ROLL_START_MS = 200;
export const RING_CENTER_ROLL_DURATION_MS = 700;

/* Category / metric rows */
export const ROW_H = 56;
export const MAX_ROWS = 6;
export const ROW_FLIP_BASE_DELAY_MS = 100;
export const ROW_FLIP_STAGGER_MS = 50;
export const ROW_FLIP_DURATION_MS = 600;

/* Weekday bars */
export const BARS_STAGGER_MS = 30;
export const BARS_OUT_DURATION_MS = 250;
export const BARS_IN_START_MS = 300;
export const BARS_IN_DURATION_MS = 350;

/* Bottom stats cells */
export const STATS_START_MS = 250;
export const STATS_STAGGER_MS = 40;
export const STATS_CELL_DURATION_MS = 640;
export const STATS_TOTAL_END_MS = 1090;

/* Reduced motion & mobile container height transitions */
export const REDUCED_MOTION_FADE_MS = 200;
export const MOBILE_HEIGHT_DURATION_MS = 600;

/* Responsive card height tokens (desktop >= 1024px, tablet 768-1023px) */
export const CARD_HEIGHT_DESKTOP_PX = 540;
export const CARD_HEIGHT_TABLET_PX = 760;

/** Scales a millisecond timing token by the active speed factor (e.g. slow-motion). */
export function scaleMs(ms: number, speedFactor = 1): number {
  return Math.round(ms * speedFactor);
}
