import { gsap } from "@/lib/gsap/register";
import {
  REDUCED_MOTION_FADE_MS,
  RIPPLE_CENTER,
  RIPPLE_MS,
} from "@/lib/preloader/config";

export interface RevealHandle {
  promise: Promise<void>;
  finishNow(): void;
}

/**
 * Fallback CSS radial mask reveal driven by GSAP when WebGL is unavailable.
 * Uses a 0.18 soft edge with no distortion.
 */
export function runCssRadialReveal(
  element: HTMLElement,
  durationMs: number = RIPPLE_MS,
  center: readonly [number, number] = RIPPLE_CENTER,
): RevealHandle {
  const cx = `${(center[0] * 100).toFixed(2)}%`;
  const cy = `${(center[1] * 100).toFixed(2)}%`;
  const state = { r: 0 };
  let finished = false;
  let resolveFn: (() => void) | null = null;
  let tween: gsap.core.Tween | null = null;

  const applyMask = (radiusPct: number) => {
    const inner = Math.max(0, radiusPct - 18);
    const outer = radiusPct;
    const grad = `radial-gradient(circle at ${cx} ${cy}, transparent ${inner.toFixed(2)}%, #000 ${outer.toFixed(2)}%)`;
    element.style.webkitMaskImage = grad;
    element.style.maskImage = grad;
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    tween?.kill();
    tween = null;
    element.style.opacity = "0";
    element.style.webkitMaskImage = "none";
    element.style.maskImage = "none";
    const done = resolveFn;
    resolveFn = null;
    done?.();
  };

  applyMask(0);

  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
    tween = gsap.to(state, {
      r: 155,
      duration: Math.max(0.1, durationMs / 1000),
      ease: "power2.inOut",
      onUpdate: () => applyMask(state.r),
      onComplete: finish,
    });
  });

  return { promise, finishNow: finish };
}

/**
 * Reduced-motion fallback: simple opacity cross-fade with no ripple or distortion.
 */
export function runReducedMotionFade(
  element: HTMLElement,
  durationMs: number = REDUCED_MOTION_FADE_MS,
): RevealHandle {
  let finished = false;
  let resolveFn: (() => void) | null = null;
  let tween: gsap.core.Tween | null = null;

  const finish = () => {
    if (finished) return;
    finished = true;
    tween?.kill();
    tween = null;
    element.style.opacity = "0";
    const done = resolveFn;
    resolveFn = null;
    done?.();
  };

  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
    tween = gsap.to(element, {
      opacity: 0,
      duration: Math.max(0.05, durationMs / 1000),
      ease: "power1.out",
      onComplete: finish,
    });
  });

  return { promise, finishNow: finish };
}
