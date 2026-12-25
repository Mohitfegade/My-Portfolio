"use client";

import { useEffect, useRef, type RefObject } from "react";
import { gsap } from "@/lib/gsap/register";
import { RING_DRAG_CLICK_THRESHOLD_PX } from "@/lib/projects/ringMath";
import type { ProjectsQualityGovernor } from "@/lib/projects/quality";

export interface UseRingGesturesOptions {
  stageRef: RefObject<HTMLDivElement | null>;
  count: number;
  pitchRef: RefObject<number>;
  cardWidthRef: RefObject<number>;
  angleRef: RefObject<number>;
  applyTransforms: (angleRad: number, moving: boolean) => void;
  onActiveChange: (idx: number) => void;
  onFirstInteract: () => void;
  onQualityUpdate?: () => void;
  governor: ProjectsQualityGovernor;
  enabled: boolean;
}

export interface RingGesturesHandle {
  rotateToIndex: (index: number) => void;
  rotateByStep: (delta: number) => void;
  wasDragging: () => boolean;
}

export function frontIndexFromAngleRad(
  angleRad: number,
  pitchRad: number,
  count: number,
): number {
  if (count <= 0 || pitchRad <= 0) return 0;
  const k = Math.round(-angleRad / pitchRad);
  return ((k % count) + count) % count;
}

export function snapAngleToPitch(angleRad: number, pitchRad: number): number {
  if (pitchRad <= 0) return angleRad;
  return Math.round(angleRad / pitchRad) * pitchRad;
}

export function targetAngleForIndexRad(
  currentAngleRad: number,
  index: number,
  pitchRad: number,
  count: number,
): number {
  if (count <= 0 || pitchRad <= 0) return 0;
  const period = pitchRad * count;
  const baseTarget = -index * pitchRad;
  // Choose nearest equivalent angle modulo period
  const diff = ((baseTarget - currentAngleRad + period * 1.5) % period) - period * 0.5;
  return currentAngleRad + diff;
}

export function useRingGestures({
  stageRef,
  count,
  pitchRef,
  cardWidthRef,
  angleRef,
  applyTransforms,
  onActiveChange,
  onFirstInteract,
  onQualityUpdate,
  governor,
  enabled,
}: UseRingGesturesOptions): RingGesturesHandle {
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const draggingRef = useRef(false);
  const movedPastThresholdRef = useRef(false);
  const startXRef = useRef(0);
  const startAngleRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRadPerSecRef = useRef(0);
  const lastFrameRef = useRef(0);

  const commitAngle = (nextAngle: number, moving: boolean) => {
    angleRef.current = nextAngle;
    applyTransforms(nextAngle, moving);
    const now = performance.now();
    if (moving && lastFrameRef.current > 0) {
      governor.recordFrame(now - lastFrameRef.current);
    }
    lastFrameRef.current = now;
  };

  const animateTo = (targetAngle: number, durationSec: number = 0.85) => {
    tweenRef.current?.kill();
    const proxy = { angle: angleRef.current };
    lastFrameRef.current = performance.now();
    tweenRef.current = gsap.to(proxy, {
      angle: targetAngle,
      duration: durationSec,
      ease: "power3.out",
      overwrite: "auto",
      onUpdate: () => commitAngle(proxy.angle, true),
      onComplete: () => {
        commitAngle(targetAngle, false);
        onActiveChange(frontIndexFromAngleRad(targetAngle, pitchRef.current, count));
        governor.endInteraction();
        onQualityUpdate?.();
      },
    });
  };

  const rotateToIndex = (index: number) => {
    if (!enabled || count <= 1) return;
    onFirstInteract();
    const target = targetAngleForIndexRad(
      angleRef.current,
      index,
      pitchRef.current,
      count,
    );
    animateTo(target, 0.85);
  };

  const rotateByStep = (delta: number) => {
    if (!enabled || count <= 1) return;
    onFirstInteract();
    const pitch = pitchRef.current;
    const snapped = snapAngleToPitch(angleRef.current, pitch);
    animateTo(snapped - delta * pitch, 0.85);
  };

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !enabled || count <= 1) return;

    const radPerPx = () => {
      const cw = Math.max(240, cardWidthRef.current);
      return pitchRef.current / cw;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      tweenRef.current?.kill();
      draggingRef.current = true;
      movedPastThresholdRef.current = false;
      startXRef.current = e.clientX;
      startAngleRef.current = angleRef.current;
      lastXRef.current = e.clientX;
      lastTimeRef.current = performance.now();
      velocityRadPerSecRef.current = 0;
      lastFrameRef.current = performance.now();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - startXRef.current;
      if (Math.abs(dx) > RING_DRAG_CLICK_THRESHOLD_PX) {
        if (!movedPastThresholdRef.current) {
          movedPastThresholdRef.current = true;
          onFirstInteract();
        }
      }

      const scale = radPerPx();
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastTimeRef.current) / 1000);
      const stepDx = e.clientX - lastXRef.current;
      velocityRadPerSecRef.current = (stepDx * scale) / dt;
      lastXRef.current = e.clientX;
      lastTimeRef.current = now;

      commitAngle(startAngleRef.current + dx * scale, true);
    };

    const handlePointerEnd = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      if (!movedPastThresholdRef.current) {
        applyTransforms(angleRef.current, false);
        return;
      }
      const pitch = pitchRef.current;
      const projected =
        angleRef.current +
        Math.max(-pitch * 0.75, Math.min(pitch * 0.75, velocityRadPerSecRef.current * 0.16));
      const target = snapAngleToPitch(projected, pitch);
      animateTo(target, 0.85);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        rotateByStep(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        rotateByStep(1);
      }
    };

    // Two-finger horizontal trackpad scroll or Shift+wheel rotates without hijacking vertical scroll
    let wheelSnapTimer: number | null = null;
    const handleWheel = (e: WheelEvent) => {
      const horizDelta = e.shiftKey && Math.abs(e.deltaX) < 1 ? e.deltaY : e.deltaX;
      if (
        !e.shiftKey &&
        (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2)
      ) {
        return;
      }
      if (Math.abs(horizDelta) < 1) return;
      e.preventDefault();
      tweenRef.current?.kill();
      onFirstInteract();
      commitAngle(angleRef.current - horizDelta * radPerPx() * 0.9, true);
      if (wheelSnapTimer !== null) window.clearTimeout(wheelSnapTimer);
      wheelSnapTimer = window.setTimeout(() => {
        wheelSnapTimer = null;
        animateTo(snapAngleToPitch(angleRef.current, pitchRef.current), 0.7);
      }, 140);
    };

    stage.addEventListener("pointerdown", handlePointerDown);
    stage.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    stage.addEventListener("keydown", handleKeyDown);

    return () => {
      tweenRef.current?.kill();
      if (wheelSnapTimer !== null) window.clearTimeout(wheelSnapTimer);
      stage.removeEventListener("pointerdown", handlePointerDown);
      stage.removeEventListener("wheel", handleWheel);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      stage.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageRef, count, enabled]);

  return {
    rotateToIndex,
    rotateByStep,
    wasDragging: () => movedPastThresholdRef.current,
  };
}
