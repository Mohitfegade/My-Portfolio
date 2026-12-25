import {
  CONFETTI_EVERY_N_SPAWNS,
  CONFETTI_PER_TAG,
  INTRO_BURST,
  INTRO_BURST_COUNT,
  INTRO_BURST_DELAY_MS,
  INTRO_BURST_MAX_TRIES,
  INTRO_BURST_SESSION_KEY,
  INTRO_BURST_STAGGER_MS,
  INTRO_BURST_UPPER_FRACTION,
  MIN_POINTER_SPEED,
  PRELOADER_DONE_EVENT_NAME,
  SPAWN_DIST,
  SPAWN_MAX_PER_SEC,
  SPAWN_MIN_INTERVAL_MS,
  SPAWN_NUDGE_MAX_PX,
  TAG_MIN_SPACING,
  TOUCH_TAP_BURST,
  TOUCH_TAP_COUNT,
  TOUCH_TAP_STAGGER_MS,
} from "@/lib/hero-tags/config";
import type {
  FreeSpaceMask,
  ParticleSystem,
} from "@/lib/hero-tags/types";

export interface PointerSpawnerOptions {
  hero: HTMLElement;
  mask: FreeSpaceMask;
  particles: ParticleSystem;
  onSpawn: () => void;
  getTagBoxSize: () => { w: number; h: number };
  getSpawnDist?: () => number;
  getRect: () => DOMRect;
  isActive: () => boolean;
  skipIntro?: boolean;
}

export interface PointerSpawnerHandle {
  triggerBurstNow(count?: number): void;
  dispose(): void;
}

