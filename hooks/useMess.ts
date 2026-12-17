"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BurstItem, BurstRing } from "@/components/BurstLayer";
import type { CursorPillStyle } from "@/components/CursorTag";
import type { BurstPack, GlyphName } from "@/data/burstPacks";
import {
  outlineTextColor,
  type BurstToneSwatch,
  type BurstTones,
} from "@/lib/skillColors";
import { resolveSkillLogo } from "@/lib/skillLogos";
import type { Point2D } from "@/types/skills";

export type { BurstItem, BurstRing };

export interface KeepClearRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type BurstItemKind = BurstItem["kind"];

export interface SpawnBurstOptions {
  id: string;
  pack: BurstPack;
  tones: BurstTones;
  canvas: { w: number; h: number };
  keepClear: KeepClearRect;
  isMobile: boolean;
  appName?: string;
}

export interface UseMessOptions {
  maxTags?: number;
  reducedMotion?: boolean;
}

export interface UseMessReturn {
  items: BurstItem[];
  rings: BurstRing[];
  spawn: (origin: Point2D, opts: SpawnBurstOptions) => void;
  removeItems: (ids: ReadonlySet<string>) => void;
  clear: () => void;
  registerItemElement: (id: string, el: HTMLElement | null) => void;
}

const DESKTOP_COUNTS = { pill: 12, glyph: 8, logo: 3 } as const;
const MOBILE_COUNTS = { pill: 7, glyph: 5, logo: 2 } as const;
const DESKTOP_DEFAULT_CAP = 500;
const MOBILE_DEFAULT_CAP = 150;

const CANVAS_RAY_PAD = 20;
const CANVAS_LAND_PAD = 16;
const KEEP_CLEAR_PAD = 10;
const RING_TTL_MS = 500;
const EXIT_FADE_MS = 300;
const BURST_SOUND_SRC = "/sounds/logoBurst.mp3";
const BURST_SOUND_VOLUME = 0.65;
const MAX_ACTIVE_BURST_AUDIO = 6;

const INK_HEX = "#14110F" as const;
const CREAM_HEX = "#FFFDF8" as const;

let activeAudioCount = 0;

/**
 * Plays the logo burst click sound effect with non-blocking overlap support.
 */
function playLogoBurstSound(): void {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    return;
  }
  if (activeAudioCount >= MAX_ACTIVE_BURST_AUDIO) {
    return;
  }

  try {
    const audio = new Audio(BURST_SOUND_SRC);
    audio.volume = BURST_SOUND_VOLUME;
    activeAudioCount += 1;

    const release = () => {
      activeAudioCount = Math.max(0, activeAudioCount - 1);
      audio.removeEventListener("ended", release);
      audio.removeEventListener("error", release);
    };

    audio.addEventListener("ended", release);
    audio.addEventListener("error", release);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        release();
      });
    }
  } catch {
    // Ignore audio initialization failures in restricted environments.
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Evenly interleaves pills, glyphs, and logos across N radial slots using
 * Bresenham-style proportional accumulators so every direction mixes all kinds.
 */
function buildInterleavedKinds(
  pillCount: number,
  glyphCount: number,
  logoCount: number,
): BurstItemKind[] {
  const total = pillCount + glyphCount + logoCount;
  if (total <= 0) return [];

  const remaining = { pill: pillCount, glyph: glyphCount, logo: logoCount };
  const acc = { pill: 0, glyph: 0, logo: 0 };
  const order: BurstItemKind[] = [];

  for (let i = 0; i < total; i += 1) {
    if (remaining.pill > 0) acc.pill += pillCount;
    if (remaining.glyph > 0) acc.glyph += glyphCount;
    if (remaining.logo > 0) acc.logo += logoCount;

    let chosen: BurstItemKind = "pill";
    let bestScore = -Infinity;

    if (remaining.pill > 0 && acc.pill > bestScore) {
      bestScore = acc.pill;
      chosen = "pill";
    }
    if (remaining.glyph > 0 && acc.glyph > bestScore) {
      bestScore = acc.glyph;
      chosen = "glyph";
    }
    if (remaining.logo > 0 && acc.logo > bestScore) {
      chosen = "logo";
    }

    acc[chosen] -= total;
    remaining[chosen] -= 1;
    order.push(chosen);
  }

  return order;
}

/**
 * Picks `count` pill labels from `sourceWords` without repeating the same word back-to-back.
 */
function buildPillWords(
  count: number,
  sourceWords: readonly string[],
  fallbackWord: string,
  prevLastWord: string | null,
): string[] {
  if (count <= 0) return [];

  const seen = new Set<string>();
  const uniqueWords: string[] = [];
  for (const raw of sourceWords) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueWords.push(clean);
  }

  if (uniqueWords.length === 0) {
    uniqueWords.push(fallbackWord);
  }

  const result: string[] = [];
  let bag = shuffleArray(uniqueWords);
  let bagIdx = 0;
  let prev = prevLastWord;

  for (let i = 0; i < count; i += 1) {
    if (bagIdx >= bag.length) {
      bag = shuffleArray(uniqueWords);
      bagIdx = 0;
    }

    let candidate = bag[bagIdx];
    if (uniqueWords.length > 1 && candidate === prev) {
      let swapIdx = -1;
      for (let j = bagIdx + 1; j < bag.length; j += 1) {
        if (bag[j] !== prev) {
          swapIdx = j;
          break;
        }
      }
      if (swapIdx !== -1) {
        [bag[bagIdx], bag[swapIdx]] = [bag[swapIdx], bag[bagIdx]];
        candidate = bag[bagIdx];
      } else {
        const alternatives = uniqueWords.filter((w) => w !== prev);
        if (alternatives.length > 0) {
          candidate =
            alternatives[Math.floor(Math.random() * alternatives.length)];
        }
      }
    }

    bagIdx += 1;
    result.push(candidate);
    prev = candidate;
  }

  return result;
}

