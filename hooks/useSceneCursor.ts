"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "framer-motion";
import { SCENE_VIEWBOX } from "@/data/projects";

export interface UseSceneCursorOptions {
  containerRef: RefObject<HTMLElement | null>;
  reducedMotion?: boolean;
}

export interface CursorLogicalRefValue {
  x: number;
  y: number;
  stillMs: number;
}

export interface UseSceneCursorResult {
  cursorRef: RefObject<CursorLogicalRefValue | null>;
  getFacingWithHysteresis: (
    studentId: string,
    studentX: number,
    currentFacingRight: boolean,
    nowMs?: number
  ) => boolean;
  isTouch: boolean;
}

const MAX_NEAR_PX = 6;
const MAX_MID_PX = 3.5;
const MAX_FAR_PX = 1.5;
const VERTICAL_RATIO = 0.3;

const CENTER_DEADZONE = 0.08;
const LERP_FACTOR_60FPS = 0.06;
const LEAVE_EASE_MS = 800;

const STILL_THRESHOLD_MS = 700;
const STILL_DEADZONE_PX = 4;

const FLIP_HYSTERESIS_PX = 40;
const FLIP_COOLDOWN_MS = 600;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function roundToTenth(value: number): number {
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function applyDeadzone(norm: number): number {
  const abs = Math.abs(norm);
  if (abs <= CENTER_DEADZONE) return 0;
  const scaled = (abs - CENTER_DEADZONE) / (1 - CENTER_DEADZONE);
  return Math.sign(norm) * scaled;
}

function detectTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  const coarsePointer =
    window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
  const hasTouchStart = "ontouchstart" in window;
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;
  return coarsePointer || hasTouchStart || maxTouchPoints > 0;
}

function resetCssVars(el: HTMLElement | null): void {
  if (!el) return;
  el.style.setProperty("--scene-far-x", "0px");
  el.style.setProperty("--scene-far-y", "0px");
  el.style.setProperty("--scene-mid-x", "0px");
  el.style.setProperty("--scene-mid-y", "0px");
  el.style.setProperty("--scene-near-x", "0px");
  el.style.setProperty("--scene-near-y", "0px");
}

function writeCssVars(el: HTMLElement, normX: number, normY: number): void {
  const farX = roundToTenth(normX * MAX_FAR_PX);
  const farY = roundToTenth(normY * MAX_FAR_PX * VERTICAL_RATIO);
  const midX = roundToTenth(normX * MAX_MID_PX);
  const midY = roundToTenth(normY * MAX_MID_PX * VERTICAL_RATIO);
  const nearX = roundToTenth(normX * MAX_NEAR_PX);
  const nearY = roundToTenth(normY * MAX_NEAR_PX * VERTICAL_RATIO);

  el.style.setProperty("--scene-far-x", `${farX}px`);
  el.style.setProperty("--scene-far-y", `${farY}px`);
  el.style.setProperty("--scene-mid-x", `${midX}px`);
  el.style.setProperty("--scene-mid-y", `${midY}px`);
  el.style.setProperty("--scene-near-x", `${nearX}px`);
  el.style.setProperty("--scene-near-y", `${nearY}px`);
}

/**
 * Tracks pointer movement inside the framed scene container using a single
 * rAF loop that writes CSS variables directly on the container (zero React
 * state updates on mouse move). Includes an 8% center deadzone, 0.06 lerp
 * smoothing, 800ms leave return, and 40px/600ms student facing hysteresis.
 */
