"use client";

import type { Transition, Variants } from "framer-motion";
import {
  SECTION_EASE,
  SECTION_VIEWPORT,
  useInViewOnce,
} from "@/lib/sectionMotion";

export { SECTION_EASE, SECTION_VIEWPORT, useInViewOnce };

export const WORDMARK_ENTRANCE_STAGGER_S = 0.035;
export const WORDMARK_ENTRANCE_DURATION_S = 0.52;
export const WORDMARK_ENTRANCE_Y = "35%";

export const WORDMARK_HOVER_TRANSFORM_MS = 280;
export const WORDMARK_HOVER_TRANSFORM_EASE = "cubic-bezier(0.34, 1.56, 0.64, 1)";
export const WORDMARK_HOVER_COLOR_MS = 220;
export const WORDMARK_LEAVE_DURATION_MS = 450;
export const WORDMARK_TOUCH_RESET_MS = 700;

export const FOOTER_TOAST_DURATION_MS = 1500;

export const FOOTER_LINK_TRANSITION: Transition = {
  duration: 0.24,
  ease: SECTION_EASE,
};

export function getWordmarkLetterEntranceVariants(
  reducedMotion = false,
): Variants {
  if (reducedMotion) {
    return {
      hidden: { opacity: 1, y: 0 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0 },
      },
    };
  }

  return {
    hidden: {
      opacity: 0,
      y: WORDMARK_ENTRANCE_Y,
    },
    visible: (index: number) => ({
      opacity: 1,
      y: "0%",
      transition: {
        duration: WORDMARK_ENTRANCE_DURATION_S,
        delay: index * WORDMARK_ENTRANCE_STAGGER_S,
        ease: SECTION_EASE,
      },
    }),
  };
}

export function getFooterToastVariants(reducedMotion = false): Variants {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.01 } },
      exit: { opacity: 0, transition: { duration: 0.01 } },
    };
  }

  return {
    initial: { opacity: 0, y: 6, scale: 0.96 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.18, ease: SECTION_EASE },
    },
    exit: {
      opacity: 0,
      y: -4,
      scale: 0.96,
      transition: { duration: 0.16, ease: SECTION_EASE },
    },
  };
}
