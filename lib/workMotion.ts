import type { TargetAndTransition, Transition, Variants } from "framer-motion";

export const WORK_EASE = [0.22, 1, 0.36, 1] as const;

export const WORK_VIEWPORT = {
  once: true,
  amount: 0.2,
} as const;

export const WORK_ENTRANCE_DELAYS = {
  townDelayChildren: 0.05,
  townStagger: 0.09,
  buildingStagger: 0.09,
  studentBaseDelay: 0.14,
  studentStagger: 0.07,
} as const;

const REDUCED_MOTION_TRANSITION: Transition = {
  duration: 0.01,
};

const TRANSFORM_KEYS = new Set([
  "x",
  "y",
  "z",
  "translateX",
  "translateY",
  "translateZ",
  "scale",
  "scaleX",
  "scaleY",
  "scaleZ",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "skew",
  "skewX",
  "skewY",
  "originX",
  "originY",
  "originZ",
]);

function resolveFinalOpacity(value: unknown, fallback: number): number {
  if (typeof value === "number") return value;
  if (Array.isArray(value) && value.length > 0) {
    const last = value[value.length - 1];
    return typeof last === "number" ? last : fallback;
  }
  return fallback;
}

function sanitizeReducedTarget(
  target: TargetAndTransition,
  stateKey: string
): TargetAndTransition {
  const sanitized: Record<string, unknown> = {};

  for (const [prop, val] of Object.entries(target)) {
    if (prop === "transition" || TRANSFORM_KEYS.has(prop)) {
      continue;
    }

    if (prop === "opacity") {
      sanitized.opacity = resolveFinalOpacity(
        val,
        stateKey === "hidden" ? 0 : 1
      );
      continue;
    }

    // Collapse any non-transform keyframe arrays to their resting value.
    sanitized[prop] = Array.isArray(val) ? val[val.length - 1] : val;
  }

  if (stateKey !== "hidden" || "transition" in target) {
    sanitized.transition = REDUCED_MOTION_TRANSITION;
  }

  return sanitized as TargetAndTransition;
}

/**
 * Returns a reduced-motion-safe copy of any Framer Motion `Variants` object.
 * Strips transform offsets, cancels infinite ambient loops, and snaps opacity
 * transitions to 10ms when `reducedMotion` is true.
 */
export function getReducedMotionVariants(
  variants: Variants,
  reducedMotion = false
): Variants {
  if (!reducedMotion) {
    return variants;
  }

  const reduced: Variants = {};

  for (const [stateKey, entry] of Object.entries(variants)) {
    if (typeof entry === "function") {
      reduced[stateKey] = (...args: Parameters<typeof entry>) =>
        sanitizeReducedTarget(
          entry(...args) as TargetAndTransition,
          stateKey
        );
    } else if (entry && typeof entry === "object") {
      reduced[stateKey] = sanitizeReducedTarget(
        entry as TargetAndTransition,
        stateKey
      );
    }
  }

  return reduced;
}

export const townContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: WORK_ENTRANCE_DELAYS.townStagger,
      delayChildren: WORK_ENTRANCE_DELAYS.townDelayChildren,
    },
  },
};

export type BuildingRiseCustom =
  | number
  | {
      index?: number;
      reducedMotion?: boolean;
    };

function resolveBuildingRiseCustom(custom?: BuildingRiseCustom): {
  index: number;
  reducedMotion: boolean;
} {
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

/**
 * Scroll-triggered building entrance: rises from ground (`y: 32 -> 0`) in a
 * staggered wave. Accepts `custom` as building index or `{ index, reducedMotion }`.
 */
export const buildingRiseVariants: Variants = {
  hidden: (custom?: BuildingRiseCustom) => {
    const { reducedMotion } = resolveBuildingRiseCustom(custom);
    return reducedMotion ? { opacity: 0 } : { opacity: 0, y: 32 };
  },
  visible: (custom?: BuildingRiseCustom) => {
    const { index, reducedMotion } = resolveBuildingRiseCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 1,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }

    return {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.58,
        delay: Math.max(0, index) * WORK_ENTRANCE_DELAYS.buildingStagger,
        ease: WORK_EASE,
      },
    };
  },
};

export const cloudFadeVariants: Variants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.7,
      ease: WORK_EASE,
    },
  },
};

export type StudentWalkInCustom =
  | number
  | {
      index?: number;
      direction?: 1 | -1;
      edge?: "left" | "right";
      offsetX?: number;
      reducedMotion?: boolean;
    };

