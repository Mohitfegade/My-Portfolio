"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import type { TimeOfDay } from "@/lib/timeOfDay";

export interface TimeToggleProps {
  time: TimeOfDay;
  onChange: (nextTime: TimeOfDay) => void;
  reducedMotion?: boolean;
  className?: string;
}

const ICON_TRANSITION = {
  duration: 0.25,
  ease: [0.22, 1, 0.36, 1] as const,
};

const REDUCED_ICON_TRANSITION = {
  duration: 0.16,
  ease: "linear" as const,
};

export function TimeToggle({
  time,
  onChange,
  reducedMotion,
  className = "",
}: TimeToggleProps) {
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotion ?? Boolean(prefersReducedMotion);
  const isEvening = time === "evening";
  const label = isEvening ? "Switch to day" : "Switch to evening";

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isEvening}
      title={label}
      onClick={() => onChange(isEvening ? "day" : "evening")}
      className={`inline-flex h-10 w-10 shrink-0 cursor-pointer select-none items-center justify-center rounded-full border-2 border-[#14110F] bg-[#FFFDF8] text-[#14110F] shadow-[0_3px_0_#14110F] transition-transform duration-150 hover:-translate-y-px active:translate-y-[2px] active:shadow-[0_1px_0_#14110F] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] ${className}`.trim()}
    >
      <span
        className="relative inline-flex h-[18px] w-[18px] items-center justify-center"
        aria-hidden="true"
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={time}
            className="absolute inset-0 flex items-center justify-center"
            initial={
              isReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -45 }
            }
            animate={
              isReducedMotion ? { opacity: 1 } : { opacity: 1, rotate: 0 }
            }
            exit={
              isReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 45 }
            }
            transition={
              isReducedMotion ? REDUCED_ICON_TRANSITION : ICON_TRANSITION
            }
          >
            {isEvening ? (
              <Moon size={17} strokeWidth={2} />
            ) : (
              <Sun size={17} strokeWidth={2} />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

export default TimeToggle;
