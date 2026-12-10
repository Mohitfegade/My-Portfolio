"use client";

import { motion, useReducedMotion } from "framer-motion";
import BentoCard from "@/components/BentoCard";
import aboutData from "@/data/about";
import {
  isTodo,
  shouldRenderTodoValue,
  TODO_DEV_OUTLINE_CLASS,
} from "@/lib/todo";

export interface CurrentlyTileProps {
  label?: string;
  value?: string;
  className?: string;
}

const DOT_INDICES = [0, 1, 2] as const;

export function CurrentlyTile({
  label = aboutData.currentlyBuilding.label,
  value = aboutData.currentlyBuilding.value,
  className = "",
}: CurrentlyTileProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!shouldRenderTodoValue(value)) {
    return null;
  }

  if (isTodo(value)) {
    return (
      <BentoCard
        className={`h-full p-5 sm:p-6 flex flex-col justify-between gap-4 ${className}`.trim()}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#14110F]/70">
            {label}
          </span>
          <span className="rounded-full border border-dashed border-[#BDB3A5] bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#14110F]/70">
            TODO
          </span>
        </div>

        <div
          className={`rounded-2xl px-3.5 py-3 font-mono text-xs leading-relaxed ${TODO_DEV_OUTLINE_CLASS}`}
        >
          {value.trim().toUpperCase() === "TODO" ? "TODO" : value}
        </div>
      </BentoCard>
    );
  }

  return (
    <BentoCard
      tilt
      maxTiltDeg={3}
      hoverLift
      className={`h-full p-5 sm:p-6 flex flex-col justify-between gap-4 ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#14110F]/70">
          {label}
        </span>

        <span aria-hidden="true" className="inline-flex items-center gap-1">
          {DOT_INDICES.map((dotIndex) => (
            <motion.span
              key={dotIndex}
              initial={false}
              animate={
                prefersReducedMotion
                  ? { opacity: 0.75, y: 0 }
                  : {
                      opacity: [0.3, 1, 0.3],
                      y: [0, -2.5, 0],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 1.2,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: dotIndex * 0.18,
                    }
              }
              className="h-1.5 w-1.5 rounded-full bg-[#FF6A13]"
            />
          ))}
        </span>
      </div>

      <p className="font-sans text-base sm:text-lg font-medium leading-snug text-[#14110F]">
        {value}
      </p>
    </BentoCard>
  );
}

export default CurrentlyTile;
