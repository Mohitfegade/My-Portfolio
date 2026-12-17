"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { CONTROLS_C } from "@/lib/story/stageUnits";

export interface ChevronButtonsProps {
  openIndex: number;
  maxOpenIndex: number;
  isTurning?: boolean;
  onPrev: () => void;
  onNext: () => void;
}

/**
 * Circular 44px chevron controls anchored at 3.2% from the stage left/right edges at 50% height (SPEC 4).
 * Left button is shown only after the cover is open; both disable at the ends.
 */
export function ChevronButtons({
  openIndex,
  maxOpenIndex,
  isTurning = false,
  onPrev,
  onNext,
}: ChevronButtonsProps) {
  const showLeft = openIndex > 0;
  const disablePrev = openIndex <= 0 || isTurning;
  const disableNext = openIndex >= maxOpenIndex || isTurning;
  const btnSize = `${CONTROLS_C.chevronSizePx}px`;

  return (
    <>
      {showLeft ? (
        <button
          type="button"
          onClick={onPrev}
          disabled={disablePrev}
          aria-label="Previous page"
          style={{
            left: `${CONTROLS_C.chevronEdgeInsetPct}%`,
            width: btnSize,
            height: btnSize,
          }}
          className="pointer-events-auto absolute top-1/2 z-[32] flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#14110F]/90 text-[#FFFDF8] shadow-[0_8px_20px_rgba(0,0,0,0.28)] transition-transform duration-150 hover:scale-105 hover:bg-[#14110F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] disabled:cursor-default disabled:opacity-35 disabled:hover:scale-100"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}

      <button
        type="button"
        onClick={onNext}
        disabled={disableNext}
        aria-label="Next page"
        style={{
          right: `${CONTROLS_C.chevronEdgeInsetPct}%`,
          width: btnSize,
          height: btnSize,
        }}
        className="pointer-events-auto absolute top-1/2 z-[32] flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#14110F]/90 text-[#FFFDF8] shadow-[0_8px_20px_rgba(0,0,0,0.28)] transition-transform duration-150 hover:scale-105 hover:bg-[#14110F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] disabled:cursor-default disabled:opacity-35 disabled:hover:scale-100"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </>
  );
}

export default ChevronButtons;
