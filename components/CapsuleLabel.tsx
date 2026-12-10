"use client";

import { motion, type MotionValue } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { CAPSULE_H, CAPSULE_LEFT, CAPSULE_W } from "@/lib/journeyConfig";

export interface CapsuleLabelProps {
  opacity: MotionValue<number>;
  textColor?: string;
}

export function CapsuleLabel({
  opacity,
  textColor = "#14110F",
}: CapsuleLabelProps) {
  return (
    <motion.div
      aria-hidden="true"
      style={{
        opacity,
        left: CAPSULE_LEFT,
        width: CAPSULE_W,
        height: CAPSULE_H,
        color: textColor,
      }}
      className="pointer-events-none absolute top-1/2 z-20 flex -translate-y-1/2 select-none items-center justify-center gap-2 px-4"
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em]">
        MY JOURNEY
      </span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </motion.div>
  );
}

export default CapsuleLabel;
