"use client";

import type { ChapterTheme } from "@/lib/colorUtils";
import type { StickerName } from "@/types/journey";
import Sticker from "./Sticker";

export interface StickerLayerProps {
  stickers: readonly StickerName[];
  theme?: ChapterTheme;
  reducedMotion?: boolean;
  className?: string;
}

const COLLAGE_SLOTS = [
  { top: "8%", right: "8%", size: 92, rotate: -9 },
  { bottom: "14%", right: "14%", size: 84, rotate: 11 },
  { top: "48%", right: "4%", size: 74, rotate: -6 },
] as const;

export function StickerLayer({
  stickers,
  theme,
  reducedMotion = false,
  className = "",
}: StickerLayerProps) {
  if (!stickers.length) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[8] ${className}`.trim()}
    >
      {stickers.slice(0, COLLAGE_SLOTS.length).map((name, idx) => {
        const slot = COLLAGE_SLOTS[idx];
        return (
          <div
            key={`${name}-${idx}`}
            style={{
              top: "top" in slot ? slot.top : undefined,
              bottom: "bottom" in slot ? slot.bottom : undefined,
              right: slot.right,
            }}
            className="absolute"
          >
            <Sticker
              name={name}
              size={slot.size}
              rotate={slot.rotate}
              theme={theme}
              reducedMotion={reducedMotion}
            />
          </div>
        );
      })}
    </div>
  );
}

export default StickerLayer;