/**
 * Builds pill surface styles distributed at ~55% solid, 25% ink, 20% outline.
 */
function buildPillStyles(count: number): CursorPillStyle[] {
  if (count <= 0) return [];

  const solidTarget = count * 0.55;
  const inkTarget = count * 0.25;

  const solidCount =
    Math.floor(solidTarget) + (Math.random() < solidTarget % 1 ? 1 : 0);
  const inkCount = Math.min(
    count - solidCount,
    Math.floor(inkTarget) + (Math.random() < inkTarget % 1 ? 1 : 0),
  );
  const outlineCount = Math.max(0, count - solidCount - inkCount);

  const styles: CursorPillStyle[] = [
    ...Array<CursorPillStyle>(solidCount).fill("solid"),
    ...Array<CursorPillStyle>(inkCount).fill("ink"),
    ...Array<CursorPillStyle>(outlineCount).fill("outline"),
  ];

  return shuffleArray(styles);
}

/**
 * Cycles evenly through a shuffled copy of the available solid swatches.
 */
function createSwatchPicker(swatches: readonly BurstToneSwatch[], fallbackHex: string) {
  const pool: BurstToneSwatch[] =
    swatches.length > 0
      ? [...swatches]
      : [
          {
            tone: fallbackHex || "#FF6A13",
            textColor: CREAM_HEX,
            borderBottom: `2px solid ${INK_HEX}`,
          },
        ];
  let bag = shuffleArray(pool);
  let idx = 0;

  return (): BurstToneSwatch => {
    if (idx >= bag.length) {
      bag = shuffleArray(pool);
      idx = 0;
    }
    const chosen = bag[idx];
    idx += 1;
    return chosen;
  };
}

function createGlyphPicker(glyphs: readonly GlyphName[]) {
  const pool: GlyphName[] =
    glyphs.length > 0 ? [...glyphs] : ["star4", "circle"];
  let bag = shuffleArray(pool);
  let idx = 0;

  return (): GlyphName => {
    if (idx >= bag.length) {
      bag = shuffleArray(pool);
      idx = 0;
    }
    const chosen = bag[idx];
    idx += 1;
    return chosen;
  };
}

function isInsideKeepClear(x: number, y: number, rect: KeepClearRect): boolean {
  if (rect.width <= 0 || rect.height <= 0) return false;
  return (
    x >= rect.x - KEEP_CLEAR_PAD &&
    x <= rect.x + rect.width + KEEP_CLEAR_PAD &&
    y >= rect.y - KEEP_CLEAR_PAD &&
    y <= rect.y + rect.height + KEEP_CLEAR_PAD
  );
}

/**
 * Ray-casts from `origin` along `(dx, dy)` to `[CANVAS_RAY_PAD, w - CANVAS_RAY_PAD] x [CANVAS_RAY_PAD, h - CANVAS_RAY_PAD]`
 * to pick an expressive 360-degree air burst apex spread across the window.
 */
