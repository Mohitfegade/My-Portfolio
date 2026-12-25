/**
 * Single source of truth for the preloader video + water-ripple handoff.
 */

export const PRELOADER_ASSETS = {
  mp4: "/preloader/preloader.mp4",
  webm: "/preloader/preloader.webm",
  firstStill: "/preloader/preloader-first.webp",
  lastStill: "/preloader/preloader-last.webp",
  meta: "/preloader/meta.json",
} as const;

export const PRELOADER_SESSION_KEY = "msf_preloader_seen_v1";
export const PRELOADER_DONE_EVENT = "preloader:done";

/** Hard cap for the video phase only (ms). */
export const VIDEO_MAX_MS = 4800;

/** Water-ripple exit transition duration (ms). */
export const RIPPLE_MS = 1100;

/** Start the ripple slightly before the video ends while holding the final frame. */
export const RIPPLE_START_BEFORE_END_MS = 150;

/** Normalized UV coordinate [0..1] where the water ripple originates. */
export const RIPPLE_CENTER: readonly [number, number] = [0.5, 0.52];

export const RIPPLE_AMPLITUDE = 0.018;
export const RIPPLE_FREQ = 55;
export const RIPPLE_WIDTH = 0.12;
export const RIPPLE_DECAY = 7.0;
export const RIPPLE_GLOW = 0.35;
export const RIPPLE_EDGE_WOBBLE = 0.012;

/** Viewport vs video aspect ratio mismatch threshold (relative difference). */
export const MATCH_ASPECT_TOLERANCE = 0.12;

/** Softer transition front width used when aspect ratios differ significantly. */
export const MISMATCH_WIDTH = 0.22;

/** Absolute hard cap for video + ripple combined (ms). */
export const TOTAL_CAP_MS = 6200;

/** Max wait for the live hero to finish painting before running the ripple anyway (ms). */
export const HERO_READY_MAX_WAIT_MS = 1500;

/** Hold duration for the frozen last-frame still in fallback paths (ms). */
export const FALLBACK_STILL_HOLD_MS = 400;

/** Cross-fade duration for prefers-reduced-motion (ms). */
export const REDUCED_MOTION_FADE_MS = 300;

/** Fade-in duration for hero shader / cursor after preloader:done (ms). */
export const HANDOFF_EFFECTS_FADE_MS = 600;