function resolveStudentWalkInCustom(custom?: StudentWalkInCustom): {
  index: number;
  startX: number;
  reducedMotion: boolean;
} {
  if (typeof custom === "number") {
    const index = Number.isFinite(custom) ? custom : 0;
    // Left-half projects walk in from the left scene edge; right-half from right.
    const startX = index < 2 ? -72 : 72;
    return { index, startX, reducedMotion: false };
  }

  if (custom && typeof custom === "object") {
    const index = typeof custom.index === "number" ? custom.index : 0;
    let startX = index < 2 ? -72 : 72;

    if (typeof custom.offsetX === "number") {
      startX = custom.offsetX;
    } else if (custom.edge === "left") {
      startX = -72;
    } else if (custom.edge === "right") {
      startX = 72;
    } else if (custom.direction === 1) {
      startX = -72;
    } else if (custom.direction === -1) {
      startX = 72;
    }

    return {
      index,
      startX,
      reducedMotion: Boolean(custom.reducedMotion),
    };
  }

  return { index: 0, startX: -72, reducedMotion: false };
}

/**
 * Scroll-triggered entrance for students walking in from the scene edges
 * toward their assigned buildings.
 */
export const studentWalkInVariants: Variants = {
  hidden: (custom?: StudentWalkInCustom) => {
    const { startX, reducedMotion } = resolveStudentWalkInCustom(custom);
    return reducedMotion ? { opacity: 0 } : { opacity: 0, x: startX, y: 10 };
  },
  visible: (custom?: StudentWalkInCustom) => {
    const { index, reducedMotion } = resolveStudentWalkInCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 1,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }

    return {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: 0.42,
        delay:
          WORK_ENTRANCE_DELAYS.studentBaseDelay +
          Math.max(0, index) * WORK_ENTRANCE_DELAYS.studentStagger,
        ease: WORK_EASE,
      },
    };
  },
};

export const windowFlickerTransition: Transition = {
  duration: 0.28,
  ease: WORK_EASE,
};

export function getWindowFlickerTransition(
  windowIndex = 0,
  reducedMotion = false
): Transition {
  if (reducedMotion) {
    return REDUCED_MOTION_TRANSITION;
  }

  const idx = Math.max(0, Math.floor(windowIndex));
  return {
    duration: 9.5 + (idx % 4) * 2.1,
    delay: (idx % 5) * 1.8,
    repeat: Infinity,
    repeatDelay: 8 + (idx % 3) * 3.5,
    times: [0, 0.78, 0.83, 0.88, 0.93, 1],
    ease: "easeInOut",
  };
}

/**
 * Ambient occasional window flicker (opacity-only) plus steady `dim`/`lit` states.
 */
export const windowFlickerVariants: Variants = {
  dim: {
    opacity: 0.35,
    transition: windowFlickerTransition,
  },
  lit: {
    opacity: 1,
    transition: windowFlickerTransition,
  },
  flicker: (windowIndex = 0) => ({
    opacity: [0.35, 0.35, 0.62, 0.38, 0.58, 0.35],
    transition: getWindowFlickerTransition(Number(windowIndex) || 0, false),
  }),
};

/**
 * Ambient bird crossing loop: 18s flight + 12s rest = 30s full cycle.
 * Uses transform (`x`, `y`) and `opacity` only.
 */
export const birdPassVariants: Variants = {
  hidden: { opacity: 0, x: -40, y: 0 },
  visible: (delayOffset = 0) => ({
    opacity: [0, 0.72, 0.72, 0],
    x: [-40, 140, 320, 500],
    y: [0, -7, -2, -10],
    transition: {
      duration: 18,
      delay: Math.max(0, Number(delayOffset) || 0),
      repeat: Infinity,
      repeatDelay: 12,
      times: [0, 0.12, 0.88, 1],
      ease: "linear",
    },
  }),
};

export type CafeSteamCustom =
  | number
  | {
      index?: number;
      warm?: boolean;
      reducedMotion?: boolean;
    };

function resolveCafeSteamCustom(custom?: CafeSteamCustom): {
  index: number;
  warm: boolean;
  reducedMotion: boolean;
} {
  if (typeof custom === "number") {
    return {
      index: Math.max(0, Number(custom) || 0),
      warm: false,
      reducedMotion: false,
    };
  }
  if (custom && typeof custom === "object") {
    return {
      index: Math.max(0, Number(custom.index) || 0),
      warm: Boolean(custom.warm),
      reducedMotion: Boolean(custom.reducedMotion),
    };
  }
  return { index: 0, warm: false, reducedMotion: false };
}