function hasIntroRun(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_BURST_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markIntroRun(): void {
  try {
    window.sessionStorage.setItem(INTRO_BURST_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

function isBoxFree(
  mask: FreeSpaceMask,
  x: number,
  y: number,
  halfW: number,
  halfH: number,
): boolean {
  return (
    mask.isFree(x, y) &&
    mask.isFree(x - halfW, y - halfH) &&
    mask.isFree(x + halfW, y - halfH) &&
    mask.isFree(x - halfW, y + halfH) &&
    mask.isFree(x + halfW, y + halfH)
  );
}

/**
 * If the tag box at (x, y) clips a solid mask pixel, searches outward in
 * rings up to `SPAWN_NUDGE_MAX_PX` for the nearest free box position.
 */
function nudgeBoxToFree(
  mask: FreeSpaceMask,
  x: number,
  y: number,
  box: { w: number; h: number },
  bounds: { w: number; h: number },
): [number, number] | null {
  const halfW = box.w * 0.5;
  const halfH = box.h * 0.5;

  if (
    x >= halfW &&
    x <= bounds.w - halfW &&
    y >= halfH &&
    y <= bounds.h - halfH &&
    isBoxFree(mask, x, y, halfW, halfH)
  ) {
    return [x, y];
  }

  for (let r = 8; r <= SPAWN_NUDGE_MAX_PX; r += 8) {
    for (let a = 0; a < 8; a += 1) {
      const ang = (a / 8) * Math.PI * 2;
      const nx = x + Math.cos(ang) * r;
      const ny = y + Math.sin(ang) * r;
      if (
        nx < halfW ||
        nx > bounds.w - halfW ||
        ny < halfH ||
        ny > bounds.h - halfH
      ) {
        continue;
      }
      if (isBoxFree(mask, nx, ny, halfW, halfH)) {
        return [nx, ny];
      }
    }
  }
  return null;
}

function findRandomFreePoint(
  mask: FreeSpaceMask,
  particles: ParticleSystem,
  box: { w: number; h: number },
  width: number,
  height: number,
  maxYFraction: number,
): [number, number] | null {
  const halfW = box.w * 0.5;
  const halfH = box.h * 0.5;
  const maxY = Math.max(halfH + 1, height * maxYFraction);

  for (let i = 0; i < INTRO_BURST_MAX_TRIES; i += 1) {
    const x = halfW + Math.random() * Math.max(1, width - box.w);
    const y = halfH + Math.random() * Math.max(1, maxY - halfH);
    if (!isBoxFree(mask, x, y, halfW, halfH)) continue;
    if (particles.hasHoldOrReleaseNear(x, y, TAG_MIN_SPACING)) continue;
    return [x, y];
  }
  return null;
}

export function createPointerSpawner(
  opts: PointerSpawnerOptions,
): PointerSpawnerHandle {
  const { hero, mask, particles, onSpawn, getRect, isActive, getTagBoxSize } = opts;

  let prevX: number | null = null;
  let prevY: number | null = null;
  let prevTime = 0;
  let travelAccum = 0;
  let lastSpawnTime = 0;
  let spawnCounter = 0;
  const recentSpawns: number[] = [];
  const timers: number[] = [];
  let disposed = false;

  const resetPointer = () => {
    prevX = null;
    prevY = null;
    travelAccum = 0;
  };

  const canSpawnRateLimited = (now: number): boolean => {
    if (now - lastSpawnTime < SPAWN_MIN_INTERVAL_MS) return false;
    while (recentSpawns.length > 0 && now - recentSpawns[0] > 1000) {
      recentSpawns.shift();
    }
    return recentSpawns.length < SPAWN_MAX_PER_SEC;
  };

  const emitTagWithConfetti = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    now: number,
  ) => {
    particles.spawnTag(x, y, vx, vy);
    spawnCounter += 1;
    lastSpawnTime = now;
    recentSpawns.push(now);

    if (
      CONFETTI_PER_TAG > 0 &&
      spawnCounter % CONFETTI_EVERY_N_SPAWNS === 0
    ) {
      for (let i = 0; i < CONFETTI_PER_TAG; i += 1) {
        particles.spawnConfetti(x, y);
      }
    }
    onSpawn();
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (disposed || !isActive() || document.hidden) return;
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;

    const rect = getRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = performance.now();

    if (!mask.isFree(x, y)) {
      resetPointer();
      return;
    }

    if (prevX === null || prevY === null) {
      prevX = x;
      prevY = y;
      prevTime = now;
      return;
    }

    const dx = x - prevX;
    const dy = y - prevY;
    const dist = Math.hypot(dx, dy);
    const dtSec = Math.max(0.001, (now - prevTime) / 1000);
    const speed = dist / dtSec;

    prevX = x;
    prevY = y;
    prevTime = now;

    if (speed < MIN_POINTER_SPEED) return;

    travelAccum += dist;
    const threshold = opts.getSpawnDist ? opts.getSpawnDist() : SPAWN_DIST;

    if (travelAccum >= threshold && canSpawnRateLimited(now)) {
      const box = getTagBoxSize();
      const nudged = nudgeBoxToFree(mask, x, y, box, {
        w: rect.width,
        h: rect.height,
      });
      if (!nudged) return;

      // Skip spawn if another tag is still in HOLD/RELEASE nearby, keeping travel accumulated
      if (particles.hasHoldOrReleaseNear(nudged[0], nudged[1], TAG_MIN_SPACING)) {
        return;
      }

      travelAccum = 0;
      const vx = dx / dtSec;
      const vy = dy / dtSec;
      emitTagWithConfetti(nudged[0], nudged[1], vx, vy, now);
    }
  };

  const handlePointerLeave = () => {
    resetPointer();
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (!TOUCH_TAP_BURST || disposed || !isActive() || document.hidden) return;
    if (event.pointerType !== "touch") return;

    const rect = getRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (!mask.isFree(x, y)) return;

    const box = getTagBoxSize();
    for (let i = 0; i < TOUCH_TAP_COUNT; i += 1) {
      const tid = window.setTimeout(() => {
        if (disposed || document.hidden) return;
        const offsetX = i === 0 ? 0 : (Math.random() > 0.5 ? 1 : -1) * TAG_MIN_SPACING * 0.6;
        const nudged = nudgeBoxToFree(mask, x + offsetX, y - i * 18, box, {
          w: rect.width,
          h: rect.height,
        });
        if (!nudged) return;
        particles.spawnTag(nudged[0], nudged[1], offsetX * 0.6, -24);
        if (CONFETTI_PER_TAG > 0 && i === 0) {
          particles.spawnConfetti(nudged[0], nudged[1]);
        }
        onSpawn();
      }, i * TOUCH_TAP_STAGGER_MS);
      timers.push(tid);
    }
  };

  const triggerBurstNow = (count: number = INTRO_BURST_COUNT) => {
    if (disposed || !isActive()) return;
    const rect = getRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    mask.rebuild();
    const box = getTagBoxSize();
    for (let i = 0; i < count; i += 1) {
      const tid = window.setTimeout(() => {
        if (disposed || document.hidden) return;
        const pt = findRandomFreePoint(
          mask,
          particles,
          box,
          rect.width,
          rect.height,
          INTRO_BURST_UPPER_FRACTION,
        );
        if (!pt) return;
        particles.spawnTag(pt[0], pt[1], (Math.random() - 0.5) * 20, -14);
        if (CONFETTI_PER_TAG > 0 && i % 2 === 1) {
          particles.spawnConfetti(pt[0], pt[1]);
        }
        onSpawn();
      }, i * INTRO_BURST_STAGGER_MS);
      timers.push(tid);
    }
  };

  hero.addEventListener("pointermove", handlePointerMove, { passive: true });
  hero.addEventListener("pointerleave", handlePointerLeave, { passive: true });
  hero.addEventListener("pointerdown", handlePointerDown, { passive: true });

  // Intro burst: once per session, after preloader:done (or first paint if no preloader)
  if (INTRO_BURST && !opts.skipIntro && !hasIntroRun()) {
    const scheduleIntro = () => {
      if (disposed || hasIntroRun()) return;
      markIntroRun();
      const tid = window.setTimeout(() => {
        triggerBurstNow(INTRO_BURST_COUNT);
      }, INTRO_BURST_DELAY_MS);
      timers.push(tid);
    };

    const preloaderOn =
      document.documentElement.getAttribute("data-preloader") === "on";
    if (preloaderOn) {
      window.addEventListener(PRELOADER_DONE_EVENT_NAME, scheduleIntro, {
        once: true,
      });
    } else {
      scheduleIntro();
    }
  }

  return {
    triggerBurstNow,
    dispose() {
      disposed = true;
      hero.removeEventListener("pointermove", handlePointerMove);
      hero.removeEventListener("pointerleave", handlePointerLeave);
      hero.removeEventListener("pointerdown", handlePointerDown);
      for (const id of timers) {
        window.clearTimeout(id);
      }
      timers.length = 0;
    },
  };
}
