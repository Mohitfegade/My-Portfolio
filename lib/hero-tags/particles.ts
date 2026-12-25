import {
  CONFETTI_LIFE_MS,
  DRAG,
  FINAL_SCALE,
  GRAVITY,
  HOLD_DRAG,
  HOLD_GRAVITY_FACTOR,
  HOLD_SWAY_AMP,
  HOLD_SWAY_FREQ,
  HOLD_TILT_DEG,
  HOLD_WOBBLE_DEG,
  INIT_VX_FROM_POINTER,
  INIT_VX_SPREAD,
  INIT_VY,
  LIFE_MS,
  PHASES,
  SPIN,
  SPIN_DAMPING,
  SWAY_AMP,
  SWAY_FREQ,
} from "@/lib/hero-tags/config";
import type {
  DebugParticleSnapshot,
  ParticleSystem,
  SpriteSet,
  TagPhase,
} from "@/lib/hero-tags/types";

interface PoolParticle {
  id: number;
  active: boolean;
  isConfetti: boolean;
  spriteIdx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseTiltRad: number;
  angle: number;
  targetSpin: number;
  spin: number;
  swayPhase: number;
  ageMs: number;
  lifeMs: number;
  bornOrder: number;
  currentPhase: TagPhase;
  currentAlpha: number;
  currentScale: number;
}

