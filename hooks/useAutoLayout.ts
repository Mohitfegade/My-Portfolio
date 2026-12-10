"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import type {
  AutoLayoutResult,
  SkillItem,
  SkillsBreakpoint,
  TileSlot,
} from "@/types/skills";

const DEFAULT_CANVAS_WIDTH = 1120;
const DEFAULT_DESKTOP_HEIGHT = 520;
const DEFAULT_MOBILE_HEIGHT = 560;
const DESKTOP_MIN_WIDTH = 768;
const TABLET_MIN_WIDTH = 520;
const DESKTOP_MIN_HEIGHT = 460;
const MOBILE_MIN_HEIGHT = 520;
const CONTROLS_CLEARANCE_TOP = 76;
const MESS_HEIGHT = 110;
const MIN_MESS_TOP = 220;
const LABEL_OFFSET = 6;
const LABEL_HEIGHT = 18;
const LABEL_FOOTPRINT = LABEL_OFFSET + LABEL_HEIGHT;
const MIN_ROW_GAP = 10;
const EDGE_PADDING_Y = 4;

interface BreakpointConfig {
  breakpoint: SkillsBreakpoint;
  tileSize: number;
  gapX: number;
  preferredRowGap: number;
  maxPerRow: number;
}

function getBreakpointConfig(width: number): BreakpointConfig {
  if (width >= DESKTOP_MIN_WIDTH) {
    return {
      breakpoint: "desktop",
      tileSize: 64,
      gapX: 44,
      preferredRowGap: 36,
      maxPerRow: 5,
    };
  }
  if (width >= TABLET_MIN_WIDTH) {
    return {
      breakpoint: "tablet",
      tileSize: 56,
      gapX: 32,
      preferredRowGap: 32,
      maxPerRow: 4,
    };
  }
  return {
    breakpoint: "mobile",
    tileSize: 52,
    gapX: 20,
    preferredRowGap: 28,
    maxPerRow: 3,
  };
}

function getFallbackCanvasHeight(canvasWidth: number): number {
  const isDesktop = canvasWidth >= DESKTOP_MIN_WIDTH;
  if (typeof window === "undefined") {
    return isDesktop ? DEFAULT_DESKTOP_HEIGHT : DEFAULT_MOBILE_HEIGHT;
  }
  const vh = window.innerHeight;
  if (isDesktop) {
    return Math.min(560, Math.max(DESKTOP_MIN_HEIGHT, Math.round(vh * 0.62)));
  }
  return Math.min(640, Math.max(MOBILE_MIN_HEIGHT, Math.round(vh * 0.72)));
}

function distributeRows(totalItems: number, maxPerRow: number): number[] {
  if (totalItems <= 0) return [];
  const rowCount = Math.ceil(totalItems / maxPerRow);
  const baseCount = Math.floor(totalItems / rowCount);
  const remainder = totalItems % rowCount;
  const rows: number[] = [];
  for (let r = 0; r < rowCount; r += 1) {
    rows.push(baseCount + (r < remainder ? 1 : 0));
  }
  return rows;
}

export function computeAutoLayout(
  width: number,
  height: number,
  items: readonly SkillItem[]
): AutoLayoutResult {
  const canvasWidth =
    Number.isFinite(width) && width > 0
      ? Math.round(width)
      : DEFAULT_CANVAS_WIDTH;

  const { breakpoint, tileSize, gapX, preferredRowGap, maxPerRow } =
    getBreakpointConfig(canvasWidth);

  const minCanvasHeight =
    breakpoint === "desktop" ? DESKTOP_MIN_HEIGHT : MOBILE_MIN_HEIGHT;
  const measuredOrFallbackHeight =
    Number.isFinite(height) && height > 0
      ? Math.round(height)
      : getFallbackCanvasHeight(canvasWidth);
  const canvasHeight = Math.max(minCanvasHeight, measuredOrFallbackHeight);

  const controlsClearanceTop =
    breakpoint === "mobile" ? 116 : CONTROLS_CLEARANCE_TOP;
  const messHeight = MESS_HEIGHT;
  const messTop = Math.max(MIN_MESS_TOP, canvasHeight - messHeight);

  const rowCounts = distributeRows(items.length, maxPerRow);
  const rowCount = rowCounts.length;

  const availableHeight = messTop - controlsClearanceTop;
  let rowGap = preferredRowGap;

  if (rowCount >= 2) {
    const maxFittingGap = Math.floor(
      (availableHeight -
        rowCount * tileSize -
        LABEL_FOOTPRINT -
        EDGE_PADDING_Y * 2) /
        (rowCount - 1)
    );
    rowGap = Math.max(MIN_ROW_GAP, Math.min(preferredRowGap, maxFittingGap));
  }

  const totalContentHeight =
    rowCount > 0
      ? rowCount * tileSize + (rowCount - 1) * rowGap + LABEL_FOOTPRINT
      : 0;

  const centeredStartY =
    controlsClearanceTop +
    Math.floor((availableHeight - totalContentHeight) / 2);
  const startY = Math.max(controlsClearanceTop, centeredStartY);

  const slots: TileSlot[] = [];

  let itemIndex = 0;
  for (let r = 0; r < rowCount; r += 1) {
    const colsInRow = rowCounts[r];
    const rowWidth =
      colsInRow * tileSize + Math.max(0, colsInRow - 1) * gapX;
    const rowStartX = Math.round((canvasWidth - rowWidth) / 2);
    const rowY = Math.round(startY + r * (tileSize + rowGap));
    const labelY = rowY + tileSize + LABEL_OFFSET;

    for (let c = 0; c < colsInRow; c += 1) {
      const item = items[itemIndex];
      if (!item) break;

      const x = rowStartX + c * (tileSize + gapX);
      slots.push({
        id: item.id,
        index: itemIndex,
        row: r,
        col: c,
        x,
        y: rowY,
        size: tileSize,
        labelY,
      });

      itemIndex += 1;
    }
  }

  return {
    breakpoint,
    tileSize,
    gapX,
    rowGap,
    slots,
    canvasWidth,
    canvasHeight,
    controlsClearanceTop,
    messTop,
    messHeight,
  };
}

export function useAutoLayout(
  containerRef: RefObject<HTMLElement | null>,
  items: readonly SkillItem[]
): AutoLayoutResult {
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: DEFAULT_CANVAS_WIDTH,
    height: DEFAULT_DESKTOP_HEIGHT,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;

    const measureNow = () => {
      const rect = el.getBoundingClientRect();
      const nextWidth = Math.round(el.clientWidth || rect.width);
      const nextHeight = Math.round(el.clientHeight || rect.height);
      if (nextWidth <= 0 || nextHeight <= 0) return;

      setSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    const scheduleMeasure = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        measureNow();
      });
    };

    measureNow();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => {
        scheduleMeasure();
      });
      observer.observe(el);

      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        observer.disconnect();
      };
    }

    window.addEventListener("resize", scheduleMeasure);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [containerRef]);

  return useMemo(
    () => computeAutoLayout(size.width, size.height, items),
    [size.width, size.height, items]
  );
}

export default useAutoLayout;
