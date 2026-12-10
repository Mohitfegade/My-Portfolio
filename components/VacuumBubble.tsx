"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SKILLS_EASE } from "@/lib/skillsMotion";

export interface VacuumBubbleProps {
  text: string;
  visible: boolean;
  reducedMotion?: boolean;
  align?: "center" | "right";
  className?: string;
}

export function VacuumBubble({
  text,
  visible,
  reducedMotion = false,
  align = "center",
  className = "",
}: VacuumBubbleProps) {
  const prefersReduced = useReducedMotion();
  const isReduced = Boolean(reducedMotion || prefersReduced);
  const tailPositionClass =
    align === "right" ? "right-6" : "left-1/2 -translate-x-1/2";

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key={text}
          role="status"
          aria-live="polite"
          initial={
            isReduced
              ? { opacity: 0 }
              : { opacity: 0, y: 6, scale: 0.92 }
          }
          animate={
            isReduced
              ? { opacity: 1, y: 0, scale: 1 }
              : {
                  opacity: 1,
                  y: [0, -2, 0],
                  scale: [1, 1.025, 1],
                }
          }
          exit={
            isReduced
              ? { opacity: 0 }
              : { opacity: 0, y: 4, scale: 0.94 }
          }
          transition={
            isReduced
              ? { duration: 0.01 }
              : {
                  opacity: { duration: 0.18, ease: SKILLS_EASE },
                  y: {
                    duration: 2.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  scale: {
                    duration: 2.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }
          }
          className={`pointer-events-none relative z-[36] inline-flex select-none items-center justify-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] px-3 py-1.5 font-mono text-[11px] font-bold leading-none tracking-tight text-[#14110F] whitespace-nowrap shadow-[0_3px_0_#14110F] sm:px-3.5 sm:text-xs ${className}`.trim()}
        >
          <span>{text}</span>

          {/* Flat vector tail pointing down at the vacuum */}
          <svg
            width="16"
            height="10"
            viewBox="0 0 16 10"
            fill="none"
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-[9px] overflow-visible ${tailPositionClass}`}
          >
            {/* 3px hard ink shadow matching the pill bottom shadow */}
            <path d="M 1 0 L 8 8 L 15 0 Z" fill="#14110F" transform="translate(0, 3)" />
            {/* Cream bridge covering the pill bottom border seam */}
            <rect x="2" y="-2.5" width="12" height="3.5" fill="#FFFDF8" />
            {/* Cream tail fill + 2px ink outline */}
            <path
              d="M 1.5 0 L 8 7.5 L 14.5 0"
              fill="#FFFDF8"
              stroke="#14110F"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default VacuumBubble;