export interface ParticleSystemOptions {
  maxTags: number;
  maxConfetti: number;
  getBounds: () => { w: number; h: number };
  getGravity?: () => number;
  getReadHoldMs?: () => number;
  getLifeRangeMs?: () => readonly [number, number];
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function createParticleSystem(
  sprites: SpriteSet,
  opts: ParticleSystemOptions,
): ParticleSystem {
  const tagPool: PoolParticle[] = [];
  const confettiPool: PoolParticle[] = [];

  const createEmpty = (): PoolParticle => ({
    id: 0,
    active: false,
    isConfetti: false,
    spriteIdx: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    baseTiltRad: 0,
    angle: 0,
    targetSpin: 0,
    spin: 0,
    swayPhase: 0,
    ageMs: 0,
    lifeMs: 2900,
    bornOrder: 0,
    currentPhase: "pop",
    currentAlpha: 1,
    currentScale: 1,
  });

  for (let i = 0; i < Math.max(1, opts.maxTags); i += 1) {
    tagPool.push(createEmpty());
  }
  for (let i = 0; i < Math.max(0, opts.maxConfetti); i += 1) {
    confettiPool.push(createEmpty());
  }

  let tagsAlive = 0;
  let confettiAlive = 0;
  let birthSeq = 0;
  let tagLookCursor = 0;
  let confettiCursor = 0;

  const acquireFrom = (pool: PoolParticle[]): PoolParticle | null => {
    if (pool.length === 0) return null;
    let oldest = pool[0];
    for (let i = 0; i < pool.length; i += 1) {
      const p = pool[i];
      if (!p.active) return p;
      if (p.bornOrder < oldest.bornOrder) oldest = p;
    }
    return oldest;
  };

  const getTagLifeMs = (): number => {
    const range = opts.getLifeRangeMs ? opts.getLifeRangeMs() : LIFE_MS;
    return randRange(range[0], range[1]);
  };

  const spawnTag = (x: number, y: number, vx: number, vy: number) => {
    if (sprites.tags.length === 0) return;
    const p = acquireFrom(tagPool);
    if (!p) return;

    if (!p.active) tagsAlive += 1;
    birthSeq += 1;
    p.id = birthSeq;
    p.bornOrder = birthSeq;
    p.active = true;
    p.isConfetti = false;
    p.spriteIdx = tagLookCursor % sprites.tags.length;
    tagLookCursor += 1;
    p.x = x;
    p.y = y;
    p.vx = vx * INIT_VX_FROM_POINTER + randRange(-INIT_VX_SPREAD, INIT_VX_SPREAD);
    p.vy = randRange(INIT_VY[0], INIT_VY[1]) + Math.min(12, Math.max(-24, vy * 0.05));
    p.baseTiltRad = randRange(-HOLD_TILT_DEG, HOLD_TILT_DEG) * DEG_TO_RAD;
    p.angle = p.baseTiltRad;
    p.targetSpin = randRange(SPIN[0], SPIN[1]);
    p.spin = 0;
    p.swayPhase = randRange(0, Math.PI * 2);
    p.ageMs = 0;
    p.lifeMs = getTagLifeMs();
    p.currentPhase = "pop";
    p.currentAlpha = 1;
    p.currentScale = 0.6;
  };

  const spawnConfetti = (x: number, y: number) => {
    if (sprites.confetti.length === 0 || confettiPool.length === 0) return;
    const p = acquireFrom(confettiPool);
    if (!p) return;

    if (!p.active) confettiAlive += 1;
    birthSeq += 1;
    p.id = birthSeq;
    p.bornOrder = birthSeq;
    p.active = true;
    p.isConfetti = true;
    p.spriteIdx = confettiCursor % sprites.confetti.length;
    confettiCursor += 1;
    p.x = x + randRange(-14, 14);
    p.y = y + randRange(-10, 10);
    p.vx = randRange(-65, 65);
    p.vy = randRange(INIT_VY[0] * 1.25, INIT_VY[1] * 0.9);
    p.baseTiltRad = randRange(0, Math.PI * 2);
    p.angle = p.baseTiltRad;
    p.targetSpin = randRange(SPIN[0] * 2.4, SPIN[1] * 2.4);
    p.spin = p.targetSpin;
    p.swayPhase = randRange(0, Math.PI * 2);
    p.ageMs = 0;
    p.lifeMs = randRange(CONFETTI_LIFE_MS[0], CONFETTI_LIFE_MS[1]);
    p.currentPhase = "pop";
    p.currentAlpha = 1;
    p.currentScale = 0.6;
  };

  const stepPool = (
    pool: PoolParticle[],
    dt: number,
    h: number,
    gravity: number,
    holdMs: number,
  ): number => {
    const dtMs = dt * 1000;
    const popEnd = PHASES.POP_MS;
    const holdEnd = popEnd + holdMs;
    const releaseEnd = holdEnd + PHASES.RELEASE_MS;
    const fadeStartBase = Math.max(PHASES.FADE_START_MS, holdEnd + 150);

    let alive = 0;
    for (let i = 0; i < pool.length; i += 1) {
      const p = pool[i];
      if (!p.active) continue;

      p.ageMs += dtMs;
      if (p.ageMs >= p.lifeMs || p.y > h + 90) {
        p.active = false;
        continue;
      }

      if (p.isConfetti) {
        // Confetti ignores HOLD: quick POP then falls straight away
        const popT = Math.min(1, p.ageMs / popEnd);
        if (p.ageMs < popEnd) {
          p.currentPhase = "pop";
          p.currentScale = 0.6 + 0.48 * Math.sin(popT * Math.PI * 0.5);
        } else {
          p.currentPhase = "fall";
          p.currentScale = 1;
        }
        const dragFactor = Math.max(0, 1 - DRAG * dt);
        const spinDamp = Math.max(0, 1 - SPIN_DAMPING * dt);
        p.vy += gravity * dt;
        p.vx *= dragFactor;
        p.vy *= dragFactor;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.spin *= spinDamp;
        p.angle += p.spin * dt;

        const confFadeStart = p.lifeMs * 0.45;
        if (p.ageMs > confFadeStart) {
          p.currentPhase = "fade";
          const t = (p.ageMs - confFadeStart) / Math.max(1, p.lifeMs - confFadeStart);
          p.currentAlpha = Math.max(0, 1 - t);
          p.currentScale *= 1 - (1 - FINAL_SCALE) * t;
        } else {
          p.currentAlpha = 1;
        }
      } else {
        // Two-line tag phases: POP -> READ_HOLD -> RELEASE -> FALL -> FADE
        let gFactor = 1;
        let drag = DRAG;

        if (p.ageMs < popEnd) {
          p.currentPhase = "pop";
          const t = p.ageMs / popEnd;
          // Small overshoot pop from 0.6 -> 1.08 -> 1.0
          p.currentScale =
            t < 0.72
              ? 0.6 + 0.48 * (t / 0.72)
              : 1.08 - 0.08 * ((t - 0.72) / 0.28);
          gFactor = HOLD_GRAVITY_FACTOR;
          drag = HOLD_DRAG;
          p.spin = 0;
          p.angle = p.baseTiltRad;
        } else if (p.ageMs < holdEnd) {
          p.currentPhase = "hold";
          p.currentScale = 1;
          gFactor = HOLD_GRAVITY_FACTOR;
          drag = HOLD_DRAG;
          p.spin = 0;
          const wobble =
            Math.sin((p.ageMs / 1000) * HOLD_SWAY_FREQ * Math.PI * 2 + p.swayPhase) *
            (HOLD_WOBBLE_DEG * DEG_TO_RAD);
          p.angle = p.baseTiltRad + wobble;
        } else if (p.ageMs < releaseEnd) {
          p.currentPhase = "release";
          p.currentScale = 1;
          const r = smoothstep((p.ageMs - holdEnd) / Math.max(1, PHASES.RELEASE_MS));
          gFactor = HOLD_GRAVITY_FACTOR + (1 - HOLD_GRAVITY_FACTOR) * r;
          drag = HOLD_DRAG + (DRAG - HOLD_DRAG) * r;
          p.spin = p.targetSpin * r;
          p.angle += p.spin * dt;
        } else {
          p.currentPhase = "fall";
          p.currentScale = 1;
          gFactor = 1;
          drag = DRAG;
          const spinDamp = Math.max(0, 1 - SPIN_DAMPING * dt);
          p.spin *= spinDamp;
          p.angle += p.spin * dt;
        }

        const dragFactor = Math.max(0, 1 - drag * dt);
        p.vy += gravity * gFactor * dt;
        p.vx *= dragFactor;
        p.vy *= dragFactor;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Alpha stays 1.0 until FADE_START_MS so tags remain crisp & readable
        const fadeStart = Math.min(p.lifeMs - 100, fadeStartBase);
        if (p.ageMs >= fadeStart) {
          p.currentPhase = "fade";
          const t = (p.ageMs - fadeStart) / Math.max(1, p.lifeMs - fadeStart);
          const eased = t * t;
          p.currentAlpha = Math.max(0, 1 - eased);
          p.currentScale = 1 - (1 - FINAL_SCALE) * t;
        } else {
          p.currentAlpha = 1;
        }
      }

      alive += 1;
    }
    return alive;
  };

  const step = (rawDtSec: number) => {
    const dt = Math.min(1 / 30, Math.max(0, rawDtSec));
    if (dt === 0) return;

    const gravity = opts.getGravity ? opts.getGravity() : GRAVITY;
    const holdMs = opts.getReadHoldMs ? opts.getReadHoldMs() : PHASES.READ_HOLD_MS;
    const { h } = opts.getBounds();

    tagsAlive = stepPool(tagPool, dt, h, gravity, holdMs);
    confettiAlive = stepPool(confettiPool, dt, h, gravity, holdMs);
  };

  const drawPool = (
    ctx: CanvasRenderingContext2D,
    pool: PoolParticle[],
    list: HTMLCanvasElement[],
  ) => {
    for (let i = 0; i < pool.length; i += 1) {
      const p = pool[i];
      if (!p.active) continue;

      const sprite = list[p.spriteIdx % list.length];
      if (!sprite) continue;

      const ageSec = p.ageMs / 1000;
      const inHold = p.currentPhase === "hold" || p.currentPhase === "pop";
      const swayAmp = p.isConfetti ? SWAY_AMP * 1.3 : inHold ? HOLD_SWAY_AMP : SWAY_AMP;
      const swayFreq = p.isConfetti ? SWAY_FREQ * 1.2 : inHold ? HOLD_SWAY_FREQ : SWAY_FREQ;
      const swayX = Math.sin(ageSec * swayFreq + p.swayPhase) * swayAmp;

      const cssW = parseFloat(sprite.style.width) || sprite.width;
      const cssH = parseFloat(sprite.style.height) || sprite.height;

      ctx.save();
      ctx.globalAlpha = p.currentAlpha;
      // Snap translation during hold/pop so small two-line text renders razor crisp
      const drawX = inHold ? Math.round(p.x + swayX) : p.x + swayX;
      const drawY = inHold ? Math.round(p.y) : p.y;
      ctx.translate(drawX, drawY);
      ctx.rotate(p.angle);
      if (p.currentScale !== 1) ctx.scale(p.currentScale, p.currentScale);
      ctx.drawImage(sprite, -cssW / 2, -cssH / 2, cssW, cssH);
      ctx.restore();
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    drawPool(ctx, confettiPool, sprites.confetti);
    drawPool(ctx, tagPool, sprites.tags);
  };

  const hasHoldOrReleaseNear = (
    x: number,
    y: number,
    minDist: number,
  ): boolean => {
    const minDistSq = minDist * minDist;
    for (let i = 0; i < tagPool.length; i += 1) {
      const p = tagPool[i];
      if (!p.active) continue;
      if (
        p.currentPhase !== "pop" &&
        p.currentPhase !== "hold" &&
        p.currentPhase !== "release"
      ) {
        continue;
      }
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < minDistSq) return true;
    }
    return false;
  };

  const getDebugSnapshot = (): DebugParticleSnapshot[] => {
    const out: DebugParticleSnapshot[] = [];
    for (const p of tagPool) {
      if (!p.active) continue;
      out.push({
        id: p.id,
        isConfetti: false,
        phase: p.currentPhase,
        alpha: Number(p.currentAlpha.toFixed(3)),
        rotationDeg: Number((p.angle * RAD_TO_DEG).toFixed(2)),
        x: Math.round(p.x),
        y: Math.round(p.y),
        ageMs: Math.round(p.ageMs),
        lifeMs: Math.round(p.lifeMs),
      });
    }
    for (const p of confettiPool) {
      if (!p.active) continue;
      out.push({
        id: p.id,
        isConfetti: true,
        phase: p.currentPhase,
        alpha: Number(p.currentAlpha.toFixed(3)),
        rotationDeg: Number((p.angle * RAD_TO_DEG).toFixed(2)),
        x: Math.round(p.x),
        y: Math.round(p.y),
        ageMs: Math.round(p.ageMs),
        lifeMs: Math.round(p.lifeMs),
      });
    }
    return out;
  };

  const clear = () => {
    for (let i = 0; i < tagPool.length; i += 1) tagPool[i].active = false;
    for (let i = 0; i < confettiPool.length; i += 1) confettiPool[i].active = false;
    tagsAlive = 0;
    confettiAlive = 0;
  };

  return {
    spawnTag,
    spawnConfetti,
    step,
    draw,
    get alive() {
      return tagsAlive + confettiAlive;
    },
    get tagsAlive() {
      return tagsAlive;
    },
    get confettiAlive() {
      return confettiAlive;
    },
    hasHoldOrReleaseNear,
    getDebugSnapshot,
    clear,
  };
}
