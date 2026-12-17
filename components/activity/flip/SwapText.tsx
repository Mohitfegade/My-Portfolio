"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  FLIP_EASING,
  HEADER_IN_DURATION_MS,
  HEADER_OUT_DURATION_MS,
  HEADER_SLIDE_PX,
  REDUCED_MOTION_FADE_MS,
  scaleMs,
} from "@/lib/activity/flipTimeline";

export interface SwapTextProps {
  from: ReactNode;
  to: ReactNode;
  play: boolean;
  runId: number;
  speedFactor?: number;
  reducedMotion?: boolean;
  className?: string;
}

export function SwapText({
  from,
  to,
  play,
  runId,
  speedFactor = 1,
  reducedMotion = false,
  className = "",
}: SwapTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [swappedRunId, setSwappedRunId] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;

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
    let phase1: Animation | undefined;
    let phase2: Animation | undefined;

    if (reducedMotion) {
      const totalMs = Math.max(1, REDUCED_MOTION_FADE_MS * speedFactor);
      const swapAtMs = totalMs / 2;

      el.style.willChange = "opacity";
      swapTimer = window.setTimeout(() => {
        if (!cancelled) setSwappedRunId(runId);
      }, swapAtMs);

      if (typeof el.animate === "function") {
        phase1 = el.animate(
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

        phase1.onfinish = () => {
          if (cancelled) return;
          setSwappedRunId(runId);
          phase1?.cancel();
          el.style.opacity = "";
          el.style.willChange = "";
        };
      } else {
        const doneTimer = window.setTimeout(() => {
          if (cancelled) return;
          setSwappedRunId(runId);
          el.style.opacity = "";
          el.style.willChange = "";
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
        phase1?.cancel();
        el.style.opacity = "";
        el.style.willChange = "";
      };
    }

    const outDuration = Math.max(1, scaleMs(HEADER_OUT_DURATION_MS, speedFactor));
    const inDuration = Math.max(1, scaleMs(HEADER_IN_DURATION_MS, speedFactor));

    el.style.willChange = "transform, opacity";

    if (typeof el.animate === "function") {
      phase1 = el.animate(
        [
          { transform: "translateY(0px)", opacity: 1 },
          { transform: `translateY(-${HEADER_SLIDE_PX}px)`, opacity: 0 },
        ],
        {
          duration: outDuration,
          easing: FLIP_EASING,
          fill: "forwards",
        }
      );

      swapTimer = window.setTimeout(() => {
        if (cancelled) return;
        setSwappedRunId(runId);
        phase1?.cancel();

        phase2 = el.animate(
          [
            { transform: `translateY(${HEADER_SLIDE_PX}px)`, opacity: 0 },
            { transform: "translateY(0px)", opacity: 1 },
          ],
          {
            duration: inDuration,
            easing: FLIP_EASING,
            fill: "forwards",
          }
        );

        phase2.onfinish = () => {
          if (cancelled) return;
          phase2?.cancel();
          el.style.transform = "";
          el.style.opacity = "";
          el.style.willChange = "";
        };
      }, outDuration);
    } else {
      swapTimer = window.setTimeout(() => {
        if (cancelled) return;
        setSwappedRunId(runId);
        el.style.transform = "";
        el.style.opacity = "";
        el.style.willChange = "";
      }, outDuration);
    }

    return () => {
      cancelled = true;
      if (swapTimer !== undefined) window.clearTimeout(swapTimer);
      phase1?.cancel();
      phase2?.cancel();
      el.style.transform = "";
      el.style.opacity = "";
      el.style.willChange = "";
    };
  }, [play, runId, speedFactor, reducedMotion]);

  if (!play) {
    return <div className={className}>{from}</div>;
  }

  const showTo = swappedRunId === runId;

  return (
    <div
      ref={containerRef}
      aria-hidden={!showTo || undefined}
      inert={!showTo || undefined}
      className={className}
    >
      {showTo ? to : from}
    </div>
  );
}

export default SwapText;
