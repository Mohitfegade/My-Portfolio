"use client";

import { motion, type MotionValue } from "framer-motion";

export interface BigNumeralProps {
  number: string;
  strokeColor?: string;
  x?: MotionValue<number>;
  className?: string;
}

export function BigNumeral({
  number,
  strokeColor = "rgba(20, 17, 15, 0.22)",
  x,
  className = "",
}: BigNumeralProps) {
  return (
    <motion.div
      aria-hidden="true"
      style={x ? { x } : undefined}
      className={`pointer-events-none select-none font-display leading-[0.82] tracking-tight text-transparent ${className}`.trim()}
    >
      <span
        className="block text-[46svh] md:text-[54svh] lg:text-[70svh]"
        style={{
          WebkitTextStroke: `2px ${strokeColor}`,
          color: "transparent",
        }}
      >
        {number}
      </span>
    </motion.div>
  );
}

export default BigNumeral;
