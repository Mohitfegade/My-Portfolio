"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { stepFloat, stepLayout, type Body, type Bounds } from "@/lib/physics";

export interface ZeroGravityTileInput {
  id: string;
  slot: { x: number; y: number };
}

export interface UseZeroGravityOptions {
  containerRef: RefObject<HTMLElement | null>;
  tiles: ZeroGravityTileInput[];
  mode: "float" | "layout";
  bounds: Bounds;
  enabled: boolean;
  tileSize?: number;
  tileRadius?: number;
  inView?: boolean;
}

export interface TileBinding {
  ref: (el: HTMLElement | null) => void;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
}

export interface UseZeroGravityReturn {
  bind: (id: string) => TileBinding;
  getCenter: (id: string) => { x: number; y: number };
  setHovered: (id: string | null) => void;
  snapToLayout: () => void;
}

const DEFAULT_TILE_SIZE = 64;
const INITIAL_DRIFT_MIN = 10;
const INITIAL_DRIFT_MAX = 22;
const FLOAT_IMPULSE_MIN = 25;
const FLOAT_IMPULSE_MAX = 45;
const SCALE_IN_STAGGER_MS = 60;
const SCALE_IN_DURATION_MS = 320;
const LAYOUT_STAGGER_MS = 25;
const TOUCH_HOLD_MS = 200;
const TOUCH_MOVE_CANCEL_PX = 8;
const TAP_MAX_DIST_PX = 6;
const TAP_MAX_TIME_MS = 250;
const FLING_WINDOW_MS = 80;
const FLING_MAX_SPEED = 420;
const HOVER_EASE_MS = 200;
const HOVER_POST_LEAVE_MS = 400;
const MAX_DT_SEC = 0.05;
const REJECTION_ATTEMPTS = 80;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface VelocitySample {
  x: number;
  y: number;
  t: number;
}

interface HoverState {
  phase: "slowing" | "pinned" | "releasing";
  startTime: number;
  leaveTime: number;
  savedVx: number;
  savedVy: number;
  savedAv: number;
}

interface CachedDomStyle {
  transform: string;
  angle: string;
  opacity: string;
}

interface ActivePointerSession {
  id: string;
  el: HTMLElement;
  pointerId: number;
  pointerType: string;
  startClientX: number;
  startClientY: number;
  startTime: number;
  bodyStartX: number;
  bodyStartY: number;
  savedVx: number;
  savedVy: number;
  savedAv: number;
  dragEngaged: boolean;
  movedBeyondTap: boolean;
  maxDist: number;
  holdTimer: number | null;
  samples: VelocitySample[];
  cleanup: () => void;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getInnerBounds(bounds: Bounds, radius: number): Bounds {
  const minX = bounds.minX + radius;
  const maxX = bounds.maxX - radius;
  const minY = bounds.minY + radius;
  const maxY = bounds.maxY - radius;
  const midX = (bounds.minX + bounds.maxX) / 2;
  const midY = (bounds.minY + bounds.maxY) / 2;

  return {
    minX: minX <= maxX ? minX : midX,
    maxX: minX <= maxX ? maxX : midX,
    minY: minY <= maxY ? minY : midY,
    maxY: minY <= maxY ? maxY : midY,
  };
}

function isBoundsValid(bounds: Bounds, tileSize: number): boolean {
  return (
    Number.isFinite(bounds.minX) &&
    Number.isFinite(bounds.maxX) &&
    Number.isFinite(bounds.minY) &&
    Number.isFinite(bounds.maxY) &&
    bounds.maxX - bounds.minX >= tileSize &&
    bounds.maxY - bounds.minY >= tileSize
  );
}

function minDistanceToBodies(
  x: number,
  y: number,
  placed: readonly { x: number; y: number }[]
): number {
  let best = Infinity;
  for (let i = 0; i < placed.length; i += 1) {
    const d = Math.hypot(x - placed[i].x, y - placed[i].y);
    if (d < best) best = d;
  }
  return best;
}

function pickNonOverlappingPosition(
  rng: () => number,
  placed: readonly { x: number; y: number }[],
  inner: Bounds,
  radius: number,
  fallbackSlot: { x: number; y: number }
): { x: number; y: number } {
  const spanX = Math.max(0, inner.maxX - inner.minX);
  const spanY = Math.max(0, inner.maxY - inner.minY);

  if (spanX <= 1 && spanY <= 1) {
    return {
      x: clamp(fallbackSlot.x, inner.minX, inner.maxX),
      y: clamp(fallbackSlot.y, inner.minY, inner.maxY),
    };
  }

  const preferredMinDist = radius * 2 + 8;
  const tightMinDist = radius * 2;

  // Primary rejection sampling with breathing room
  for (let attempt = 0; attempt < REJECTION_ATTEMPTS; attempt += 1) {
    const x = inner.minX + rng() * spanX;
    const y = inner.minY + rng() * spanY;
    if (minDistanceToBodies(x, y, placed) >= preferredMinDist) {
      return { x, y };
    }
  }

  // Secondary rejection sampling with exact diameter clearance
  for (let attempt = 0; attempt < REJECTION_ATTEMPTS; attempt += 1) {
    const x = inner.minX + rng() * spanX;
    const y = inner.minY + rng() * spanY;
    if (minDistanceToBodies(x, y, placed) >= tightMinDist) {
      return { x, y };
    }
  }

  // Deterministic grid + jitter fallback maximizing separation
  let bestPos = {
    x: clamp(fallbackSlot.x, inner.minX, inner.maxX),
    y: clamp(fallbackSlot.y, inner.minY, inner.maxY),
  };
  let bestDist = minDistanceToBodies(bestPos.x, bestPos.y, placed);

  const cols = 6;
  const rows = 5;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const gx = inner.minX + ((c + 0.5) / cols) * spanX;
      const gy = inner.minY + ((r + 0.5) / rows) * spanY;
      const d = minDistanceToBodies(gx, gy, placed);
      if (d > bestDist) {
        bestDist = d;
        bestPos = { x: gx, y: gy };
      }
    }
  }

  return bestPos;
}

