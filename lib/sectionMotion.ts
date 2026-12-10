"use client";

import { useEffect, useState, type RefObject } from "react";
import type { Transition, Variants } from "framer-motion";
import { getReducedMotionVariants } from "./workMotion";

export const SECTION_EASE = [0.22, 1, 0.36, 1] as const;

export const SECTION_VIEWPORT = {
  once: true,
  amount: 0.15,
} as const;

const REDUCED_MOTION_TRANSITION: Transition = {
  duration: 0.01,
};

export type BentoItemCustom =
  | boolean
  | {
      reducedMotion?: boolean;
    };

function resolveReducedMotionCustom(custom?: BentoItemCustom): boolean {
  if (typeof custom === "boolean") {
    return custom;
  }
  if (custom && typeof custom === "object") {
    return Boolean(custom.reducedMotion);
  }
  return false;
}

/**
 * Returns a reduced-motion-safe copy of any section Framer Motion `Variants`
 * object, stripping transform offsets and snapping transitions to 10ms.
 */
export function getReducedMotionSectionVariants(
  variants: Variants,
  reducedMotion = false
): Variants {
  return getReducedMotionVariants(variants, reducedMotion);
}

export const bentoContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const bentoItemVariants: Variants = {
  hidden: (custom?: BentoItemCustom) =>
    resolveReducedMotionCustom(custom) ? { opacity: 0 } : { opacity: 0, y: 16 },
  visible: (custom?: BentoItemCustom) =>
    resolveReducedMotionCustom(custom)
      ? {
          opacity: 1,
          transition: REDUCED_MOTION_TRANSITION,
        }
      : {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.45,
            ease: SECTION_EASE,
          },
        },
};

function prefersReducedMotionActive(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches)
  );
}

/**
 * Observes `ref` with `IntersectionObserver` and flips to `true` once when the
 * element enters view. Immediately triggers `true` if `prefers-reduced-motion`
 * is active or `IntersectionObserver` is unavailable.
 */
export function useInViewOnce<T extends Element>(
  ref: RefObject<T | null>,
  options?: IntersectionObserverInit
): boolean {
  const [inView, setInView] = useState(false);

  const root = options?.root ?? null;
  const rootMargin = options?.rootMargin ?? "0px";
  const threshold = options?.threshold ?? SECTION_VIEWPORT.amount;
  const thresholdKey = Array.isArray(threshold)
    ? threshold.join(",")
    : String(threshold);

  useEffect(() => {
    if (inView) {
      return;
    }

    if (
      prefersReducedMotionActive() ||
      typeof IntersectionObserver === "undefined"
    ) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) {
          setInView(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    const element = ref.current;
    if (!element) {
      return;
    }

    const parsedThreshold = thresholdKey.includes(",")
      ? thresholdKey.split(",").map(Number)
      : Number(thresholdKey);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        root,
        rootMargin,
        threshold: parsedThreshold,
      }
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [inView, ref, root, rootMargin, thresholdKey]);

  return inView;
}

/**
 * Smoothly counts from `0` to `target` using cubic ease-out via
 * `requestAnimationFrame` once `active` becomes `true`. Snaps immediately to
 * `target` when `prefers-reduced-motion` is active or `durationMs <= 0`.
 */
export function useCountUp(
  target: number,
  active: boolean,
  durationMs = 900
): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }

    const roundedTarget = Number.isFinite(target) ? Math.round(target) : 0;

    if (
      roundedTarget === 0 ||
      durationMs <= 0 ||
      prefersReducedMotionActive() ||
      typeof window === "undefined" ||
      typeof window.requestAnimationFrame !== "function"
    ) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) {
          setValue(roundedTarget);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    let frameId = 0;
    let startTime: number | null = null;

    const step = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.round(roundedTarget * eased);

      setValue(Object.is(nextValue, -0) ? 0 : nextValue);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        setValue(roundedTarget);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [active, durationMs, target]);

  return value;
}
