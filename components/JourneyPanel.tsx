"use client";

import { motion, type MotionValue } from "framer-motion";
import { getChapterTheme } from "@/lib/colorUtils";
import { getChapterColor } from "@/lib/journeyConfig";
import CapsuleLabel from "./CapsuleLabel";

export interface JourneyPanelProps {
  chapterCount: number;
  outerClipPath: MotionValue<string>;
  innerClipPath: MotionValue<string>;
  borderOpacity: MotionValue<number>;
  capsuleShellOpacity: MotionValue<number>;
  capsuleLabelOpacity: MotionValue<number>;
  bgColor: MotionValue<string>;
}

export function JourneyPanel({
  chapterCount,
  outerClipPath,
  innerClipPath,
  borderOpacity,
  capsuleShellOpacity,
  capsuleLabelOpacity,
  bgColor,
}: JourneyPanelProps) {
  const lastHex = getChapterColor(Math.max(0, chapterCount - 1));
  const lastTheme = getChapterTheme(lastHex);

  return (
    <>
      {/* Thin 1.5px border layer that fades out across first half of shrink (invisible in capsule state) */}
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

      <CapsuleLabel
        opacity={capsuleLabelOpacity}
        textColor={lastTheme.text}
      />
    </>
  );
}

export default JourneyPanel;
