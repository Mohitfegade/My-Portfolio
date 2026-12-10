"use client";

import { memo, useCallback } from "react";
import { motion } from "framer-motion";
import { BurstGlyph, type GlyphName } from "@/components/BurstGlyph";
import { CursorTag } from "@/components/CursorTag";
import { LogoChip } from "@/components/LogoChip";
import { SKILLS_EASE } from "@/lib/skillsMotion";

export interface BurstItem {
  id: string;
  burstId: string;
  kind: "pill" | "glyph" | "logo";
  originX: number;
  originY: number;
  flightX?: number;
  flightY?: number;
  x: number;
  y: number;
  rotation: number;
  spinDeg: number;
  delayMs: number;
  durationMs: number;
  createdAt: number;
  exiting?: boolean;
  text?: string;
  pillStyle?: "solid" | "ink" | "outline";
  tone?: string;
  textColor?: string;
  arrow?: boolean;
  glyphName?: GlyphName;
  glyphSize?: number;
  glyphColor?: string;
  glyphAccent?: string;
  glyphOutline?: boolean;
  logoSrc?: string;
  logoFallback?: string;
  logoSize?: number;
}

export interface BurstRing {
  id: string;
  x: number;
  y: number;
  color: string;
  createdAt: number;
}

export interface BurstLayerProps {
  rings: readonly BurstRing[];
  items: readonly BurstItem[];
  registerItemElement?: (id: string, el: HTMLElement | null) => void;
  reducedMotion?: boolean;
}

const BurstRingEffect = memo(function BurstRingEffect({
  ring,
}: {
  ring: BurstRing;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0"
      style={{ transform: `translate3d(${ring.x}px, ${ring.y}px, 0)` }}
    >
      <motion.div
        className="absolute -left-7 -top-7 h-14 w-14 rounded-full border-2"
        style={{
          borderColor: ring.color,
          willChange: "transform, opacity",
        }}
        initial={{ scale: 0.2, opacity: 0.95 }}
        animate={{ scale: 2.55, opacity: 0 }}
        transition={{ duration: 0.45, ease: SKILLS_EASE }}
      />
    </div>
  );
});

function renderBurstItemContent(item: BurstItem) {
  switch (item.kind) {
    case "pill":
      return (
        <CursorTag
          text={item.text ?? ""}
          style={item.pillStyle}
          tone={item.tone ?? "#FF6A13"}
          textColor={item.textColor}
          arrow={item.arrow}
        />
      );
    case "glyph":
      return (
        <BurstGlyph
          name={item.glyphName ?? "star4"}
          size={item.glyphSize ?? 24}
          color={item.glyphColor ?? "#14110F"}
          accent={item.glyphAccent}
          outline={item.glyphOutline}
        />
      );
    case "logo":
      return (
        <LogoChip
          src={item.logoSrc}
          fallback={item.logoFallback ?? "?"}
          size={item.logoSize ?? 28}
        />
      );
  }
}

const BurstItemRow = memo(function BurstItemRow({
  item,
  registerItemElement,
}: {
  item: BurstItem;
  registerItemElement?: (id: string, el: HTMLElement | null) => void;
}) {
  const handleRef = useCallback(
    (el: HTMLDivElement | null) => {
      registerItemElement?.(item.id, el);
    },
    [item.id, registerItemElement]
  );

  return (
    <div
      data-burst-item-id={item.id}
      ref={handleRef}
      className="pointer-events-none absolute left-0 top-0 select-none will-change-transform"
      style={{
        transform: `translate3d(${item.x}px, ${item.y}px, 0) translate(-50%, -50%) rotate(${item.rotation}deg)`,
      }}
    >
      {renderBurstItemContent(item)}
    </div>
  );
});

/**
 * Renders transient expanding burst rings and spawned pill/glyph/logo items inside the canvas.
 */
export function BurstLayer({
  rings,
  items,
  registerItemElement,
  reducedMotion = false,
}: BurstLayerProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[25] overflow-hidden"
      style={{ contain: "layout paint" }}
    >
      {!reducedMotion &&
        rings.map((ring) => <BurstRingEffect key={ring.id} ring={ring} />)}

      {items.map((item) => (
        <BurstItemRow
          key={item.id}
          item={item}
          registerItemElement={registerItemElement}
        />
      ))}
    </div>
  );
}

export default BurstLayer;
