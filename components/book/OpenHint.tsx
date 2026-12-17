"use client";

import { BOOK_ANCHOR, CLOSED_BOOK_C, c } from "@/lib/story/stageUnits";

export interface OpenHintProps {
  visible: boolean;
}

/**
 * Subtle helper cue directly below the closed cover that fades out permanently
 * after the visitor's first interaction (SPEC 2).
 */
export function OpenHint({ visible }: OpenHintProps) {
  return (
    <div
      aria-hidden={!visible || undefined}
      style={{
        left: `${BOOK_ANCHOR.centerXPct}%`,
        top: `calc(${BOOK_ANCHOR.centerYPct}% + ${c(CLOSED_BOOK_C.height / 2 + 0.14)})`,
      }}
      className={`pointer-events-none absolute z-[31] -translate-x-1/2 transition-opacity duration-400 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <span className="inline-block rounded-full border border-white/20 bg-[#14110F]/72 px-3.5 py-1 font-mono text-[11px] tracking-[0.14em] text-[#FFFDF8]/90 shadow-sm backdrop-blur-sm">
        Click the cover to open
      </span>
    </div>
  );
}

export default OpenHint;
