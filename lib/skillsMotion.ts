import type { Transition, Variants } from "framer-motion";

export const SKILLS_EASE = [0.22, 1, 0.36, 1] as const;

export const TILE_SPRING: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 24,
  mass: 0.85,
};

export const TAG_SPRING: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 22,
  mass: 0.7,
};

export const VACUUM_SPRING: Transition = {
  type: "spring",
  stiffness: 240,
  damping: 20,
  mass: 0.9,
};

export const TAB_PILL_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 30,
};

export const TAB_SWITCH_DURATION = 0.2;
export const TILE_STAGGER_STEP = 0.024;
export const TILE_STAGGER_MAX_DELAY = 0.36;

export const REDUCED_MOTION_TRANSITION: Transition = {
  duration: 0.01,
};

export const TAB_EXIT_TRANSITION: Transition = {
  duration: TAB_SWITCH_DURATION,
  ease: SKILLS_EASE,
};

export function getReducedMotionTransition(
  transition: Transition,
  reducedMotion?: boolean | null
): Transition {
  return reducedMotion ? REDUCED_MOTION_TRANSITION : transition;
}

export function getTabSwitchTransition(
  reducedMotion?: boolean | null
): Transition {
  return getReducedMotionTransition(TAB_EXIT_TRANSITION, reducedMotion);
}

export function getTileStaggerDelay(
  index = 0,
  reducedMotion?: boolean | null
): number {
  if (reducedMotion) return 0;
  return Math.min(Math.max(0, index) * TILE_STAGGER_STEP, TILE_STAGGER_MAX_DELAY);
}

export const tabPanelVariants: Variants = {
  initial: (reducedMotion: boolean = false) =>
    reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 },
  animate: (reducedMotion: boolean = false) =>
    reducedMotion
      ? {
          opacity: 1,
          scale: 1,
          transition: REDUCED_MOTION_TRANSITION,
        }
      : {
          opacity: 1,
          scale: 1,
          transition: { duration: TAB_SWITCH_DURATION, ease: SKILLS_EASE },
        },
  exit: (reducedMotion: boolean = false) =>
    reducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          opacity: 0,
          scale: 0.88,
          transition: TAB_EXIT_TRANSITION,
        },
};

export interface TileEntranceCustom {
  index?: number;
  reducedMotion?: boolean;
}

function normalizeTileEntranceCustom(
  custom: TileEntranceCustom | boolean = {}
): { index: number; reducedMotion: boolean } {
  if (typeof custom === "boolean") {
    return { index: 0, reducedMotion: custom };
  }
  return {
    index: custom.index ?? 0,
    reducedMotion: Boolean(custom.reducedMotion),
  };
}

export const tileEntranceVariants: Variants = {
  initial: (custom: TileEntranceCustom | boolean = {}) => {
    const { reducedMotion } = normalizeTileEntranceCustom(custom);
    return reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.84 };
  },
  animate: (custom: TileEntranceCustom | boolean = {}) => {
    const { index, reducedMotion } = normalizeTileEntranceCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 1,
        scale: 1,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }
    return {
      opacity: 1,
      scale: 1,
      transition: {
        ...TILE_SPRING,
        delay: getTileStaggerDelay(index, false),
      },
    };
  },
  exit: (custom: TileEntranceCustom | boolean = {}) => {
    const { reducedMotion } = normalizeTileEntranceCustom(custom);
    return reducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          opacity: 0,
          scale: 0.88,
          transition: TAB_EXIT_TRANSITION,
        };
  },
};

export const tilePopVariants: Variants = {
  idle: { scale: 1 },
  pop: (reducedMotion: boolean = false) =>
    reducedMotion
      ? { scale: 1, transition: REDUCED_MOTION_TRANSITION }
      : {
          scale: [1, 1.18, 0.94, 1],
          transition: { duration: 0.28, ease: SKILLS_EASE },
        },
};

export const burstRingVariants: Variants = {
  initial: (reducedMotion: boolean = false) =>
    reducedMotion ? { opacity: 0 } : { scale: 0.35, opacity: 0.9 },
  animate: (reducedMotion: boolean = false) =>
    reducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          scale: 2.15,
          opacity: 0,
          transition: { duration: 0.44, ease: SKILLS_EASE },
        },
  exit: { opacity: 0, transition: REDUCED_MOTION_TRANSITION },
};

export interface BurstSparkCustom {
  x?: number;
  y?: number;
  rotate?: number;
  delay?: number;
  reducedMotion?: boolean;
}

export const burstSparkVariants: Variants = {
  initial: { x: 0, y: 0, scale: 0.4, rotate: 0, opacity: 0 },
  animate: (custom: BurstSparkCustom = {}) =>
    custom.reducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          x: custom.x ?? 0,
          y: custom.y ?? -28,
          scale: [0.4, 1.05, 0.5],
          rotate: custom.rotate ?? 0,
          opacity: [0, 1, 0],
          transition: {
            duration: 0.46,
            delay: custom.delay ?? 0,
            ease: SKILLS_EASE,
          },
        },
  exit: { opacity: 0, transition: REDUCED_MOTION_TRANSITION },
};

export const vacuumEntranceVariants: Variants = {
  initial: (reducedMotion: boolean = false) =>
    reducedMotion ? { opacity: 0 } : { x: 32, y: 18, scale: 0.86, opacity: 0 },
  animate: (reducedMotion: boolean = false) =>
    reducedMotion
      ? {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          transition: REDUCED_MOTION_TRANSITION,
        }
      : {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          transition: VACUUM_SPRING,
        },
  exit: (reducedMotion: boolean = false) =>
    reducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          x: 24,
          y: 14,
          scale: 0.88,
          opacity: 0,
          transition: { duration: 0.2, ease: SKILLS_EASE },
        },
};

export const tooltipVariants: Variants = {
  initial: (reducedMotion: boolean = false) =>
    reducedMotion ? { opacity: 0 } : { y: 6, scale: 0.96, opacity: 0 },
  animate: (reducedMotion: boolean = false) =>
    reducedMotion
      ? {
          y: 0,
          scale: 1,
          opacity: 1,
          transition: REDUCED_MOTION_TRANSITION,
        }
      : {
          y: 0,
          scale: 1,
          opacity: 1,
          transition: { duration: 0.18, ease: SKILLS_EASE },
        },
  exit: (reducedMotion: boolean = false) =>
    reducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          y: 4,
          scale: 0.97,
          opacity: 0,
          transition: { duration: 0.12, ease: SKILLS_EASE },
        },
};