function pickRadialBurstApex(
  origin: { x: number; y: number },
  angle: number,
  canvas: { w: number; h: number },
  existingApexes: readonly { x: number; y: number }[],
): { x: number; y: number } {
  const landMinX = CANVAS_LAND_PAD;
  const landMaxX = Math.max(CANVAS_LAND_PAD, canvas.w - CANVAS_LAND_PAD);
  const landMinY = CANVAS_LAND_PAD;
  const landMaxY = Math.max(CANVAS_LAND_PAD, canvas.h - CANVAS_LAND_PAD);

  const rayMinX = Math.min(CANVAS_RAY_PAD, landMaxX);
  const rayMaxX = Math.max(rayMinX, canvas.w - CANVAS_RAY_PAD);
  const rayMinY = Math.min(CANVAS_RAY_PAD, landMaxY);
  const rayMaxY = Math.max(rayMinY, canvas.h - CANVAS_RAY_PAD);

  const ox = clamp(origin.x, rayMinX, rayMaxX);
  const oy = clamp(origin.y, rayMinY, rayMaxY);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);

  const tx =
    dx > 1e-6
      ? (rayMaxX - ox) / dx
      : dx < -1e-6
        ? (rayMinX - ox) / dx
        : Infinity;
  const ty =
    dy > 1e-6
      ? (rayMaxY - oy) / dy
      : dy < -1e-6
        ? (rayMinY - oy) / dy
        : Infinity;
  const tMax = Math.max(0, Math.min(tx, ty));

  const candidates: Array<{ x: number; y: number }> = [];
  for (let k = 0; k < 5; k += 1) {
    const frac = 0.28 + ((k + Math.random()) / 5) * 0.64;
    const dist = frac * tMax;
    candidates.push({
      x: clamp(origin.x + dx * dist, landMinX, landMaxX),
      y: clamp(origin.y + dy * dist, landMinY, landMaxY),
    });
  }

  if (existingApexes.length === 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  let best = candidates[0];
  let bestMinDistSq = -1;
  for (const candidate of candidates) {
    let minDistSq = Infinity;
    for (const point of existingApexes) {
      const px = candidate.x - point.x;
      const py = candidate.y - point.y;
      const distSq = px * px + py * py;
      if (distSq < minDistSq) {
        minDistSq = distSq;
      }
    }
    if (minDistSq > bestMinDistSq) {
      bestMinDistSq = minDistSq;
      best = candidate;
    }
  }
  return best;
}

/**
 * Resolves a relaxed, casual floor pile-up position after gravity fall:
 * items drift slightly horizontally, avoid the vacuum keep-clear rectangle,
 * and stack organically based on nearby density without forced rows.
 */
function pickCasualPileLanding(
  apex: { x: number; y: number },
  canvas: { w: number; h: number },
  keepClear: KeepClearRect,
  existingPilePoints: readonly { x: number; y: number }[],
  isMobile: boolean,
): { x: number; y: number } {
  const minX = isMobile ? 28 : 34;
  const maxX = Math.max(minX + 10, canvas.w - minX);
  const floorBottom = Math.max(
    CANVAS_LAND_PAD + 40,
    canvas.h - (isMobile ? 22 : 24),
  );
  const maxPileHeight = isMobile ? 96 : 132;
  const topFloorLimit = Math.max(
    CANVAS_LAND_PAD + 20,
    Math.min(floorBottom - 28, Math.max(canvas.h * 0.56, floorBottom - maxPileHeight)),
  );

  let landedX = clamp(apex.x + randomRange(-36, 36), minX, maxX);

  // If the falling path sits over the bottom-right vacuum keep-clear zone,
  // distribute casually across the open floor area to the left of the vacuum.
  const keepLeftEdge = keepClear.width > 0 ? keepClear.x - KEEP_CLEAR_PAD : maxX;
  if (
    keepClear.width > 0 &&
    landedX >= keepLeftEdge &&
    landedX <= keepClear.x + keepClear.width + KEEP_CLEAR_PAD
  ) {
    const safeLeftSpanMax = Math.max(minX + 12, keepLeftEdge - 14);
    const ratio = clamp((landedX - keepLeftEdge) / Math.max(1, keepClear.width), 0, 1);
    const organicTarget =
      safeLeftSpanMax - ratio * Math.min(180, (safeLeftSpanMax - minX) * 0.65);
    landedX = clamp(organicTarget + randomRange(-48, 24), minX, safeLeftSpanMax);
  }

  // Count how many existing items already rest near landedX to give natural mound height.
  const neighborhoodRadius = isMobile ? 54 : 74;
  let nearbyCount = 0;
  for (const pt of existingPilePoints) {
    if (Math.abs(pt.x - landedX) <= neighborhoodRadius) {
      nearbyCount += 1;
    }
  }

  const stackLift = Math.min(
    maxPileHeight - 18,
    nearbyCount * (isMobile ? 3.2 : 3.8) + randomRange(0, 18),
  );
  const casualBiasBottom = Math.pow(Math.random(), 0.72) * 34;
  let landedY = clamp(
    floorBottom - stackLift * 0.72 - casualBiasBottom + randomRange(-8, 12),
    topFloorLimit,
    floorBottom,
  );

  // Final safety check against keepClear rectangle.
  if (isInsideKeepClear(landedX, landedY, keepClear)) {
    const fallbackX = clamp(
      Math.max(minX, keepClear.x - KEEP_CLEAR_PAD - randomRange(16, 48)),
      minX,
      maxX,
    );
    landedX = fallbackX;
    if (isInsideKeepClear(landedX, landedY, keepClear)) {
      landedY = clamp(
        keepClear.y - KEEP_CLEAR_PAD - randomRange(12, 30),
        CANVAS_LAND_PAD,
        floorBottom,
      );
    }
  }

  return { x: landedX, y: landedY };
}

