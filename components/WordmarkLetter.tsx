"use client";

import {
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { motion } from "framer-motion";
import {
  getWordmarkLetterEntranceVariants,
  WORDMARK_TOUCH_RESET_MS,
} from "@/lib/footerMotion";
import { playRandomPatSound } from "@/lib/footerPatSound";

export interface WordmarkLetterProps {
  char: string;
  index: number;
  isSpace?: boolean;
  inView?: boolean;
  reducedMotion?: boolean;
}

export function WordmarkLetter({
  char,
  index,
  isSpace = false,
  inView = false,
  reducedMotion = false,
}: WordmarkLetterProps) {
  const slotRef = useRef<HTMLSpanElement>(null);
  const touchOriginRef = useRef<{ x: number; y: number } | null>(null);
  const touchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (touchTimerRef.current !== null) {
        window.clearTimeout(touchTimerRef.current);
      }
    };
  }, []);

  const entranceVariants = useMemo(
    () => getWordmarkLetterEntranceVariants(reducedMotion),
    [reducedMotion],
  );

  if (isSpace || char === " ") {
    return <span aria-hidden="true" className="inline-block w-[0.22em]" />;
  }

  const handlePointerEnter = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === "touch") return;
    playRandomPatSound(index);
  };

  const handlePointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === "mouse") return;
    touchOriginRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === "mouse") return;
    const origin = touchOriginRef.current;
    touchOriginRef.current = null;
    if (!origin) return;

    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (Math.hypot(dx, dy) > 12) return;

    const slot = slotRef.current;
    if (!slot) return;

    playRandomPatSound(index);
    slot.setAttribute("data-touch-active", "true");
    if (touchTimerRef.current !== null) {
      window.clearTimeout(touchTimerRef.current);
    }
    touchTimerRef.current = window.setTimeout(() => {
      slot.removeAttribute("data-touch-active");
      touchTimerRef.current = null;
    }, WORDMARK_TOUCH_RESET_MS);
  };

  const handlePointerCancel = () => {
    touchOriginRef.current = null;
  };

  // Even indices tilt left (-1), odd indices tilt right (+1).
  const letterSign = index % 2 === 0 ? -1 : 1;

  return (
    <motion.span
      ref={slotRef}
      custom={index}
      variants={entranceVariants}
      initial={reducedMotion ? false : "hidden"}
      animate={inView ? "visible" : "hidden"}
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      style={{ "--letter-sign": letterSign } as CSSProperties}
      className="wordmark-slot inline-block"
    >
      <span className="wordmark-letter inline-block">{char}</span>
    </motion.span>
  );
}

export default WordmarkLetter;
