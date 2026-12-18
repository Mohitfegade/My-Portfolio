/** Re-export TURN motion constants + controller timings (single source of truth). */
export { TURN } from "@/lib/book/turnMath";

export const AUTO_OPEN_DELAY_MS = 1500;
export const AUTO_OPEN_THRESHOLD = 0.6;
export const BACK_COVER_RESET_DELAY_MS = 2500;
export const REDUCED_MOTION_FADE_MS = 200;
export const TAB_CHAIN_MAX_LEAVES = 3;
export const TAB_CHAIN_STAGGER_MS = 120;
export const TURN_EASING = "cubic-bezier(.45, 0, .2, 1)";

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