function easeOutBack(t: number): number {
  const clamped = clamp(t, 0, 1);
  if (clamped === 0) return 0;
  if (clamped === 1) return 1;
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
}

export function useZeroGravity({
  containerRef,
  tiles,
  mode,
  bounds,
  enabled,
  tileSize,
  tileRadius,
  inView,
}: UseZeroGravityOptions): UseZeroGravityReturn {
  const resolvedTileSize =
    tileSize ?? (tileRadius !== undefined ? tileRadius * 2 : DEFAULT_TILE_SIZE);
  const resolvedRadius = tileRadius ?? resolvedTileSize / 2;

  const modeRef = useRef(mode);
  const boundsRef = useRef(bounds);
  const enabledRef = useRef(enabled);
  const tileSizeRef = useRef(resolvedTileSize);
  const radiusRef = useRef(resolvedRadius);
  const inViewPropRef = useRef(inView);

  const bodiesRef = useRef<Map<string, Body>>(new Map());
  const orderedBodiesRef = useRef<Body[]>([]);
  const slotsMapRef = useRef<Record<string, { x: number; y: number }>>({});
  const indexMapRef = useRef<Map<string, number>>(new Map());
  const elementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const styleCacheRef = useRef<Map<string, CachedDomStyle>>(new Map());
  const bindingsCacheRef = useRef<Map<string, TileBinding>>(new Map());

  const hoverMapRef = useRef<Map<string, HoverState>>(new Map());
  const activePointerRef = useRef<ActivePointerSession | null>(null);

  const forcedLayoutRef = useRef(false);
  const prevModePropRef = useRef<"float" | "layout">(mode);
  const prevEffectiveModeRef = useRef<"float" | "layout">(mode);
  const layoutTransitionStartRef = useRef<number>(0);

  const hasPlacedValidBoundsRef = useRef(false);
  const hasEnteredViewRef = useRef(false);
  const enterStartTimeRef = useRef<number>(0);
  const ioInViewRef = useRef<boolean>(
    inView !== undefined
      ? true
      : typeof IntersectionObserver === "undefined"
  );

  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const isSettledRef = useRef(false);
  const dynamicSeedCounterRef = useRef(1);

  const getEffectiveMode = useCallback((): "float" | "layout" => {
    if (!enabledRef.current) return "layout";
    return forcedLayoutRef.current ? "layout" : modeRef.current;
  }, []);

  const isEffectiveInView = useCallback((): boolean => {
    const propAllowed = inViewPropRef.current ?? true;
    return propAllowed && ioInViewRef.current;
  }, []);

  const writeBodyToElement = useCallback(
    (id: string, body: Body, now: number) => {
      const el = elementsRef.current.get(id);
      if (!el) return;

      const halfSize = tileSizeRef.current / 2;
      const tx = body.x - halfSize;
      const ty = body.y - halfSize;

      let scale = 1;
      let opacity = 1;

      if (enabledRef.current) {
        if (!hasEnteredViewRef.current) {
          scale = 0;
          opacity = 0;
        } else {
          const idx = indexMapRef.current.get(id) ?? 0;
          const elapsed = now - (enterStartTimeRef.current + idx * SCALE_IN_STAGGER_MS);
          if (elapsed < SCALE_IN_DURATION_MS) {
            if (elapsed <= 0) {
              scale = 0;
              opacity = 0;
            } else {
              const t = elapsed / SCALE_IN_DURATION_MS;
              scale = Math.max(0, easeOutBack(t));
              opacity = Math.min(1, t * 2.5);
            }
          }
        }
      }

      const txStr = tx.toFixed(2);
      const tyStr = ty.toFixed(2);
      const transform =
        scale === 1
          ? `translate3d(${txStr}px, ${tyStr}px, 0)`
          : `translate3d(${txStr}px, ${tyStr}px, 0) scale(${scale.toFixed(3)})`;

      const angleVal = enabledRef.current ? body.angle : 0;
      const angleStr = `${angleVal.toFixed(2)}deg`;
      const opacityStr = opacity < 1 ? opacity.toFixed(3) : "";

      const cached = styleCacheRef.current.get(id);
      if (!cached || cached.transform !== transform) {
        el.style.transform = transform;
      }
      if (!cached || cached.angle !== angleStr) {
        el.style.setProperty("--tile-angle", angleStr);
      }
      if (!cached || cached.opacity !== opacityStr) {
        el.style.opacity = opacityStr;
      }

      if (cached) {
        cached.transform = transform;
        cached.angle = angleStr;
        cached.opacity = opacityStr;
      } else {
        styleCacheRef.current.set(id, {
          transform,
          angle: angleStr,
          opacity: opacityStr,
        });
      }
    },
    []
  );

  const flushAllElements = useCallback(
    (now: number) => {
      const list = orderedBodiesRef.current;
      for (let i = 0; i < list.length; i += 1) {
        const body = list[i];
        writeBodyToElement(body.id, body, now);
      }
    },
    [writeBodyToElement]
  );

  const snapBodiesToSlots = useCallback(() => {
    const list = orderedBodiesRef.current;
    const slots = slotsMapRef.current;
    for (let i = 0; i < list.length; i += 1) {
      const body = list[i];
      const slot = slots[body.id];
      if (slot) {
        body.x = slot.x;
        body.y = slot.y;
      }
      body.vx = 0;
      body.vy = 0;
      body.angle = 0;
      body.av = 0;
      body.pinned = false;
    }
  }, []);

  const applyFloatImpulse = useCallback((minSpeed: number, maxSpeed: number) => {
    const list = orderedBodiesRef.current;
    const rng = createSeededRng(
      hashString(list.map((b) => b.id).join("|")) ^
        (dynamicSeedCounterRef.current++ * 0x9e3779b9)
    );
    const draggingId = activePointerRef.current?.id ?? null;

    for (let i = 0; i < list.length; i += 1) {
      const body = list[i];
      if (body.id === draggingId) continue;
      if (hoverMapRef.current.has(body.id)) continue;

      const theta = rng() * Math.PI * 2;
      const speed = minSpeed + rng() * (maxSpeed - minSpeed);
      body.vx = Math.cos(theta) * speed;
      body.vy = Math.sin(theta) * speed;
      body.av = (rng() - 0.5) * 24;
      body.pinned = false;
    }
  }, []);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    lastFrameTimeRef.current = null;
  }, []);

  const canRunLoop = useCallback((): boolean => {
    if (!enabledRef.current) return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    if (!isEffectiveInView()) return false;
    if (orderedBodiesRef.current.length === 0) return false;
    return true;
  }, [isEffectiveInView]);

  const tickRef = useRef<(now: number) => void>(() => {});

  const startLoopIfNeeded = useCallback(() => {
    if (rafIdRef.current !== null) return;
    if (!canRunLoop()) return;
    lastFrameTimeRef.current = null;
    rafIdRef.current = requestAnimationFrame((ts) => tickRef.current(ts));
  }, [canRunLoop]);

  const wakeLoop = useCallback(() => {
    isSettledRef.current = false;
    startLoopIfNeeded();
  }, [startLoopIfNeeded]);

  const tick = useCallback((now: number) => {
    rafIdRef.current = null;

    if (!canRunLoop()) {
      lastFrameTimeRef.current = null;
      return;
    }

    if (!hasEnteredViewRef.current) {
      hasEnteredViewRef.current = true;
      enterStartTimeRef.current = now;
    }

    const prevTime = lastFrameTimeRef.current;
    lastFrameTimeRef.current = now;
    const rawDt = prevTime === null ? 1 / 60 : (now - prevTime) / 1000;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DT_SEC);

    const list = orderedBodiesRef.current;
    const slots = slotsMapRef.current;
    const currentBounds = boundsRef.current;
    const radius = radiusRef.current;
    const inner = getInnerBounds(currentBounds, radius);
    const effectiveMode = getEffectiveMode();
    const draggingId = activePointerRef.current?.dragEngaged
      ? activePointerRef.current.id
      : activePointerRef.current?.id ?? null;

    // Update hover slow/pin/release states
    if (hoverMapRef.current.size > 0) {
      const toDelete: string[] = [];
      hoverMapRef.current.forEach((hover, id) => {
        const body = bodiesRef.current.get(id);
        if (!body || id === draggingId) {
          toDelete.push(id);
          return;
        }

        if (hover.phase === "slowing") {
          const elapsed = now - hover.startTime;
          if (elapsed >= HOVER_EASE_MS) {
            body.vx = 0;
            body.vy = 0;
            body.av = 0;
            body.pinned = true;
            hover.phase = "pinned";
          } else {
            const factor = 1 - elapsed / HOVER_EASE_MS;
            body.vx = hover.savedVx * factor;
            body.vy = hover.savedVy * factor;
            body.av = hover.savedAv * factor;
            body.pinned = true;
            if (effectiveMode === "float") {
              body.x = clamp(body.x + body.vx * dt, inner.minX, inner.maxX);
              body.y = clamp(body.y + body.vy * dt, inner.minY, inner.maxY);
              body.angle += body.av * dt;
            }
          }
        } else if (hover.phase === "pinned") {
          body.vx = 0;
          body.vy = 0;
          body.av = 0;
          body.pinned = true;
        } else if (hover.phase === "releasing") {
          if (now - hover.leaveTime >= HOVER_POST_LEAVE_MS) {
            body.vx = hover.savedVx;
            body.vy = hover.savedVy;
            body.av = hover.savedAv;
            body.pinned = false;
            toDelete.push(id);
          } else {
            body.vx = 0;
            body.vy = 0;
            body.av = 0;
            body.pinned = true;
          }
        }
      });

      for (let i = 0; i < toDelete.length; i += 1) {
        hoverMapRef.current.delete(toDelete[i]);
      }
    }

    let layoutFullySettled = false;

    if (effectiveMode === "float") {
      isSettledRef.current = false;
      stepFloat(list, dt, currentBounds, {
        restitution: 0.9,
        minSpeed: INITIAL_DRIFT_MIN,
        maxSpeed: FLING_MAX_SPEED,
      });
    } else {
      const readyBodies: Body[] = [];
      let allStaggersStarted = true;
      for (let i = 0; i < list.length; i += 1) {
        const body = list[i];
        const delay = i * LAYOUT_STAGGER_MS;
        if (now - layoutTransitionStartRef.current >= delay) {
          readyBodies.push(body);
        } else {
          allStaggersStarted = false;
        }
      }

      if (readyBodies.length > 0) {
        const { settled } = stepLayout(readyBodies, slots, dt);
        if (
          settled &&
          allStaggersStarted &&
          activePointerRef.current === null &&
          hoverMapRef.current.size === 0
        ) {
          layoutFullySettled = true;
          for (let i = 0; i < list.length; i += 1) {
            const b = list[i];
            const slot = slots[b.id];
            if (slot) {
              b.x = slot.x;
              b.y = slot.y;
            }
            b.vx = 0;
            b.vy = 0;
            b.angle = 0;
            b.av = 0;
          }
        }
      }
    }

    flushAllElements(now);

    const lastTileScaleEnd =
      enterStartTimeRef.current +
      Math.max(0, list.length - 1) * SCALE_IN_STAGGER_MS +
      SCALE_IN_DURATION_MS;
    const scaleInActive = hasEnteredViewRef.current && now < lastTileScaleEnd;

    if (layoutFullySettled && !scaleInActive) {
      isSettledRef.current = true;
      lastFrameTimeRef.current = null;
      return;
    }

    rafIdRef.current = requestAnimationFrame((ts) => tickRef.current(ts));
  }, [canRunLoop, flushAllElements, getEffectiveMode]);

  // Reconcile tiles, bounds, mode, and enabled state without jumps
  useIsomorphicLayoutEffect(() => {
    modeRef.current = mode;
    boundsRef.current = bounds;
    enabledRef.current = enabled;
    tileSizeRef.current = resolvedTileSize;
    radiusRef.current = resolvedRadius;
    inViewPropRef.current = inView;
    tickRef.current = tick;
    const nextSlots: Record<string, { x: number; y: number }> = {};
    const nextIndexMap = new Map<string, number>();
    const nextBodiesMap = new Map<string, Body>();
    const nextOrdered: Body[] = [];

    const existingMap = bodiesRef.current;
    const currentValid = isBoundsValid(bounds, resolvedTileSize);
    const inner = getInnerBounds(bounds, resolvedRadius);
    const seed = hashString(tiles.map((t) => t.id).join("|") || "empty");
    const rng = createSeededRng(seed);

    const activeIds = new Set<string>();
    for (let i = 0; i < tiles.length; i += 1) {
      activeIds.add(tiles[i].id);
    }

    // Clean up removed IDs from auxiliary maps
    elementsRef.current.forEach((_el, id) => {
      if (!activeIds.has(id)) {
        elementsRef.current.delete(id);
        styleCacheRef.current.delete(id);
        hoverMapRef.current.delete(id);
      }
    });

    if (activePointerRef.current && !activeIds.has(activePointerRef.current.id)) {
      activePointerRef.current.cleanup();
      activePointerRef.current = null;
    }

    // Detect mode prop changes
    if (prevModePropRef.current !== mode) {
      prevModePropRef.current = mode;
      forcedLayoutRef.current = false;
    }

    const effectiveMode = enabled
      ? forcedLayoutRef.current
        ? "layout"
        : mode
      : "layout";
    const prevEffectiveMode = prevEffectiveModeRef.current;
    const modeChanged = prevEffectiveMode !== effectiveMode;
    prevEffectiveModeRef.current = effectiveMode;

    const placedSoFar: Body[] = [];

    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      nextSlots[tile.id] = { x: tile.slot.x, y: tile.slot.y };
      nextIndexMap.set(tile.id, i);

      const prevBody = existingMap.get(tile.id);
      if (prevBody) {
        prevBody.r = resolvedRadius;
        if (!enabled) {
          prevBody.x = tile.slot.x;
          prevBody.y = tile.slot.y;
          prevBody.vx = 0;
          prevBody.vy = 0;
          prevBody.angle = 0;
          prevBody.av = 0;
          prevBody.pinned = false;
        } else if (
          !hasPlacedValidBoundsRef.current &&
          currentValid &&
          effectiveMode === "float"
        ) {
          const pos = pickNonOverlappingPosition(
            rng,
            placedSoFar,
            inner,
            resolvedRadius,
            tile.slot
          );
          const theta = rng() * Math.PI * 2;
          const speed =
            INITIAL_DRIFT_MIN + rng() * (INITIAL_DRIFT_MAX - INITIAL_DRIFT_MIN);
          prevBody.x = pos.x;
          prevBody.y = pos.y;
          prevBody.vx = Math.cos(theta) * speed;
          prevBody.vy = Math.sin(theta) * speed;
          prevBody.angle = (rng() - 0.5) * 14;
          prevBody.av = (rng() - 0.5) * 10;
        } else if (effectiveMode === "float" && currentValid) {
          prevBody.x = clamp(prevBody.x, inner.minX, inner.maxX);
          prevBody.y = clamp(prevBody.y, inner.minY, inner.maxY);
        }

        nextBodiesMap.set(tile.id, prevBody);
        nextOrdered.push(prevBody);
        placedSoFar.push(prevBody);
      } else {
        let x = tile.slot.x;
        let y = tile.slot.y;
        let vx = 0;
        let vy = 0;
        let angle = 0;
        let av = 0;

        if (enabled && effectiveMode === "float" && currentValid) {
          const pos = pickNonOverlappingPosition(
            rng,
            placedSoFar,
            inner,
            resolvedRadius,
            tile.slot
          );
          const theta = rng() * Math.PI * 2;
          const speed =
            INITIAL_DRIFT_MIN + rng() * (INITIAL_DRIFT_MAX - INITIAL_DRIFT_MIN);
          x = pos.x;
          y = pos.y;
          vx = Math.cos(theta) * speed;
          vy = Math.sin(theta) * speed;
          angle = (rng() - 0.5) * 14;
          av = (rng() - 0.5) * 10;
        }

        const newBody: Body = {
          id: tile.id,
          x,
          y,
          vx,
          vy,
          r: resolvedRadius,
          angle,
          av,
          pinned: false,
        };
        nextBodiesMap.set(tile.id, newBody);
        nextOrdered.push(newBody);
        placedSoFar.push(newBody);
      }
    }

    if (currentValid) {
      hasPlacedValidBoundsRef.current = true;
    }

    bodiesRef.current = nextBodiesMap;
    orderedBodiesRef.current = nextOrdered;
    slotsMapRef.current = nextSlots;
    indexMapRef.current = nextIndexMap;

    if (!enabled) {
      if (activePointerRef.current) {
        activePointerRef.current.cleanup();
        activePointerRef.current = null;
      }
      hoverMapRef.current.clear();
      stopLoop();
      snapBodiesToSlots();
      flushAllElements(performance.now());
      return;
    }

    if (modeChanged) {
      if (effectiveMode === "layout") {
        layoutTransitionStartRef.current = performance.now();
      } else {
        applyFloatImpulse(FLOAT_IMPULSE_MIN, FLOAT_IMPULSE_MAX);
      }
    } else if (prevEffectiveMode === "layout" && effectiveMode === "layout") {
      // On resize / slot updates while already in layout mode, glide immediately without re-staggering
      for (let i = 0; i < nextOrdered.length; i += 1) {
        const b = nextOrdered[i];
        if (b.vx === 0 && b.vy === 0 && Math.hypot(b.x - nextSlots[b.id].x, b.y - nextSlots[b.id].y) > 0.5) {
          layoutTransitionStartRef.current =
            performance.now() - nextOrdered.length * LAYOUT_STAGGER_MS;
          break;
        }
      }
    }

    if (effectiveMode === "float") {
      // Ensure bodies have drift if enabled was toggled on from false
      const rngRestore = createSeededRng(seed ^ 0x517cc1b7);
      for (let i = 0; i < nextOrdered.length; i += 1) {
        const b = nextOrdered[i];
        if (
          !b.pinned &&
          !hoverMapRef.current.has(b.id) &&
          Math.hypot(b.vx, b.vy) < 0.01
        ) {
          const theta = rngRestore() * Math.PI * 2;
          const speed =
            INITIAL_DRIFT_MIN +
            rngRestore() * (INITIAL_DRIFT_MAX - INITIAL_DRIFT_MIN);
          b.vx = Math.cos(theta) * speed;
          b.vy = Math.sin(theta) * speed;
          b.av = (rngRestore() - 0.5) * 10;
        }
      }
    }

    if (nextOrdered.length > 0 && isEffectiveInView() && !hasEnteredViewRef.current) {
      hasEnteredViewRef.current = true;
      enterStartTimeRef.current = performance.now();
    }

    flushAllElements(performance.now());
    if (!isEffectiveInView() || (typeof document !== "undefined" && document.hidden)) {
      stopLoop();
    } else {
      wakeLoop();
    }
  }, [
    applyFloatImpulse,
    bounds,
    enabled,
    flushAllElements,
    inView,
    isEffectiveInView,
    mode,
    resolvedRadius,
    resolvedTileSize,
    snapBodiesToSlots,
    stopLoop,
    tiles,
    wakeLoop,
  ]);

  // IntersectionObserver, ResizeObserver, and document visibility listeners
  useEffect(() => {
    const container = containerRef.current;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        if (isEffectiveInView() && enabledRef.current && !hasEnteredViewRef.current) {
          hasEnteredViewRef.current = true;
          enterStartTimeRef.current = performance.now();
        }
        wakeLoop();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    let io: IntersectionObserver | null = null;
    if (container && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          ioInViewRef.current = entry.isIntersecting;
          if (entry.isIntersecting && isEffectiveInView()) {
            if (enabledRef.current && !hasEnteredViewRef.current) {
              hasEnteredViewRef.current = true;
              enterStartTimeRef.current = performance.now();
            }
            wakeLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 }
      );
      io.observe(container);
    }

    let ro: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        if (!enabledRef.current) {
          snapBodiesToSlots();
          flushAllElements(performance.now());
          return;
        }
        const inner = getInnerBounds(boundsRef.current, radiusRef.current);
        if (
          getEffectiveMode() === "float" &&
          isBoundsValid(boundsRef.current, tileSizeRef.current)
        ) {
          const list = orderedBodiesRef.current;
          for (let i = 0; i < list.length; i += 1) {
            const b = list[i];
            b.x = clamp(b.x, inner.minX, inner.maxX);
            b.y = clamp(b.y, inner.minY, inner.maxY);
          }
          flushAllElements(performance.now());
        }
        wakeLoop();
      });
      ro.observe(container);
    }

    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      io?.disconnect();
      ro?.disconnect();
    };
  }, [
    containerRef,
    flushAllElements,
    getEffectiveMode,
    isEffectiveInView,
    snapBodiesToSlots,
    stopLoop,
    wakeLoop,
  ]);

  // Cleanup rAF & active pointer listeners on unmount
  useEffect(() => {
    return () => {
      stopLoop();
      if (activePointerRef.current) {
        activePointerRef.current.cleanup();
        activePointerRef.current = null;
      }
    };
  }, [stopLoop]);

  const startPointerSession = useCallback(
    (id: string, e: ReactPointerEvent<HTMLElement>) => {
      if (!enabledRef.current) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const body = bodiesRef.current.get(id);
      const el = elementsRef.current.get(id) ?? e.currentTarget;
      if (!body || !el) return;

      // Cancel any previous pointer session cleanly
      if (activePointerRef.current) {
        activePointerRef.current.cleanup();
        activePointerRef.current = null;
      }

      const hoverState = hoverMapRef.current.get(id);
      const savedVx = hoverState ? hoverState.savedVx : body.vx;
      const savedVy = hoverState ? hoverState.savedVy : body.vy;
      const savedAv = hoverState ? hoverState.savedAv : body.av;
      hoverMapRef.current.delete(id);

      const now = performance.now();
      const isTouch = e.pointerType === "touch";

      const session: ActivePointerSession = {
        id,
        el,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startTime: now,
        bodyStartX: body.x,
        bodyStartY: body.y,
        savedVx,
        savedVy,
        savedAv,
        dragEngaged: false,
        movedBeyondTap: false,
        maxDist: 0,
        holdTimer: null,
        samples: [],
        cleanup: () => {},
      };

      const engageDrag = (engageNow: number) => {
        if (session.dragEngaged) return;
        session.dragEngaged = true;
        body.pinned = true;
        body.vx = 0;
        body.vy = 0;
        body.av = 0;
        el.style.touchAction = "none";
        try {
          el.setPointerCapture(session.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable (e.g. synthetic events)
        }
        session.samples = [{ x: body.x, y: body.y, t: engageNow }];
        wakeLoop();
      };

      // For mouse/pen, capture immediately and pin against drift during click/drag,
      // while deferring position updates until tap threshold is exceeded.
      if (!isTouch) {
        body.pinned = true;
        body.vx = 0;
        body.vy = 0;
        body.av = 0;
        try {
          el.setPointerCapture(session.pointerId);
        } catch {
          // Ignore synthetic pointer errors
        }
      } else {
        session.holdTimer = window.setTimeout(() => {
          session.holdTimer = null;
          if (activePointerRef.current !== session) return;
          engageDrag(performance.now());
        }, TOUCH_HOLD_MS);
      }

      const onWindowPointerMove = (moveEvent: globalThis.PointerEvent) => {
        if (moveEvent.pointerId !== session.pointerId) return;
        const moveNow = performance.now();
        const dx = moveEvent.clientX - session.startClientX;
        const dy = moveEvent.clientY - session.startClientY;
        const dist = Math.hypot(dx, dy);
        if (dist > session.maxDist) {
          session.maxDist = dist;
        }

        if (isTouch && !session.dragEngaged) {
          if (dist > TOUCH_MOVE_CANCEL_PX) {
            // User is scrolling vertically; abort touch-hold and let pan-y work
            session.cleanup();
            if (activePointerRef.current === session) {
              activePointerRef.current = null;
            }
          }
          return;
        }

        if (!session.dragEngaged) {
          if (
            dist >= TAP_MAX_DIST_PX ||
            moveNow - session.startTime >= TAP_MAX_TIME_MS
          ) {
            engageDrag(moveNow);
          } else {
            return;
          }
        }

        if (dist >= TAP_MAX_DIST_PX) {
          session.movedBeyondTap = true;
        }

        if (!session.movedBeyondTap && moveNow - session.startTime < TAP_MAX_TIME_MS) {
          return;
        }

        const inner = getInnerBounds(boundsRef.current, radiusRef.current);
        body.x = clamp(session.bodyStartX + dx, inner.minX, inner.maxX);
        body.y = clamp(session.bodyStartY + dy, inner.minY, inner.maxY);
        body.vx = 0;
        body.vy = 0;

        session.samples.push({ x: body.x, y: body.y, t: moveNow });
        const cutoff = moveNow - FLING_WINDOW_MS * 1.5;
        while (session.samples.length > 2 && session.samples[0].t < cutoff) {
          session.samples.shift();
        }

        writeBodyToElement(id, body, moveNow);
      };

      const onWindowTouchMove = (touchEvent: TouchEvent) => {
        if (isTouch && session.dragEngaged && touchEvent.cancelable) {
          touchEvent.preventDefault();
        }
      };

      const finishPointer = (endEvent: globalThis.PointerEvent, cancelled: boolean) => {
        if (endEvent.pointerId !== session.pointerId) return;
        const endNow = performance.now();
        const elapsed = endNow - session.startTime;
        const wasEngaged = session.dragEngaged;

        session.cleanup();
        if (activePointerRef.current === session) {
          activePointerRef.current = null;
        }

        const isTap =
          !cancelled &&
          session.maxDist < TAP_MAX_DIST_PX &&
          elapsed < TAP_MAX_TIME_MS;

        if (isTap) {
          // Tap does not move the tile
          body.x = session.bodyStartX;
          body.y = session.bodyStartY;
          body.pinned = false;
          if (getEffectiveMode() === "float") {
            body.vx = session.savedVx;
            body.vy = session.savedVy;
            body.av = session.savedAv;
          } else {
            body.vx = 0;
            body.vy = 0;
            body.av = 0;
          }
          writeBodyToElement(id, body, endNow);
          wakeLoop();
          return;
        }

        body.pinned = false;

        if (cancelled || !wasEngaged) {
          if (getEffectiveMode() === "float") {
            body.vx = session.savedVx;
            body.vy = session.savedVy;
            body.av = session.savedAv;
          }
          wakeLoop();
          return;
        }

        if (getEffectiveMode() === "float") {
          // Compute velocity averaged over the last 80ms, capped at 420 px/s
          const windowStart = endNow - FLING_WINDOW_MS;
          const recent = session.samples.filter((s) => s.t >= windowStart);
          const newest = recent[recent.length - 1];
          const oldest = recent[0];

          if (
            recent.length >= 2 &&
            oldest &&
            newest &&
            newest.t - oldest.t >= 8 &&
            endNow - newest.t <= FLING_WINDOW_MS
          ) {
            const dtSec = (newest.t - oldest.t) / 1000;
            let vx = (newest.x - oldest.x) / dtSec;
            let vy = (newest.y - oldest.y) / dtSec;
            const speed = Math.hypot(vx, vy);
            if (speed > FLING_MAX_SPEED) {
              const scale = FLING_MAX_SPEED / speed;
              vx *= scale;
              vy *= scale;
            }
            body.vx = vx;
            body.vy = vy;
            body.av = clamp((vx - vy) * 0.08, -30, 30);
          } else {
            body.vx = session.savedVx;
            body.vy = session.savedVy;
            body.av = session.savedAv;
          }
        } else {
          // Layout mode springs back to slot via stepLayout
          body.vx = 0;
          body.vy = 0;
        }

        wakeLoop();
      };

      const onWindowPointerUp = (upEvent: globalThis.PointerEvent) =>
        finishPointer(upEvent, false);
      const onWindowPointerCancel = (cancelEvent: globalThis.PointerEvent) =>
        finishPointer(cancelEvent, true);

      session.cleanup = () => {
        if (session.holdTimer !== null) {
          window.clearTimeout(session.holdTimer);
          session.holdTimer = null;
        }
        el.style.touchAction = "pan-y";
        try {
          if (el.hasPointerCapture(session.pointerId)) {
            el.releasePointerCapture(session.pointerId);
          }
        } catch {
          // Ignore if capture was already released
        }
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerUp);
        window.removeEventListener("pointercancel", onWindowPointerCancel);
        if (isTouch) {
          window.removeEventListener("touchmove", onWindowTouchMove);
        }
      };

      activePointerRef.current = session;
      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerUp);
      window.addEventListener("pointercancel", onWindowPointerCancel);
      if (isTouch) {
        window.addEventListener("touchmove", onWindowTouchMove, {
          passive: false,
        });
      }
    },
    [getEffectiveMode, wakeLoop, writeBodyToElement]
  );

  const bind = useCallback(
    (id: string): TileBinding => {
      const existing = bindingsCacheRef.current.get(id);
      if (existing) return existing;

      const binding: TileBinding = {
        ref: (el: HTMLElement | null) => {
          if (el) {
            elementsRef.current.set(id, el);
            styleCacheRef.current.delete(id);
            el.style.touchAction = "pan-y";
            const body = bodiesRef.current.get(id);
            if (body) {
              writeBodyToElement(id, body, performance.now());
            }
          } else {
            elementsRef.current.delete(id);
            styleCacheRef.current.delete(id);
            if (activePointerRef.current?.id === id) {
              activePointerRef.current.cleanup();
              activePointerRef.current = null;
            }
          }
        },
        onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
          startPointerSession(id, e);
        },
      };

      bindingsCacheRef.current.set(id, binding);
      return binding;
    },
    [startPointerSession, writeBodyToElement]
  );

  const getCenter = useCallback((id: string): { x: number; y: number } => {
    const body = bodiesRef.current.get(id);
    if (body) {
      return { x: body.x, y: body.y };
    }
    const slot = slotsMapRef.current[id];
    return slot ? { x: slot.x, y: slot.y } : { x: 0, y: 0 };
  }, []);

  const setHovered = useCallback(
    (id: string | null) => {
      if (!enabledRef.current) return;
      const now = performance.now();

      // Transition any previously hovered tile (other than id) to releasing
      hoverMapRef.current.forEach((hover, otherId) => {
        if (otherId !== id && hover.phase !== "releasing") {
          hover.phase = "releasing";
          hover.leaveTime = now;
        }
      });

      if (id === null) {
        wakeLoop();
        return;
      }

      if (activePointerRef.current?.id === id) {
        return;
      }

      const body = bodiesRef.current.get(id);
      if (!body) return;

      const existing = hoverMapRef.current.get(id);
      if (existing) {
        if (existing.phase === "releasing") {
          existing.phase = "pinned";
          body.vx = 0;
          body.vy = 0;
          body.av = 0;
          body.pinned = true;
        }
      } else {
        hoverMapRef.current.set(id, {
          phase: "slowing",
          startTime: now,
          leaveTime: 0,
          savedVx: body.vx,
          savedVy: body.vy,
          savedAv: body.av,
        });
      }

      wakeLoop();
    },
    [wakeLoop]
  );

  const snapToLayout = useCallback(() => {
    if (!enabledRef.current) {
      snapBodiesToSlots();
      flushAllElements(performance.now());
      return;
    }

    if (getEffectiveMode() !== "layout") {
      forcedLayoutRef.current = true;
      layoutTransitionStartRef.current = performance.now();
    }
    wakeLoop();
  }, [flushAllElements, getEffectiveMode, snapBodiesToSlots, wakeLoop]);

  return { bind, getCenter, setHovered, snapToLayout };
}

export default useZeroGravity;
