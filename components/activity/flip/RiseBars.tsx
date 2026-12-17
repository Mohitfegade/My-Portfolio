"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BARS_IN_DURATION_MS,
  BARS_IN_START_MS,
  BARS_OUT_DURATION_MS,
  BARS_STAGGER_MS,
  FLIP_EASING,
  REDUCED_MOTION_FADE_MS,
  scaleMs,
} from "@/lib/activity/flipTimeline";

export interface RiseBarsProps {
  from: ReactNode;
  to: ReactNode;
  play: boolean;
  runId: number;
  speedFactor?: number;
  reducedMotion?: boolean;
  className?: string;
}

function resetBarStyles(bars: HTMLElement[]) {
  for (const bar of bars) {
    bar.style.transform = "";
    bar.style.transformOrigin = "";
    bar.style.willChange = "";
  }
}

export function RiseBars({
  from,
  to,
  play,
  runId,
  speedFactor = 1,
  reducedMotion = false,
  className = "",
}: RiseBarsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [swappedRunId, setSwappedRunId] = useState<number | null>(null);

  const showTo = play && swappedRunId === runId;

  // Phase 1 (shrink outgoing bars or reduced-motion crossfade) + swap at midpoint
  useEffect(() => {
    const container = containerRef.current;

    if (!play) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) setSwappedRunId(null);
      });
      if (container) {
        container.style.opacity = "";
        container.style.willChange = "";
        resetBarStyles(
          Array.from(container.querySelectorAll<HTMLElement>("[data-rise-bar]"))
        );
      }
      return () => {
        cancelled = true;
      };
    }

    if (!container) return;

    let cancelled = false;
    let swapTimer: number | undefined;
    let doneTimer: number | undefined;
    const anims: Animation[] = [];

    if (reducedMotion) {
      const totalMs = Math.max(1, REDUCED_MOTION_FADE_MS * speedFactor);
      const swapAtMs = totalMs / 2;

      container.style.willChange = "opacity";
      swapTimer = window.setTimeout(() => {
        if (!cancelled) setSwappedRunId(runId);
      }, swapAtMs);

      if (typeof container.animate === "function") {
        const anim = container.animate(
          [
            { opacity: 1, offset: 0 },
            { opacity: 0, offset: 0.5 },
            { opacity: 1, offset: 1 },
          ],
          {
            duration: totalMs,
            easing: FLIP_EASING,
            fill: "forwards",
          }
        );
        anims.push(anim);

        anim.onfinish = () => {
          if (cancelled) return;
          setSwappedRunId(runId);
          anim.cancel();
          container.style.opacity = "";
          container.style.willChange = "";
        };
      } else {
        doneTimer = window.setTimeout(() => {
          if (cancelled) return;
          setSwappedRunId(runId);
          container.style.opacity = "";
          container.style.willChange = "";
        }, totalMs);
      }

      return () => {
        cancelled = true;
        if (swapTimer !== undefined) window.clearTimeout(swapTimer);
        if (doneTimer !== undefined) window.clearTimeout(doneTimer);
        for (const anim of anims) anim.cancel();
        container.style.opacity = "";
        container.style.willChange = "";
      };
    }

    // Non-reduced motion Phase 1: shrink outgoing bars
    const outBars = Array.from(
      container.querySelectorAll<HTMLElement>("[data-rise-bar]")
    );
    const outDuration = Math.max(1, scaleMs(BARS_OUT_DURATION_MS, speedFactor));
    const staggerMs = Math.max(0, scaleMs(BARS_STAGGER_MS, speedFactor));
    const swapAtMs = Math.max(
      1,
      scaleMs((BARS_OUT_DURATION_MS + BARS_IN_START_MS) / 2, speedFactor)
    );

    if (outBars.length > 0 && typeof outBars[0].animate === "function") {
      for (let i = 0; i < outBars.length; i += 1) {
        const bar = outBars[i];
        bar.style.transformOrigin = "bottom";
        bar.style.willChange = "transform";
        const anim = bar.animate(
          [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }],
          {
            duration: outDuration,
            delay: i * staggerMs,
            easing: FLIP_EASING,
            fill: "forwards",
          }
        );
        anims.push(anim);
      }
    } else if (typeof container.animate === "function") {
      container.style.willChange = "opacity";
      const anim = container.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: outDuration,
        easing: FLIP_EASING,
        fill: "forwards",
      });
      anims.push(anim);
    }

    swapTimer = window.setTimeout(() => {
      if (cancelled) return;
      for (const anim of anims) anim.cancel();
      resetBarStyles(outBars);
      container.style.opacity = "";
      container.style.willChange = "";
      setSwappedRunId(runId);
    }, swapAtMs);

    return () => {
      cancelled = true;
      if (swapTimer !== undefined) window.clearTimeout(swapTimer);
      if (doneTimer !== undefined) window.clearTimeout(doneTimer);
      for (const anim of anims) anim.cancel();
      resetBarStyles(outBars);
      container.style.opacity = "";
      container.style.willChange = "";
    };
  }, [play, runId, reducedMotion, speedFactor]);

  // Phase 2 (grow incoming bars once `to` has committed to DOM at midpoint)
  useEffect(() => {
    if (!play || reducedMotion || !showTo) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    const anims: Animation[] = [];
    const inBars = Array.from(
      container.querySelectorAll<HTMLElement>("[data-rise-bar]")
    );
    const inDuration = Math.max(1, scaleMs(BARS_IN_DURATION_MS, speedFactor));
    const staggerMs = Math.max(0, scaleMs(BARS_STAGGER_MS, speedFactor));
    const midpointMs = (BARS_OUT_DURATION_MS + BARS_IN_START_MS) / 2;
    const baseDelay = Math.max(
      0,
      scaleMs(BARS_IN_START_MS - midpointMs, speedFactor)
    );

    if (inBars.length > 0 && typeof inBars[0].animate === "function") {
      let lastAnim: Animation | undefined;
      for (let i = 0; i < inBars.length; i += 1) {
        const bar = inBars[i];
        bar.style.transformOrigin = "bottom";
        bar.style.willChange = "transform";
        const anim = bar.animate(
          [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
          {
            duration: inDuration,
            delay: baseDelay + i * staggerMs,
            easing: FLIP_EASING,
            fill: "both",
          }
        );
        anims.push(anim);
        lastAnim = anim;
      }

      if (lastAnim) {
        lastAnim.onfinish = () => {
          if (cancelled) return;
          for (const anim of anims) anim.cancel();
          resetBarStyles(inBars);
        };
      }
    } else if (typeof container.animate === "function") {
      container.style.willChange = "opacity";
      const anim = container.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: inDuration,
        delay: baseDelay,
        easing: FLIP_EASING,
        fill: "both",
      });
      anims.push(anim);
      anim.onfinish = () => {
        if (cancelled) return;
        anim.cancel();
        container.style.opacity = "";
        container.style.willChange = "";
      };
    }

    return () => {
      cancelled = true;
      for (const anim of anims) anim.cancel();
      resetBarStyles(inBars);
      container.style.opacity = "";
      container.style.willChange = "";
    };
  }, [play, runId, showTo, reducedMotion, speedFactor]);

  if (!play) {
    return <div className={className}>{from}</div>;
  }

  return (
    <div ref={containerRef} className={className}>
      {showTo ? to : from}
    </div>
  );
}

export default RiseBars;