export function useSceneCursor({
  containerRef,
  reducedMotion = false,
}: UseSceneCursorOptions): UseSceneCursorResult {
  const systemReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotion || Boolean(systemReducedMotion);

  const [isTouch, setIsTouch] = useState(false);
  const isDisabled = isTouch || isReducedMotion;

  const cursorRef = useRef<CursorLogicalRefValue | null>(null);
  const flipMemoryRef = useRef<
    Map<string, { facingRight: boolean; lastFlipAt: number }>
  >(new Map());

  useEffect(() => {
    const updateTouchState = () => {
      setIsTouch(detectTouchDevice());
    };

    updateTouchState();

    const pointerQuery = window.matchMedia?.("(pointer: coarse)");
    pointerQuery?.addEventListener?.("change", updateTouchState);

    return () => {
      pointerQuery?.removeEventListener?.("change", updateTouchState);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    resetCssVars(el);
    cursorRef.current = null;

    if (isDisabled || !el) {
      return;
    }

    let rafId: number | null = null;
    let lastTimestamp: number | null = null;
    let pointerInside = false;
    let targetNormX = 0;
    let targetNormY = 0;
    let currentNormX = 0;
    let currentNormY = 0;
    let leaveStartMs: number | null = null;
    let leaveStartX = 0;
    let leaveStartY = 0;

    let stillAnchorClientX = 0;
    let stillAnchorClientY = 0;
    let hasStillAnchor = false;
    let lastMoveTimeMs = performance.now();

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = null;
    };

    const tick = (now: number) => {
      const container = containerRef.current;
      if (!container) {
        stopLoop();
        return;
      }

      const rawDtMs = lastTimestamp === null ? 16.67 : now - lastTimestamp;
      lastTimestamp = now;
      const dtMs = clamp(rawDtMs, 1, 50);

      if (pointerInside) {
        const frameScale = dtMs / 16.6667;
        const alpha = 1 - Math.pow(1 - LERP_FACTOR_60FPS, frameScale);
        currentNormX += (targetNormX - currentNormX) * alpha;
        currentNormY += (targetNormY - currentNormY) * alpha;

        if (cursorRef.current) {
          cursorRef.current.stillMs = now - lastMoveTimeMs;
        }
      } else if (leaveStartMs !== null) {
        const elapsed = now - leaveStartMs;
        const t = clamp(elapsed / LEAVE_EASE_MS, 0, 1);
        const easeOut = 1 - Math.pow(1 - t, 3);
        currentNormX = leaveStartX * (1 - easeOut);
        currentNormY = leaveStartY * (1 - easeOut);
      }

      writeCssVars(container, currentNormX, currentNormY);

      const settled =
        !pointerInside &&
        Math.abs(currentNormX) < 0.002 &&
        Math.abs(currentNormY) < 0.002;

      if (settled) {
        currentNormX = 0;
        currentNormY = 0;
        leaveStartMs = null;
        resetCssVars(container);
        stopLoop();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (rafId === null) {
        lastTimestamp = null;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateFromClient = (clientX: number, clientY: number) => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const relX = clamp((clientX - rect.left) / rect.width, 0, 1);
      const relY = clamp((clientY - rect.top) / rect.height, 0, 1);

      const rawX = (relX - 0.5) * 2;
      const rawY = (relY - 0.5) * 2;

      pointerInside = true;
      leaveStartMs = null;
      targetNormX = applyDeadzone(rawX);
      targetNormY = applyDeadzone(rawY);

      const now = performance.now();
      if (
        !hasStillAnchor ||
        Math.hypot(clientX - stillAnchorClientX, clientY - stillAnchorClientY) >
          STILL_DEADZONE_PX
      ) {
        stillAnchorClientX = clientX;
        stillAnchorClientY = clientY;
        hasStillAnchor = true;
        lastMoveTimeMs = now;
      }

      const logicalX = relX * SCENE_VIEWBOX.width;
      const logicalY = relY * SCENE_VIEWBOX.height;
      cursorRef.current = {
        x: logicalX,
        y: logicalY,
        stillMs: now - lastMoveTimeMs >= STILL_THRESHOLD_MS ? STILL_THRESHOLD_MS : 0,
      };

      ensureLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      updateFromClient(event.clientX, event.clientY);
    };

    const handleMouseMove = (event: MouseEvent) => {
      updateFromClient(event.clientX, event.clientY);
    };

    const handleLeave = () => {
      pointerInside = false;
      hasStillAnchor = false;
      cursorRef.current = null;
      leaveStartX = currentNormX;
      leaveStartY = currentNormY;
      leaveStartMs = performance.now();
      ensureLoop();
    };

    el.addEventListener("pointermove", handlePointerMove, { passive: true });
    el.addEventListener("mousemove", handleMouseMove, { passive: true });
    el.addEventListener("mouseleave", handleLeave, { passive: true });
    el.addEventListener("pointerleave", handleLeave, { passive: true });

    return () => {
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("mouseleave", handleLeave);
      el.removeEventListener("pointerleave", handleLeave);
      stopLoop();
      cursorRef.current = null;
      resetCssVars(el);
    };
  }, [containerRef, isDisabled]);

  const getFacingWithHysteresis = useCallback(
    (
      studentId: string,
      studentX: number,
      currentFacingRight: boolean,
      nowMs = performance.now()
    ): boolean => {
      const cursor = cursorRef.current;
      if (isDisabled || !cursor) {
        return currentFacingRight;
      }

      const memory = flipMemoryRef.current.get(studentId) ?? {
        facingRight: currentFacingRight,
        lastFlipAt: -FLIP_COOLDOWN_MS,
      };

      const dx = cursor.x - studentX;
      if (Math.abs(dx) <= FLIP_HYSTERESIS_PX) {
        return currentFacingRight;
      }

      const desiredFacingRight = dx > 0;
      if (desiredFacingRight === currentFacingRight) {
        memory.facingRight = desiredFacingRight;
        flipMemoryRef.current.set(studentId, memory);
        return currentFacingRight;
      }

      if (nowMs - memory.lastFlipAt < FLIP_COOLDOWN_MS) {
        return currentFacingRight;
      }

      flipMemoryRef.current.set(studentId, {
        facingRight: desiredFacingRight,
        lastFlipAt: nowMs,
      });
      return desiredFacingRight;
    },
    [isDisabled]
  );

  return {
    cursorRef,
    getFacingWithHysteresis,
    isTouch,
  };
}

export default useSceneCursor;
