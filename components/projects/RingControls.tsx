"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export interface RingControlsProps {
  count: number;
  activeIndex: number;
  activeTitle: string;
  showHint: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
}

export function RingControls({
  count,
  activeIndex,
  activeTitle,
  showHint,
  onPrev,
  onNext,
  onSelect,
}: RingControlsProps) {
  if (count <= 0) return null;
  const counter = `${String(activeIndex + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;

  return (
    <div className="mt-5 flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous project"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#14110F]/18 bg-[#FFFDF8] text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Projects">
          {Array.from({ length: count }).map((_, i) => {
            const active = i === activeIndex;
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show project ${i + 1}`}
                onClick={() => onSelect(i)}
                className={`h-1.5 rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] ${
                  active
                    ? "w-4 bg-[#FF6A13]"
                    : "w-1.5 bg-[#14110F]/22 hover:bg-[#14110F]/45"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next project"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#14110F]/18 bg-[#FFFDF8] text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.14em] text-[#14110F]/70">
        <span className="font-semibold text-[#14110F]">{counter}</span>
        <span aria-hidden="true">·</span>
        <span>{activeTitle}</span>
      </div>

      <p
        aria-hidden="true"
        className={`font-mono text-[11px] uppercase tracking-[0.18em] text-[#14110F]/45 transition-opacity duration-300 ${
          showHint ? "opacity-100" : "opacity-0"
        }`}
      >
        DRAG TO ROTATE
      </p>

      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {`Project ${activeIndex + 1} of ${count}: ${activeTitle}`}
      </div>
    </div>
  );
}

export default RingControls;
