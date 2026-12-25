/**
 * All tunable constants for the Hero free-space tag cursor effect.
 * Smaller, two-line, readable tags with POP -> HOLD -> RELEASE -> FALL -> FADE phases.
 * Colors are read dynamically from the site's CSS custom properties (`--bg`, `--ink`, `--accent`).
 */

export const TAG_LINES: readonly (readonly string[])[] = [
  ["FULL-STACK", "DEVELOPER"],
];

/** @deprecated Use TAG_LINES instead. */
export const TAG_TEXTS: readonly string[] = ["Full-Stack Developer"];

export const TAG_FONT_PX = 10.5;
export const TAG_FONT_MIN_PX = 9.5;
export const TAG_FONT_WEIGHT = 600;
export const TAG_LINE_HEIGHT = 1.15;
export const TAG_LETTER_SPACING_EM = 0.04;
export const TAG_PAD: readonly [number, number] = [10, 6];
export const TAG_RADIUS = 5;
export const TAG_BORDER_PX = 1.5;

export function getSizeScale(viewportWidth: number): number {
  return Math.max(0.85, Math.min(1.1, viewportWidth / 1920));
}

export const CONFETTI_PER_TAG = 2;
export const CONFETTI_EVERY_N_SPAWNS = 3;
export const CONFETTI_MIN_W = 8;
export const CONFETTI_MAX_W = 12;
export const CONFETTI_MIN_H = 4;
export const CONFETTI_MAX_H = 6;
export const CONFETTI_LIFE_MS: readonly [number, number] = [1100, 1500];

export const PHASES = {
  POP_MS: 120,
  READ_HOLD_MS: 1000,
  RELEASE_MS: 450,
  FADE_START_MS: 1700,
} as const;

export const HOLD_GRAVITY_FACTOR = 0.08;
export const HOLD_DRAG = 2.2;
export const HOLD_SWAY_AMP = 6;
export const HOLD_SWAY_FREQ = 1.6;
export const HOLD_TILT_DEG = 6;
export const HOLD_WOBBLE_DEG = 2;

export const GRAVITY = 620;
export const DRAG = 0.55;
export const INIT_VY: readonly [number, number] = [-90, -40];
export const INIT_VX_FROM_POINTER = 0.06;
export const INIT_VX_SPREAD = 18;

export const SPIN: readonly [number, number] = [-1.0, 1.0];
export const SPIN_DAMPING = 0.4;
export const SWAY_AMP = 10;
export const SWAY_FREQ = 2.0;

export const LIFE_MS: readonly [number, number] = [2700, 3100];
export const FINAL_SCALE = 0.9;

export const MAX_TAGS_ALIVE = 12;
export const MAX_TAGS_MED = 8;
export const MAX_TAGS_LOW = 5;

export const MAX_CONFETTI_ALIVE = 14;
export const MAX_CONFETTI_MED = 8;
export const MAX_CONFETTI_LOW = 0;

/** @deprecated Kept for compatibility; use MAX_TAGS_ALIVE / MAX_CONFETTI_ALIVE. */
export const MAX_PARTICLES = MAX_TAGS_ALIVE + MAX_CONFETTI_ALIVE;

export const SPAWN_DIST = 170;
export const SPAWN_MIN_INTERVAL_MS = 150;
export const SPAWN_MAX_PER_SEC = 4;
export const MIN_POINTER_SPEED = 40;
export const TAG_MIN_SPACING = 72;
export const SPAWN_NUDGE_MAX_PX = 40;

export const LAYER: "behind" | "front" = "behind";

export const MASK_SCALE = 1 / 8;
export const MASK_MAX_W = 320;
export const MASK_MAX_H = 200;
export const MASK_MARGIN_PX = 24;
export const MASK_ALPHA_THRESHOLD = 40;
export const MASK_REBUILD_DEBOUNCE_MS = 200;

export const TOUCH_TAP_BURST = true;
export const TOUCH_TAP_COUNT = 2;
export const TOUCH_TAP_STAGGER_MS = 200;

export const INTRO_BURST = true;
export const INTRO_BURST_SESSION_KEY = "msf_hero_tags_intro_v1";
export const INTRO_BURST_DELAY_MS = 600;
export const INTRO_BURST_COUNT = 4;
export const INTRO_BURST_STAGGER_MS = 260;
export const INTRO_BURST_UPPER_FRACTION = 0.6;
export const INTRO_BURST_MAX_TRIES = 40;

export const REDUCED_MOTION_BEHAVIOR = "off" as const;

/** CSS variable names for palette tokens (never hardcode hex colors here). */
export const TOKEN_BG = "--bg";
export const TOKEN_INK = "--ink";
export const TOKEN_ACCENT = "--accent";

/** Preloader done event name (read-only contract from lib/preloader). */
export const PRELOADER_DONE_EVENT_NAME = "preloader:done";
