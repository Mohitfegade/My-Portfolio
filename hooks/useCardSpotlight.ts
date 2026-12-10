"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

export interface UseCardSpotlightOptions {
  tilt?: boolean;
  maxTiltDeg?: number;
  disabled?: boolean;
}

export interface UseCardSpotlightReturn<T extends HTMLElement = HTMLElement> {
  ref: RefObject<T | null>;
  isInteractive: boolean;
}

interface CardEntry {
  el: HTMLElement;
  tilt: boolean;
  maxTiltDeg: number;
  hovered: boolean;
  currentX: number;
  currentY: number;
  targetX: number;
  targetY: number;
  currentTiltX: number;
  currentTiltY: number;
  targetTiltX: number;
  targetTiltY: number;
}

const MAX_TILT_CAP = 3;
const DEFAULT_MAX_TILT = 2.5;
const LERP_SPEED = 14;
const POS_EPSILON = 0.15;
const TILT_EPSILON = 0.01;

// Single module-level registry & rAF loop shared across all mounted cards.
const activeEntries = new Set<CardEntry>();
let sharedRafId: number | null = null;
let lastTimestamp = 0;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function detectTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  const coarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
  const hasTouchStart = "ontouchstart" in window;
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;
  return coarsePointer || hasTouchStart || maxTouchPoints > 0;
}

function detectReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function resetCardVars(el: HTMLElement): void {
  el.style.setProperty("--spotlight-x", "50%");
  el.style.setProperty("--spotlight-y", "50%");
  el.style.setProperty("--spotlight-opacity", "0");
  el.style.setProperty("--tilt-x", "0deg");
  el.style.setProperty("--tilt-y", "0deg");
}

function tickSharedLoop(timestamp: number): void {
  const dt =
    lastTimestamp === 0
      ? 1 / 60
      : Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  const alpha = 1 - Math.exp(-LERP_SPEED * dt);

  for (const entry of activeEntries) {
    entry.currentX += (entry.targetX - entry.currentX) * alpha;
    entry.currentY += (entry.targetY - entry.currentY) * alpha;
    entry.currentTiltX += (entry.targetTiltX - entry.currentTiltX) * alpha;
    entry.currentTiltY += (entry.targetTiltY - entry.currentTiltY) * alpha;

    const posSettled =
      Math.abs(entry.targetX - entry.currentX) < POS_EPSILON &&
      Math.abs(entry.targetY - entry.currentY) < POS_EPSILON;

    const tiltSettled =
      Math.abs(entry.targetTiltX - entry.currentTiltX) < TILT_EPSILON &&
      Math.abs(entry.targetTiltY - entry.currentTiltY) < TILT_EPSILON;

    if (posSettled) {
      entry.currentX = entry.targetX;
      entry.currentY = entry.targetY;
    }
    if (tiltSettled) {
      entry.currentTiltX = entry.targetTiltX;
      entry.currentTiltY = entry.targetTiltY;
    }

    const { style } = entry.el;
    style.setProperty("--spotlight-x", `${entry.currentX.toFixed(1)}px`);
    style.setProperty("--spotlight-y", `${entry.currentY.toFixed(1)}px`);
    style.setProperty(
      "--tilt-x",
      entry.currentTiltX === 0 ? "0deg" : `${entry.currentTiltX.toFixed(3)}deg`
    );
    style.setProperty(
      "--tilt-y",
      entry.currentTiltY === 0 ? "0deg" : `${entry.currentTiltY.toFixed(3)}deg`
    );

    if (posSettled && tiltSettled) {
      activeEntries.delete(entry);
    }
  }

  if (activeEntries.size > 0) {
    sharedRafId = window.requestAnimationFrame(tickSharedLoop);
  } else {
    sharedRafId = null;
    lastTimestamp = 0;
  }
}

function scheduleEntry(entry: CardEntry): void {
  activeEntries.add(entry);
  if (sharedRafId === null && typeof window !== "undefined") {
    sharedRafId = window.requestAnimationFrame(tickSharedLoop);
  }
}

function unscheduleEntry(entry: CardEntry): void {
  activeEntries.delete(entry);
  if (activeEntries.size === 0 && sharedRafId !== null && typeof window !== "undefined") {
    window.cancelAnimationFrame(sharedRafId);
    sharedRafId = null;
    lastTimestamp = 0;
  }
}

