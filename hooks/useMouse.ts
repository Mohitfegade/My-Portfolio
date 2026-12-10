"use client";

import { useEffect, useRef, useState } from "react";
import {
  useMotionValue,
  useReducedMotion,
  useSpring,
  type MotionValue,
} from "framer-motion";
import { MOUSE_SPRING_CONFIG } from "@/lib/motion";

export interface UseMouseResult {
  x: MotionValue<number>;
  y: MotionValue<number>;
  isTouch: boolean;
  prefersReducedMotion: boolean;
}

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

export function useMouse(): UseMouseResult {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, MOUSE_SPRING_CONFIG);
  const y = useSpring(rawY, MOUSE_SPRING_CONFIG);

  const motionReduced = useReducedMotion();
  const prefersReducedMotion = Boolean(motionReduced);

  const [isTouch, setIsTouch] = useState(false);

  const rafRef = useRef<number | null>(null);
  const latestPosRef = useRef<{ clientX: number; clientY: number }>({
    clientX: 0,
    clientY: 0,
  });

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
    if (isTouch || prefersReducedMotion) {
      rawX.set(0);
      rawY.set(0);
      x.set(0);
      y.set(0);
      return;
    }

    const flushPosition = () => {
      rafRef.current = null;
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      const { clientX, clientY } = latestPosRef.current;

      const normalizedX = clamp((clientX / width - 0.5) * 2, -1, 1);
      const normalizedY = clamp((clientY / height - 0.5) * 2, -1, 1);

      rawX.set(normalizedX);
      rawY.set(normalizedY);
    };

    const scheduleUpdate = (clientX: number, clientY: number) => {
      latestPosRef.current = { clientX, clientY };
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(flushPosition);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      scheduleUpdate(event.clientX, event.clientY);
    };

    const handleMouseMove = (event: MouseEvent) => {
      scheduleUpdate(event.clientX, event.clientY);
    };

    const handleMouseLeave = () => {
      rawX.set(0);
      rawY.set(0);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isTouch, prefersReducedMotion, rawX, rawY, x, y]);

  return {
    x,
    y,
    isTouch,
    prefersReducedMotion,
  };
}

export default useMouse;