/**
 * Ambient tiny cafe steam wisps rising gently above the cafe roof/cup.
 * Uses transform (`x`, `y`, `scale`) and `opacity` only.
 */
export const cafeSteamVariants: Variants = {
  hidden: { opacity: 0, x: 0, y: 4, scale: 0.88 },
  visible: (custom?: CafeSteamCustom) => {
    const { index, warm, reducedMotion } = resolveCafeSteamCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 0,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }

    const drift = index % 2 === 0 ? 3.5 : -3.5;
    return {
      opacity: warm ? [0, 0.5, 0.28, 0] : [0, 0.42, 0.22, 0],
      x: [0, drift, -drift * 0.5, drift * 0.7],
      y: warm ? [4, -7, -17, -28] : [4, -5, -13, -21],
      scale: warm ? [0.85, 1, 1.12, 1.2] : [0.88, 1, 1.1, 1.16],
      transition: {
        duration: warm ? 5.2 + (index % 3) * 0.45 : 4.8,
        delay: index * 1.1,
        repeat: Infinity,
        repeatDelay: warm ? 0.7 : 0.8,
        ease: "easeOut",
      },
    };
  },
};

export type FireflyCustom =
  | number
  | {
      index?: number;
      driftX?: number;
      driftY?: number;
      duration?: number;
      delay?: number;
      reducedMotion?: boolean;
    };

function resolveFireflyCustom(custom?: FireflyCustom): {
  index: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
  reducedMotion: boolean;
} {
  const isObj = Boolean(custom && typeof custom === "object");
  const idx =
    typeof custom === "number"
      ? Math.max(0, Math.floor(custom))
      : isObj && typeof (custom as { index?: number }).index === "number"
        ? Math.max(0, Math.floor((custom as { index?: number }).index ?? 0))
        : 0;

  const sign = idx % 2 === 0 ? 1 : -1;
  const defaultDriftX = sign * (8 + (idx % 3) * 4);
  const defaultDriftY = 10 + (idx % 4) * 3;
  const defaultDuration = 7.2 + (idx % 4) * 0.95;
  const defaultDelay = (idx % 5) * 0.85;

  if (!isObj) {
    return {
      index: idx,
      driftX: defaultDriftX,
      driftY: defaultDriftY,
      duration: defaultDuration,
      delay: defaultDelay,
      reducedMotion: false,
    };
  }

  const obj = custom as Exclude<FireflyCustom, number>;
  return {
    index: idx,
    driftX: typeof obj.driftX === "number" ? obj.driftX : defaultDriftX,
    driftY: typeof obj.driftY === "number" ? obj.driftY : defaultDriftY,
    duration: typeof obj.duration === "number" ? obj.duration : defaultDuration,
    delay: typeof obj.delay === "number" ? obj.delay : defaultDelay,
    reducedMotion: Boolean(obj.reducedMotion),
  };
}

/**
 * Ambient evening fireflies: slow transform X/Y drift + gentle opacity fade in/out.
 * Disabled under reduced motion.
 */
export const fireflyVariants: Variants = {
  hidden: { opacity: 0, x: 0, y: 0 },
  visible: (custom?: FireflyCustom) => {
    const { driftX, driftY, duration, delay, reducedMotion } =
      resolveFireflyCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 0,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }

    return {
      opacity: [0, 0.9, 0.38, 0.85, 0],
      x: [0, driftX, -driftX * 0.65, driftX * 0.4, 0],
      y: [0, -driftY, -driftY * 0.35, -driftY * 1.15, 0],
      transition: {
        duration,
        delay,
        repeat: Infinity,
        repeatDelay: 1.4,
        times: [0, 0.24, 0.52, 0.78, 1],
        ease: "easeInOut",
      },
    };
  },
};

export type StarTwinkleCustom =
  | number
  | {
      index?: number;
      minOpacity?: number;
      maxOpacity?: number;
      duration?: number;
      delay?: number;
      reducedMotion?: boolean;
    };

