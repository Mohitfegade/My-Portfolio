"use client";

import { motion, type MotionValue } from "framer-motion";

export interface JourneyPanelProps {
  outerClipPath: MotionValue<string>;
  innerClipPath: MotionValue<string>;
  borderOpacity: MotionValue<number>;
  capsuleShellOpacity: MotionValue<number>;
  bgColor: MotionValue<string>;
}

export function JourneyPanel({
  outerClipPath,
  innerClipPath,
  borderOpacity,
  capsuleShellOpacity,
  bgColor,
}: JourneyPanelProps) {
  return (
    <>
      {/* Thin 1.5px border layer */}
      <motion.div
        aria-hidden="true"
        style={{
          clipPath: outerClipPath,
          opacity: borderOpacity,
        }}
        className="pointer-events-none absolute inset-0 z-0 bg-[#14110F]"
      />

      {/* Colored panel surface with subtle 4% dot-grid texture */}
      <motion.div
        aria-hidden="true"
        style={{
          clipPath: innerClipPath,
          backgroundColor: bgColor,
          opacity: capsuleShellOpacity,
        }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "radial-gradient(#14110F 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
      </motion.div>
    </>
  );
}

export default JourneyPanel;
