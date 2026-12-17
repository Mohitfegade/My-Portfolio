"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AVATAR_FLIP_MID_SCALE,
  FLIP_EASING,
  REDUCED_MOTION_FADE_MS,
  ROW_FLIP_DURATION_MS,
  scaleMs,
} from "@/lib/activity/flipTimeline";

export interface CoinFlipProps {
  from: ReactNode;
  to: ReactNode;
  play: boolean;
  runId: number;
  delayMs?: number;
  durationMs?: number;
  speedFactor?: number;
  reducedMotion?: boolean;
  perspectivePx?: number;
  midScale?: number;
  onDone?: () => void;
  className?: string;
}

export function CoinFlip({
  from,
  to,
  play,
  runId,
  delayMs = 0,
  durationMs = ROW_FLIP_DURATION_MS,
  speedFactor = 1,
  reducedMotion = false,
  perspectivePx,
  midScale = AVATAR_FLIP_MID_SCALE,
  onDone,
  className = "",
}: CoinFlipProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const onDoneRef = useRef(onDone);
  const [swappedRunId, setSwappedRunId] = useState<number | null>(null);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const el = stageRef.current;

    if (!play) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) setSwappedRunId(null);
      });
      if (el) {
        el.style.transform = "";
        el.style.opacity = "";
        el.style.willChange = "";
      }
      return () => {
        cancelled = true;
      };
    }

    if (!el) return;

    let cancelled = false;
    let swapTimer: number | undefined;
    let anim: Animation | undefined;

    if (reducedMotion) {
      const totalMs = Math.max(1, scaleMs(REDUCED_MOTION_FADE_MS, speedFactor));
      const swapAtMs = totalMs / 2;

      el.style.willChange = "opacity";
      swapTimer = window.setTimeout(() => {
        if (!cancelled) setSwappedRunId(runId);
      }, swapAtMs);

      if (typeof el.animate === "function") {
        anim = el.animate(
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

        anim.onfinish = () => {
          if (cancelled) return;
          setSwappedRunId(runId);
          anim?.cancel();
          el.style.opacity = "";
          el.style.willChange = "";
          onDoneRef.current?.();
        };
      } else {
        const doneTimer = window.setTimeout(() => {
          if (cancelled) return;
          setSwappedRunId(runId);
          el.style.opacity = "";
          el.style.willChange = "";
          onDoneRef.current?.();
        }, totalMs);
        return () => {
          cancelled = true;
          if (swapTimer !== undefined) window.clearTimeout(swapTimer);
          window.clearTimeout(doneTimer);
          el.style.opacity = "";
          el.style.willChange = "";
        };
      }

      return () => {
        cancelled = true;
        if (swapTimer !== undefined) window.clearTimeout(swapTimer);
        anim?.cancel();
        el.style.opacity = "";
        el.style.willChange = "";
      };
    }

    const scaledDelay = Math.max(0, scaleMs(delayMs, speedFactor));
    const scaledDuration = Math.max(1, scaleMs(durationMs, speedFactor));
    const swapAtMs = scaledDelay + scaledDuration / 2;

    el.style.willChange = "transform";

    swapTimer = window.setTimeout(() => {
      if (!cancelled) setSwappedRunId(runId);
    }, swapAtMs);

    if (typeof el.animate === "function") {
      anim = el.animate(
        [
          { transform: "rotateY(0deg) scale(1)", offset: 0 },
          { transform: `rotateY(180deg) scale(${midScale})`, offset: 0.5 },
          { transform: "rotateY(360deg) scale(1)", offset: 1 },
        ],
        {
          duration: scaledDuration,
          delay: scaledDelay,
          easing: FLIP_EASING,
          fill: "forwards",
        }
      );

      anim.onfinish = () => {
        if (cancelled) return;
        setSwappedRunId(runId);
        anim?.cancel();
        el.style.transform = "";
        el.style.willChange = "";
        onDoneRef.current?.();
      };
    } else {
      const doneTimer = window.setTimeout(() => {
        if (cancelled) return;
        setSwappedRunId(runId);
        el.style.transform = "";
        el.style.willChange = "";
        onDoneRef.current?.();
      }, scaledDelay + scaledDuration);
      return () => {
        cancelled = true;
        if (swapTimer !== undefined) window.clearTimeout(swapTimer);
        window.clearTimeout(doneTimer);
        el.style.transform = "";
        el.style.willChange = "";
      };
    }

    return () => {
      cancelled = true;
      if (swapTimer !== undefined) window.clearTimeout(swapTimer);
      anim?.cancel();
      el.style.transform = "";
      el.style.opacity = "";
      el.style.willChange = "";
    };
  }, [play, runId, delayMs, durationMs, speedFactor, reducedMotion, midScale]);

  if (!play) {
    return (
      <div className={className} style={{}}>
        {from}
      </div>
    );
  }

  const showTo = swappedRunId === runId;

  if (reducedMotion) {
    return (
      <div className={className}>
        <div
          ref={stageRef}
          aria-hidden={!showTo || undefined}
          inert={!showTo || undefined}
        >
          {showTo ? to : from}
        </div>
      </div>
    );
  }

  return (
    <div
      className={className}
      style={perspectivePx ? { perspective: `${perspectivePx}px` } : undefined}
    >
      <div
        ref={stageRef}
        className="grid"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          aria-hidden={!showTo || undefined}
          inert={!showTo || undefined}
          className="col-start-1 row-start-1"
          style={{ transform: "rotateY(0deg)", backfaceVisibility: "hidden" }}
        >
          {showTo ? to : from}
        </div>
        <div
          aria-hidden="true"
          inert
          className="pointer-events-none col-start-1 row-start-1"
          style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}
        >
          {to}
        </div>
      </div>
    </div>
  );
}

export default CoinFlip;
