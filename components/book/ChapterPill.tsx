"use client";

import type { Spread } from "@/lib/story/types";

export interface ChapterPillProps {
  openIndex: number;
  totalSpreads: number;
  activeSpread: Spread | null;
}

/**
 * Small bottom-center chapter status pill replacing the old PREV / NEXT text bar (SPEC 4):
 * e.g. "ABOUT · 01 / 05"
 */
export function ChapterPill({
  openIndex,
  totalSpreads,
  activeSpread,
}: ChapterPillProps) {
  if (openIndex <= 0) return null;

  const isBack = openIndex > totalSpreads;
  const label = isBack
    ? "BACK COVER"
    : `${(activeSpread?.tabLabel ?? "CHAPTER").toUpperCase()} · ${String(openIndex).padStart(2, "0")} / ${String(totalSpreads).padStart(2, "0")}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[3.6%] left-1/2 z-[32] -translate-x-1/2"
    >
      <span className="inline-flex items-center rounded-full border border-white/20 bg-[#14110F]/82 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFDF8] tabular-nums shadow-md backdrop-blur-sm">
        {label}
      </span>
    </div>
  );
}

export default ChapterPill;