export function useCardSpotlight<T extends HTMLElement = HTMLDivElement>(
  options: UseCardSpotlightOptions = {}
): UseCardSpotlightReturn<T> {
  const { tilt = true, maxTiltDeg = DEFAULT_MAX_TILT, disabled = false } = options;
  const cappedMaxTilt = clamp(maxTiltDeg, 0, MAX_TILT_CAP);

  const ref = useRef<T | null>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);

  useEffect(() => {
    const updateCapability = () => {
      setMotionAllowed(!detectTouchDevice() && !detectReducedMotion());
    };

    updateCapability();

    const coarseQuery = window.matchMedia?.("(pointer: coarse)");
    const reducedQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");

    coarseQuery?.addEventListener?.("change", updateCapability);
    reducedQuery?.addEventListener?.("change", updateCapability);

    return () => {
      coarseQuery?.removeEventListener?.("change", updateCapability);
      reducedQuery?.removeEventListener?.("change", updateCapability);
    };
  }, []);

  const isInteractive = !disabled && motionAllowed;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!isInteractive) {
      resetCardVars(el);
      return;
    }

    resetCardVars(el);

    const entry: CardEntry = {
      el,
      tilt,
      maxTiltDeg: cappedMaxTilt,
      hovered: false,
      currentX: 0,
      currentY: 0,
      targetX: 0,
      targetY: 0,
      currentTiltX: 0,
      currentTiltY: 0,
      targetTiltX: 0,
      targetTiltY: 0,
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const localX = clamp(event.clientX - rect.left, 0, rect.width);
      const localY = clamp(event.clientY - rect.top, 0, rect.height);

      if (!entry.hovered) {
        entry.hovered = true;
        entry.currentX = localX;
        entry.currentY = localY;
        el.style.setProperty("--spotlight-x", `${localX.toFixed(1)}px`);
        el.style.setProperty("--spotlight-y", `${localY.toFixed(1)}px`);
        el.style.setProperty("--spotlight-opacity", "1");
      }

      entry.targetX = localX;
      entry.targetY = localY;

      if (entry.tilt && entry.maxTiltDeg > 0) {
        const nx = clamp((localX / rect.width - 0.5) * 2, -1, 1);
        const ny = clamp((localY / rect.height - 0.5) * 2, -1, 1);
        entry.targetTiltX = clamp(-ny * entry.maxTiltDeg, -entry.maxTiltDeg, entry.maxTiltDeg);
        entry.targetTiltY = clamp(nx * entry.maxTiltDeg, -entry.maxTiltDeg, entry.maxTiltDeg);
      } else {
        entry.targetTiltX = 0;
        entry.targetTiltY = 0;
      }

      scheduleEntry(entry);
    };

    const handlePointerLeave = () => {
      entry.hovered = false;
      entry.targetTiltX = 0;
      entry.targetTiltY = 0;
      el.style.setProperty("--spotlight-opacity", "0");

      const tiltAtRest =
        Math.abs(entry.currentTiltX) < TILT_EPSILON &&
        Math.abs(entry.currentTiltY) < TILT_EPSILON;
      const posAtRest =
        Math.abs(entry.targetX - entry.currentX) < POS_EPSILON &&
        Math.abs(entry.targetY - entry.currentY) < POS_EPSILON;

      if (tiltAtRest && posAtRest) {
        entry.currentTiltX = 0;
        entry.currentTiltY = 0;
        el.style.setProperty("--tilt-x", "0deg");
        el.style.setProperty("--tilt-y", "0deg");
        unscheduleEntry(entry);
      } else {
        scheduleEntry(entry);
      }
    };

    el.addEventListener("pointermove", handlePointerMove, { passive: true });
    el.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    el.addEventListener("pointercancel", handlePointerLeave, { passive: true });

    return () => {
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerleave", handlePointerLeave);
      el.removeEventListener("pointercancel", handlePointerLeave);
      unscheduleEntry(entry);
      resetCardVars(el);
    };
  }, [isInteractive, tilt, cappedMaxTilt]);

  return { ref, isInteractive };
}

export default useCardSpotlight;