function resolveStarTwinkleCustom(custom?: StarTwinkleCustom): {
  minOpacity: number;
  maxOpacity: number;
  duration: number;
  delay: number;
  reducedMotion: boolean;
} {
  const isObj = Boolean(custom && typeof custom === "object");
  const idx =
    typeof custom === "number"
      ? Math.max(0, Math.floor(custom))
      : isObj && typeof (custom as { index?: number }).index === "number"
        ? Math.max(0, Math.floor((custom as { index?: number }).index ?? 0))
        : 0;

  const defaultDuration = 3.2 + (idx % 4) * 0.5;
  const defaultDelay = (idx % 4) * 0.75;

  if (!isObj) {
    return {
      minOpacity: 0.3,
      maxOpacity: 1,
      duration: defaultDuration,
      delay: defaultDelay,
      reducedMotion: false,
    };
  }

  const obj = custom as Exclude<StarTwinkleCustom, number>;
  return {
    minOpacity: typeof obj.minOpacity === "number" ? obj.minOpacity : 0.3,
    maxOpacity: typeof obj.maxOpacity === "number" ? obj.maxOpacity : 1,
    duration: typeof obj.duration === "number" ? obj.duration : defaultDuration,
    delay: typeof obj.delay === "number" ? obj.delay : defaultDelay,
    reducedMotion: Boolean(obj.reducedMotion),
  };
}

/**
 * Ambient evening sky star twinkle: slow 3.2-4.8s opacity cycle, reduced-motion disabled.
 */
export const starTwinkleVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (custom?: StarTwinkleCustom) => {
    const { minOpacity, maxOpacity, duration, delay, reducedMotion } =
      resolveStarTwinkleCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 0.75,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }

    return {
      opacity: [
        minOpacity,
        maxOpacity,
        minOpacity + (maxOpacity - minOpacity) * 0.2,
        maxOpacity * 0.92,
        minOpacity,
      ],
      transition: {
        duration,
        delay,
        repeat: Infinity,
        times: [0, 0.35, 0.6, 0.82, 1],
        ease: "easeInOut",
      },
    };
  },
};

export type TvFlickerCustom =
  | number
  | {
      index?: number;
      duration?: number;
      delay?: number;
      reducedMotion?: boolean;
    };

function resolveTvFlickerCustom(custom?: TvFlickerCustom): {
  duration: number;
  delay: number;
  reducedMotion: boolean;
} {
  const isObj = Boolean(custom && typeof custom === "object");
  const idx =
    typeof custom === "number"
      ? Math.max(0, Math.floor(custom))
      : isObj && typeof (custom as { index?: number }).index === "number"
        ? Math.max(0, Math.floor((custom as { index?: number }).index ?? 0))
        : 0;

  const defaultDuration = 6.2 + (idx % 3) * 0.8;
  const defaultDelay = (idx % 3) * 1.1;

  if (!isObj) {
    return {
      duration: defaultDuration,
      delay: defaultDelay,
      reducedMotion: false,
    };
  }

  const obj = custom as Exclude<TvFlickerCustom, number>;
  return {
    duration: typeof obj.duration === "number" ? obj.duration : defaultDuration,
    delay: typeof obj.delay === "number" ? obj.delay : defaultDelay,
    reducedMotion: Boolean(obj.reducedMotion),
  };
}

/**
 * Subtle evening TV window flicker (opacity-only, reduced-motion disabled).
 */
export const tvFlickerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (custom?: TvFlickerCustom) => {
    const { duration, delay, reducedMotion } = resolveTvFlickerCustom(custom);
    if (reducedMotion) {
      return {
        opacity: 0.55,
        transition: REDUCED_MOTION_TRANSITION,
      };
    }

    return {
      opacity: [0.3, 0.72, 0.42, 0.82, 0.36, 0.65, 0.3],
      transition: {
        duration,
        delay,
        repeat: Infinity,
        times: [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1],
        ease: "easeInOut",
      },
    };
  },
};

/**
 * Transition helper for highlighting/lighting a building on hover or selection.
 */
export function getBuildingLitTransition(reducedMotion = false): Transition {
  if (reducedMotion) {
    return REDUCED_MOTION_TRANSITION;
  }

  return {
    duration: 0.35,
    ease: WORK_EASE,
  };
}

export const buildingLitVariants: Variants = {
  unlit: {
    opacity: 0.65,
    scale: 1,
    transition: getBuildingLitTransition(false),
  },
  lit: {
    opacity: 1,
    scale: 1.015,
    transition: getBuildingLitTransition(false),
  },
};