function buildRestingTransform(x: number, y: number, rotation: number): string {
  return `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${rotation}deg)`;
}

/**
 * Scatter Burst v2 engine: 360-degree ray-cast placement with best-candidate spacing,
 * Web Animations API flight + damped landing wobble, and FIFO cap fade-out.
 */
export function useMess({
  maxTags,
  reducedMotion = false,
}: UseMessOptions = {}): UseMessReturn {
  const [items, setItems] = useState<BurstItem[]>([]);
  const [rings, setRings] = useState<BurstRing[]>([]);

  const itemsRef = useRef<BurstItem[]>([]);
  const itemsByIdRef = useRef<Map<string, BurstItem>>(new Map());
  const elementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const playedFlightIdsRef = useRef<Set<string>>(new Set());
  const exitingIdsRef = useRef<Set<string>>(new Set());
  const activeAnimationsRef = useRef<Map<string, Animation>>(new Map());
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const idCounterRef = useRef(0);
  const lastPillTextRef = useRef<string | null>(null);
  const reducedMotionRef = useRef<boolean>(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
  }, []);

  useEffect(() => {
    const animations = activeAnimationsRef.current;
    return () => {
      clearTimers();
      animations.forEach((anim) => anim.cancel());
      animations.clear();
    };
  }, [clearTimers]);

  const registerItemElement = useCallback(
    (id: string, el: HTMLElement | null) => {
      if (!el) {
        elementsRef.current.delete(id);
        return;
      }

      elementsRef.current.set(id, el);

      if (
        reducedMotionRef.current ||
        playedFlightIdsRef.current.has(id) ||
        exitingIdsRef.current.has(id)
      ) {
        return;
      }

      const item = itemsByIdRef.current.get(id);
      if (!item || item.exiting) {
        return;
      }

      playedFlightIdsRef.current.add(id);

      if (typeof el.animate !== "function") {
        return;
      }

      const apexX = item.flightX ?? (item.originX + (item.x - item.originX) * 0.45);
      const apexY =
        item.flightY ?? Math.min(item.originY, item.y) - 90;
      const spinStart = Number((item.rotation - item.spinDeg).toFixed(1));
      const apexRot = Number(
        (spinStart + (item.rotation - spinStart) * 0.65).toFixed(1),
      );

      // Gravity fall interpolation steps from radial burst apex down to floor pile
      const g1Frac = 0.35;
      const g2Frac = 0.72;
      const g1X = Number((apexX + (item.x - apexX) * g1Frac).toFixed(1));
      const g1Y = Number((apexY + (item.y - apexY) * (g1Frac * g1Frac)).toFixed(1));
      const g1Rot = Number(
        (apexRot + (item.rotation - apexRot) * 0.45).toFixed(1),
      );

      const g2X = Number((apexX + (item.x - apexX) * g2Frac).toFixed(1));
      const g2Y = Number((apexY + (item.y - apexY) * (g2Frac * g2Frac)).toFixed(1));
      const g2Rot = Number(
        (apexRot + (item.rotation - apexRot) * 0.85).toFixed(1),
      );

      const wobbleSign = item.spinDeg >= 0 ? 1 : -1;
      const bouncePx = 6 + (Math.abs(item.spinDeg) % 9);

      const flight = el.animate(
        [
          {
            offset: 0,
            transform: `translate3d(${item.originX}px, ${item.originY}px, 0) translate(-50%, -50%) rotate(${spinStart}deg) scale(0.32)`,
            opacity: 0,
          },
          {
            offset: 0.1,
            opacity: 1,
          },
          {
            offset: 0.36,
            transform: `translate3d(${apexX}px, ${apexY}px, 0) translate(-50%, -50%) rotate(${apexRot}deg) scale(1.14)`,
            opacity: 1,
          },
          {
            offset: 0.54,
            transform: `translate3d(${g1X}px, ${g1Y}px, 0) translate(-50%, -50%) rotate(${g1Rot}deg) scale(1.04)`,
            opacity: 1,
          },
          {
            offset: 0.71,
            transform: `translate3d(${g2X}px, ${g2Y}px, 0) translate(-50%, -50%) rotate(${g2Rot}deg) scale(1.01)`,
            opacity: 1,
          },
          {
            offset: 0.85,
            transform: `${buildRestingTransform(item.x, item.y, item.rotation - wobbleSign * 4)} scale(1)`,
            opacity: 1,
          },
          {
            offset: 0.93,
            transform: `${buildRestingTransform(item.x, item.y - bouncePx, item.rotation + wobbleSign * 3)} scale(1.03)`,
            opacity: 1,
          },
          {
            offset: 1,
            transform: `${buildRestingTransform(item.x, item.y, item.rotation)} scale(1)`,
            opacity: 1,
          },
        ],
        {
          duration: item.durationMs,
          delay: item.delayMs,
          easing: "linear",
          fill: "backwards",
        },
      );

      activeAnimationsRef.current.set(id, flight);

      flight.finished
        .then(() => {
          if (activeAnimationsRef.current.get(id) === flight) {
            activeAnimationsRef.current.delete(id);
          }
        })
        .catch(() => {
          if (activeAnimationsRef.current.get(id) === flight) {
            activeAnimationsRef.current.delete(id);
          }
        });
    },
    [],
  );

  const spawn = useCallback(
    (origin: Point2D, opts: SpawnBurstOptions) => {
      playLogoBurstSound();
      if (reducedMotion) return;

      const { id, pack, tones, canvas, keepClear, isMobile, appName } = opts;
      const now = Date.now();

      idCounterRef.current += 1;
      const burstId = `burst-${now}-${idCounterRef.current}`;

      const counts = isMobile ? MOBILE_COUNTS : DESKTOP_COUNTS;
      const totalCount = counts.pill + counts.glyph + counts.logo;
      const defaultCap = isMobile ? MOBILE_DEFAULT_CAP : DESKTOP_DEFAULT_CAP;
      const resolvedCap = Math.max(0, maxTags ?? defaultCap);

      const kindOrder = buildInterleavedKinds(
        counts.pill,
        counts.glyph,
        counts.logo,
      );

      const pillWords = buildPillWords(
        counts.pill,
        pack.pills,
        appName ?? id,
        lastPillTextRef.current,
      );
      const pillStyles = buildPillStyles(counts.pill);

      const arrowFlags = new Array<boolean>(counts.pill).fill(false);
      if (pack.arrowShare && pack.arrowShare > 0) {
        const arrowCount = Math.min(
          counts.pill,
          Math.max(1, Math.round(counts.pill * pack.arrowShare)),
        );
        const pillIndices = shuffleArray(
          Array.from({ length: counts.pill }, (_, idx) => idx),
        );
        for (let k = 0; k < arrowCount; k += 1) {
          arrowFlags[pillIndices[k]] = true;
        }
      }

      const pickSolidSwatch = createSwatchPicker(tones.solidSwatches, tones.base);
      const pickGlyphName = createGlyphPicker(pack.glyphs);
      const resolvedLogo = resolveSkillLogo(id);

      // Compute excess FIFO items first so best-candidate spacing ignores items being retired.
      const prevItems = itemsRef.current;
      const activePrev = prevItems.filter((item) => !item.exiting);
      const incomingCount = Math.min(totalCount, resolvedCap);
      const excessCount = Math.max(
        0,
        activePrev.length + incomingCount - resolvedCap,
      );

      const newlyExitingIds = new Set<string>();
      if (excessCount > 0) {
        for (const oldItem of activePrev.slice(0, excessCount)) {
          newlyExitingIds.add(oldItem.id);
          exitingIdsRef.current.add(oldItem.id);
        }
      }

      const restingPoints: Array<{ x: number; y: number }> = [];
      for (const existing of activePrev) {
        if (!newlyExitingIds.has(existing.id)) {
          restingPoints.push({ x: existing.x, y: existing.y });
        }
      }

      const baseOffset = randomRange(0, Math.PI * 2);
      const apexPoints: Array<{ x: number; y: number }> = [];
      const newItems: BurstItem[] = [];
      let pillCursor = 0;

      for (let i = 0; i < kindOrder.length; i += 1) {
        const kind = kindOrder[i];
        const angle =
          baseOffset +
          (i / totalCount) * Math.PI * 2 +
          randomRange(-0.2, 0.2);

        const apex = pickRadialBurstApex(
          origin,
          angle,
          canvas,
          apexPoints,
        );
        const flightX = Number(apex.x.toFixed(1));
        const flightY = Number(apex.y.toFixed(1));
        apexPoints.push({ x: flightX, y: flightY });

        const landing = pickCasualPileLanding(
          apex,
          canvas,
          keepClear,
          restingPoints,
          isMobile,
        );
        const landedX = Number(landing.x.toFixed(1));
        const landedY = Number(landing.y.toFixed(1));
        restingPoints.push({ x: landedX, y: landedY });

        idCounterRef.current += 1;
        const itemId = `burst-item-${now}-${idCounterRef.current}`;
        const rotation = Number(randomRange(-32, 32).toFixed(1));
        const spinSign = Math.random() < 0.5 ? -1 : 1;
        const spinDeg = Number((spinSign * randomRange(180, 540)).toFixed(1));
        const delayMs = Math.round(randomRange(0, 75));
        const durationMs = Math.round(randomRange(920, 1240));

        const baseItem: BurstItem = {
          id: itemId,
          burstId,
          kind,
          originX: Number(origin.x.toFixed(1)),
          originY: Number(origin.y.toFixed(1)),
          flightX,
          flightY,
          x: landedX,
          y: landedY,
          rotation,
          spinDeg,
          delayMs,
          durationMs,
          createdAt: now,
        };

        if (kind === "pill") {
          const text = pillWords[pillCursor];
          const pillStyle = pillStyles[pillCursor];
          const arrow = arrowFlags[pillCursor];
          pillCursor += 1;
          lastPillTextRef.current = text;

          if (pillStyle === "ink") {
            baseItem.tone = tones.ink;
            baseItem.textColor = tones.inkTextColor;
          } else if (pillStyle === "outline") {
            const swatch = pickSolidSwatch();
            baseItem.tone = swatch.tone;
            baseItem.textColor = outlineTextColor(swatch.tone);
          } else {
            const swatch = pickSolidSwatch();
            baseItem.tone = swatch.tone;
            baseItem.textColor = swatch.textColor;
          }

          baseItem.text = text;
          baseItem.pillStyle = pillStyle;
          baseItem.arrow = arrow;
        } else if (kind === "glyph") {
          const glyphRoll = Math.random();
          if (glyphRoll < 0.7) {
            const swatch = pickSolidSwatch();
            baseItem.glyphColor = swatch.tone;
            baseItem.glyphOutline = false;
          } else if (glyphRoll < 0.9) {
            baseItem.glyphColor = INK_HEX;
            baseItem.glyphOutline = false;
          } else {
            baseItem.glyphColor = CREAM_HEX;
            baseItem.glyphOutline = true;
          }

          baseItem.glyphName = pickGlyphName();
          baseItem.glyphSize = randomInt(isMobile ? 20 : 18, isMobile ? 30 : 34);
        } else {
          baseItem.logoSrc = resolvedLogo.src ?? undefined;
          baseItem.logoFallback = appName ?? id;
          baseItem.logoSize = isMobile ? 26 : 28;
        }

        newItems.push(baseItem);
      }

      const clampedNew =
        resolvedCap === 0 ? [] : newItems.slice(-resolvedCap);

      const updatedPrev = prevItems.map((item) => {
        if (!newlyExitingIds.has(item.id)) return item;
        const exitingItem: BurstItem = { ...item, exiting: true };

        const el = elementsRef.current.get(item.id);
        const activeAnim = activeAnimationsRef.current.get(item.id);
        if (activeAnim) {
          activeAnim.cancel();
          activeAnimationsRef.current.delete(item.id);
        }
        if (el && typeof el.animate === "function") {
          el.dataset.exiting = "true";
          const restTransform = buildRestingTransform(
            item.x,
            item.y,
            item.rotation,
          );
          const exitAnim = el.animate(
            [
              { opacity: 1, transform: `${restTransform} scale(1)` },
              { opacity: 0, transform: `${restTransform} scale(0.7)` },
            ],
            {
              duration: EXIT_FADE_MS,
              easing: "ease-out",
              fill: "forwards",
            },
          );
          activeAnimationsRef.current.set(item.id, exitAnim);
          exitAnim.finished
            .then(() => {
              if (activeAnimationsRef.current.get(item.id) === exitAnim) {
                activeAnimationsRef.current.delete(item.id);
              }
            })
            .catch(() => {});
        }

        return exitingItem;
      });

      const nextItems = [...updatedPrev, ...clampedNew];
      itemsRef.current = nextItems;
      const nextMap = new Map<string, BurstItem>();
      for (const item of nextItems) {
        nextMap.set(item.id, item);
      }
      itemsByIdRef.current = nextMap;
      setItems(nextItems);

      if (newlyExitingIds.size > 0) {
        const exitTimer = setTimeout(() => {
          timersRef.current.delete(exitTimer);
          const remaining = itemsRef.current.filter(
            (item) => !newlyExitingIds.has(item.id),
          );
          itemsRef.current = remaining;
          const remainingMap = new Map<string, BurstItem>();
          for (const item of remaining) {
            remainingMap.set(item.id, item);
          }
          itemsByIdRef.current = remainingMap;

          newlyExitingIds.forEach((exitedId) => {
            playedFlightIdsRef.current.delete(exitedId);
            exitingIdsRef.current.delete(exitedId);
            elementsRef.current.delete(exitedId);
            const anim = activeAnimationsRef.current.get(exitedId);
            if (anim) {
              anim.cancel();
              activeAnimationsRef.current.delete(exitedId);
            }
          });

          setItems(remaining);
        }, EXIT_FADE_MS);
        timersRef.current.add(exitTimer);
      }

      idCounterRef.current += 1;
      const ringId = `ring-${now}-${idCounterRef.current}`;
      const ring: BurstRing = {
        id: ringId,
        x: origin.x,
        y: origin.y,
        color: tones.base,
        createdAt: now,
      };
      setRings((prev) => [...prev, ring]);

      const ringTimer = setTimeout(() => {
        timersRef.current.delete(ringTimer);
        setRings((prev) => prev.filter((r) => r.id !== ringId));
      }, RING_TTL_MS);
      timersRef.current.add(ringTimer);
    },
    [maxTags, reducedMotion],
  );

  const removeItems = useCallback((ids: ReadonlySet<string>) => {
    if (ids.size === 0) return;

    const remaining = itemsRef.current.filter((item) => !ids.has(item.id));
    itemsRef.current = remaining;
    const remainingMap = new Map<string, BurstItem>();
    for (const item of remaining) {
      remainingMap.set(item.id, item);
    }
    itemsByIdRef.current = remainingMap;

    ids.forEach((removedId) => {
      playedFlightIdsRef.current.delete(removedId);
      exitingIdsRef.current.delete(removedId);
      elementsRef.current.delete(removedId);
      const anim = activeAnimationsRef.current.get(removedId);
      if (anim) {
        anim.cancel();
        activeAnimationsRef.current.delete(removedId);
      }
    });

    setItems(remaining);
  }, []);

  const clear = useCallback(() => {
    clearTimers();
    activeAnimationsRef.current.forEach((anim) => anim.cancel());
    activeAnimationsRef.current.clear();
    itemsRef.current = [];
    itemsByIdRef.current.clear();
    playedFlightIdsRef.current.clear();
    exitingIdsRef.current.clear();
    elementsRef.current.clear();
    setItems([]);
    setRings([]);
  }, [clearTimers]);

  return {
    items,
    rings,
    spawn,
    removeItems,
    clear,
    registerItemElement,
  };
}

export default useMess;
