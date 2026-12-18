"use client";

import { useRef, type MouseEvent } from "react";
import { RubberStamp } from "@/components/book/art";
import type { StampInfo } from "@/lib/story/types";
import { useChapterStamps } from "./useStamps";

export interface StampButtonProps {
  itemId: string;
  title?: string;
  stamp?: StampInfo;
  enabled?: boolean;
  onToggle?: (itemId: string) => void;
  className?: string;
}

export function StampButton({
  itemId,
  title,
  stamp,
  enabled,
  onToggle,
  className = "",
}: StampButtonProps) {
  const chapter = useChapterStamps();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  const isEnabled = enabled ?? chapter.enabled;
  if (!isEnabled) {
    return null;
  }

  const currentStamp = stamp ?? chapter.stamps[itemId] ?? {
    count: 0,
    mine: false,
  };
  const { count, mine } = currentStamp;
  const handleToggle = onToggle ?? chapter.toggleStamp;
  const labelTitle = title?.trim() || "item";

  const triggerStampAnimation = () => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      return;
    }

    if (typeof buttonRef.current?.animate === "function") {
      buttonRef.current.animate(
        [
          { transform: "scale(1.5, 1.5)" },
          { transform: "scale(0.92, 1.06)", offset: 0.45 },
          { transform: "scale(1.04, 0.97)", offset: 0.75 },
          { transform: "scale(1, 1)" },
        ],
        {
          duration: 320,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }

    if (typeof ringRef.current?.animate === "function") {
      ringRef.current.animate(
        [
          { transform: "scale(0.85)", opacity: 0.7 },
          { transform: "scale(1.65)", opacity: 0 },
        ],
        {
          duration: 420,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        },
      );
    }
  };

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    handleToggle(itemId);
    triggerStampAnimation();
    if (typeof navigator !== "undefined") {
      navigator.vibrate?.(10);
    }
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleClick}
      aria-pressed={mine}
      aria-label={`Stamp this ${labelTitle}. ${count} stamps`}
      className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium tracking-tight transition-colors select-none ${
        mine
          ? "border-[#C23B22]/55 bg-[#C23B22]/10 text-[#9B2613] hover:bg-[#C23B22]/15"
          : "border-[#14110F]/20 bg-[#FAF7F2]/85 text-[#14110F]/80 hover:border-[#C23B22]/45 hover:text-[#9B2613]"
      } ${className}`.trim()}
    >
      <span
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full border border-[#C23B22]/60 opacity-0"
      />

      {mine && (
        <span
          aria-hidden="true"
          className="pointer-events-none inline-flex h-4 w-8 shrink-0 -rotate-6 items-center justify-center"
        >
          <RubberStamp
            id={`stamp-mark-${itemId}`}
            text="STAMPED"
            rotate={-6}
            inkTexture={false}
            className="h-4 w-8 opacity-90"
          />
        </span>
      )}

      <span>{mine ? "Stamped" : "Stamp it"}</span>

      {count >= 1 && (
        <span className="font-mono text-[11px] font-semibold tabular-nums leading-none">
          {count}
        </span>
      )}
    </button>
  );
}

export default StampButton;
