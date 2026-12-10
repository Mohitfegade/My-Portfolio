import type { Transition, Variants } from "framer-motion";

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_SPRING: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

export const MOUSE_SPRING_CONFIG = {
  stiffness: 180,
  damping: 24,
  mass: 0.6,
} as const;

export const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: MOTION_EASE },
  },
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

/** Phase 1.2 hero entrance sequence delays (seconds). */
export const HERO_SEQUENCE_DELAYS = {
  headlineLine1: 0,
  headlineLine2: 0.15,
  decor: 0.25,
  portrait: 0.3,
  navbar: 0.6,
  particles: 1.0,
} as const;

/** Delay before ambient particles start drifting after the portrait lands. */
export const PARTICLE_START_DELAY = HERO_SEQUENCE_DELAYS.particles;

export function getDelayedTransition(
  delay: number,
  duration = 0.65
): Transition {
  return {
    duration,
    delay,
    ease: MOTION_EASE,
  };
}

export const reducedMotionVariant: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.01 },
  },
};

interface EntranceOffset {
  x?: number;
  y?: number;
  scale?: number;
}

function createEntranceVariants(
  hiddenOffset: EntranceOffset,
  delay: number,
  duration: number
): Variants {
  return {
    hidden: (reducedMotion?: boolean) =>
      reducedMotion ? { opacity: 0 } : { opacity: 0, ...hiddenOffset },
    visible: (reducedMotion?: boolean) =>
      reducedMotion
        ? { opacity: 1, transition: { duration: 0.01 } }
        : {
            opacity: 1,
            ...(hiddenOffset.x !== undefined ? { x: 0 } : {}),
            ...(hiddenOffset.y !== undefined ? { y: 0 } : {}),
            ...(hiddenOffset.scale !== undefined ? { scale: 1 } : {}),
            transition: getDelayedTransition(delay, duration),
          },
  };
}

export type HeadlineLineIndex = 0 | 1;

export type HeadlineLineCustom =
  | HeadlineLineIndex
  | number
  | boolean
  | {
      index?: HeadlineLineIndex | number;
      reducedMotion?: boolean;
    };

function resolveHeadlineLineCustom(custom?: HeadlineLineCustom): {
  index: number;
  reducedMotion: boolean;
} {
  if (typeof custom === "boolean") {
    return { index: 0, reducedMotion: custom };
  }
  if (typeof custom === "number") {
    return { index: custom, reducedMotion: false };
  }
  if (custom && typeof custom === "object") {
    return {
      index: typeof custom.index === "number" ? custom.index : 0,
      reducedMotion: Boolean(custom.reducedMotion),
    };
  }
  return { index: 0, reducedMotion: false };
}

function getHeadlineLineDelay(index: number): number {
  if (index <= 0) return HERO_SEQUENCE_DELAYS.headlineLine1;
  if (index === 1) return HERO_SEQUENCE_DELAYS.headlineLine2;
  const step =
    HERO_SEQUENCE_DELAYS.headlineLine2 - HERO_SEQUENCE_DELAYS.headlineLine1;
  return index * step;
}

/**
 * Line-by-line mask reveal (`y: "105%" -> "0%"`) for the 2-line hero headline.
 * Accepts `custom` as line index (`0 | 1`) or `{ index, reducedMotion }`.
 */
export const heroHeadlineLineVariants: Variants = {
  hidden: (custom?: HeadlineLineCustom) => {
    const { reducedMotion } = resolveHeadlineLineCustom(custom);
    return reducedMotion ? { opacity: 0, y: "0%" } : { opacity: 1, y: "105%" };
  },
  visible: (custom?: HeadlineLineCustom) => {
    const { index, reducedMotion } = resolveHeadlineLineCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 1,
        y: "0%",
        transition: { duration: 0.01 },
      };
    }

    return {
      opacity: 1,
      y: "0%",
      transition: getDelayedTransition(getHeadlineLineDelay(index), 0.65),
    };
  },
};

/** Ambient decor and scroll cue fade in at 0.25s. */
export const heroDecorVariants: Variants = createEntranceVariants(
  {},
  HERO_SEQUENCE_DELAYS.decor,
  0.55
);

/** Portrait rises into frame at 0.3s. */
export const heroPortraitVariants: Variants = createEntranceVariants(
  { y: 56, scale: 0.98 },
  HERO_SEQUENCE_DELAYS.portrait,
  0.75
);

/** Top navbar drops in at 0.6s. */
export const navbarVariants: Variants = createEntranceVariants(
  { y: -20 },
  HERO_SEQUENCE_DELAYS.navbar,
  0.55
);
