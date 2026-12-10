export type Body = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  av: number;
  pinned?: boolean;
};

export type Bounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

const MAX_DT = 1 / 30;
const DEFAULT_RESTITUTION = 0.9;
const DEFAULT_MIN_SPEED = 8;
const DEFAULT_MAX_SPEED = 140;
const STEP_FRICTION = 0.999;

const WOBBLE_STIFFNESS = 8;
const WOBBLE_DAMPING = 2.4;
const WOBBLE_TORQUE_AMP = 10;
const MAX_ANGULAR_VELOCITY = 12;
const MAX_ANGLE = 25;

const LAYOUT_STIFFNESS = 120;
const LAYOUT_DAMPING = 22;
const SETTLE_DIST_SQ = 0.5 * 0.5;
const SETTLE_SPEED_SQ = 2 * 2;

const GOLDEN_ANGLE = 2.399963229728653;

function clampDt(dt: number): number {
  if (!Number.isFinite(dt) || dt <= 0) return 0;
  return dt > MAX_DT ? MAX_DT : dt;
}

function clampAv(av: number): number {
  if (av > MAX_ANGULAR_VELOCITY) return MAX_ANGULAR_VELOCITY;
  if (av < -MAX_ANGULAR_VELOCITY) return -MAX_ANGULAR_VELOCITY;
  return av;
}

function clampAngleAndAv(body: Body): void {
  if (body.angle > MAX_ANGLE) {
    body.angle = MAX_ANGLE;
    if (body.av > 0) body.av = 0;
  } else if (body.angle < -MAX_ANGLE) {
    body.angle = -MAX_ANGLE;
    if (body.av < 0) body.av = 0;
  }
}

function resolveBounds(body: Body, bounds: Bounds, restitution: number): void {
  const r = body.r > 0 ? body.r : 0;
  const minAllowedX = bounds.minX + r;
  const maxAllowedX = bounds.maxX - r;

  if (minAllowedX >= maxAllowedX) {
    body.x = (bounds.minX + bounds.maxX) * 0.5;
    body.vx = 0;
  } else if (body.x < minAllowedX) {
    body.x = minAllowedX;
    if (body.vx < 0) {
      body.vx = -body.vx * restitution;
      body.av = clampAv(body.av - body.vy * 0.04);
    }
  } else if (body.x > maxAllowedX) {
    body.x = maxAllowedX;
    if (body.vx > 0) {
      body.vx = -body.vx * restitution;
      body.av = clampAv(body.av + body.vy * 0.04);
    }
  }

  const minAllowedY = bounds.minY + r;
  const maxAllowedY = bounds.maxY - r;

  if (minAllowedY >= maxAllowedY) {
    body.y = (bounds.minY + bounds.maxY) * 0.5;
    body.vy = 0;
  } else if (body.y < minAllowedY) {
    body.y = minAllowedY;
    if (body.vy < 0) {
      body.vy = -body.vy * restitution;
      body.av = clampAv(body.av + body.vx * 0.04);
    }
  } else if (body.y > maxAllowedY) {
    body.y = maxAllowedY;
    if (body.vy > 0) {
      body.vy = -body.vy * restitution;
      body.av = clampAv(body.av - body.vx * 0.04);
    }
  }
}

function capSpeed(body: Body, maxSpeed: number): void {
  if (maxSpeed <= 0) {
    body.vx = 0;
    body.vy = 0;
    return;
  }
  const speedSq = body.vx * body.vx + body.vy * body.vy;
  if (speedSq > maxSpeed * maxSpeed) {
    const scale = maxSpeed / Math.sqrt(speedSq);
    body.vx *= scale;
    body.vy *= scale;
  }
}

export function stepFloat(
  bodies: Body[],
  dt: number,
  bounds: Bounds,
  opts?: { restitution?: number; minSpeed?: number; maxSpeed?: number }
): void {
  const clampedDt = clampDt(dt);
  if (clampedDt === 0) return;

  const restitution = opts?.restitution ?? DEFAULT_RESTITUTION;
  const minSpeed = opts?.minSpeed ?? DEFAULT_MIN_SPEED;
  const maxSpeed = opts?.maxSpeed ?? DEFAULT_MAX_SPEED;
  const damping = Math.pow(STEP_FRICTION, clampedDt * 60);
  const n = bodies.length;

  // 1. Integrate positions, apply friction, bounds, and wobble
  for (let i = 0; i < n; i++) {
    const body = bodies[i];
    if (body.pinned) {
      const aAcc = -WOBBLE_STIFFNESS * body.angle - WOBBLE_DAMPING * body.av;
      body.av = clampAv(body.av + aAcc * clampedDt);
      body.angle += body.av * clampedDt;
      clampAngleAndAv(body);
      continue;
    }

    body.x += body.vx * clampedDt;
    body.y += body.vy * clampedDt;

    body.vx *= damping;
    body.vy *= damping;

    capSpeed(body, maxSpeed);
    resolveBounds(body, bounds, restitution);

    const wobbleTorque =
      Math.sin(body.x * 0.019 + body.y * 0.017 + i * 1.61803398875) *
      WOBBLE_TORQUE_AMP;
    const aAcc =
      -WOBBLE_STIFFNESS * body.angle -
      WOBBLE_DAMPING * body.av +
      wobbleTorque;
    body.av = clampAv(body.av + aAcc * clampedDt);
    body.angle += body.av * clampedDt;
    clampAngleAndAv(body);
  }

  // 2. Equal-mass elastic circle-circle collisions across all pairs (i, j)
  for (let i = 0; i < n; i++) {
    const a = bodies[i];
    const ra = a.r > 0 ? a.r : 0;

    for (let j = i + 1; j < n; j++) {
      const b = bodies[j];
      if (a.pinned && b.pinned) continue;

      const rb = b.r > 0 ? b.r : 0;
      const minDist = ra + rb;
      if (minDist <= 0) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist) continue;

      let nx: number;
      let ny: number;
      let dist: number;

      if (distSq < 1e-12) {
        const theta = (i + 1) * GOLDEN_ANGLE + j * 0.7853981633974483;
        nx = Math.cos(theta);
        ny = Math.sin(theta);
        dist = 0;
      } else {
        dist = Math.sqrt(distSq);
        const invDist = 1 / dist;
        nx = dx * invDist;
        ny = dy * invDist;
      }

      const overlap = minDist - dist;

      if (!a.pinned && !b.pinned) {
        const half = overlap * 0.5;
        a.x -= nx * half;
        a.y -= ny * half;
        b.x += nx * half;
        b.y += ny * half;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
          const impulse = -0.5 * (1 + restitution) * velAlongNormal;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;

          const tangential = rvx * -ny + rvy * nx;
          const spinKick = tangential * 0.04;
          a.av = clampAv(a.av - spinKick);
          b.av = clampAv(b.av + spinKick);
        }
      } else if (a.pinned) {
        // Treat pinned body `a` as an immovable wall
        b.x += nx * overlap;
        b.y += ny * overlap;

        const velAlongNormal = b.vx * nx + b.vy * ny;
        if (velAlongNormal < 0) {
          const impulse = -(1 + restitution) * velAlongNormal;
          b.vx += impulse * nx;
          b.vy += impulse * ny;

          const tangential = b.vx * -ny + b.vy * nx;
          b.av = clampAv(b.av + tangential * 0.04);
        }
      } else {
        // Treat pinned body `b` as an immovable wall
        a.x -= nx * overlap;
        a.y -= ny * overlap;

        const velAlongNormal = -(a.vx * nx + a.vy * ny);
        if (velAlongNormal < 0) {
          const impulse = -(1 + restitution) * velAlongNormal;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;

          const tangential = a.vx * -ny + a.vy * nx;
          a.av = clampAv(a.av - tangential * 0.04);
        }
      }
    }
  }

  // 3. Post-collision bounds clamp, re-energize slow bodies, and speed cap
  const nudgeFactor = 1 - Math.exp(-clampedDt * 8);
  for (let i = 0; i < n; i++) {
    const body = bodies[i];
    if (body.pinned) continue;

    resolveBounds(body, bounds, restitution);

    if (minSpeed > 0 && maxSpeed > 0) {
      const effectiveMin = minSpeed < maxSpeed ? minSpeed : maxSpeed;
      const speedSq = body.vx * body.vx + body.vy * body.vy;
      if (speedSq < effectiveMin * effectiveMin) {
        const speed = Math.sqrt(speedSq);
        const nudge = effectiveMin * nudgeFactor;
        const targetSpeed =
          speed + nudge < effectiveMin * 1.1 ? speed + nudge : effectiveMin * 1.1;
        const cappedTarget = targetSpeed < maxSpeed ? targetSpeed : maxSpeed;

        if (speed > 1e-6) {
          const scale = cappedTarget / speed;
          body.vx *= scale;
          body.vy *= scale;
        } else {
          const theta =
            (i + 1) * GOLDEN_ANGLE + body.x * 0.013 + body.y * 0.029;
          body.vx = Math.cos(theta) * cappedTarget;
          body.vy = Math.sin(theta) * cappedTarget;
        }
      }
    }

    capSpeed(body, maxSpeed);
  }
}

export function stepLayout(
  bodies: Body[],
  slots: Record<string, { x: number; y: number }>,
  dt: number
): { settled: boolean } {
  const clampedDt = clampDt(dt);
  let settled = true;
  const n = bodies.length;

  for (let i = 0; i < n; i++) {
    const body = bodies[i];
    if (!Object.prototype.hasOwnProperty.call(slots, body.id)) continue;
    const slot = slots[body.id];

    if (!body.pinned && clampedDt > 0) {
      const dx = body.x - slot.x;
      const dy = body.y - slot.y;
      const ax = -LAYOUT_STIFFNESS * dx - LAYOUT_DAMPING * body.vx;
      const ay = -LAYOUT_STIFFNESS * dy - LAYOUT_DAMPING * body.vy;

      body.vx += ax * clampedDt;
      body.vy += ay * clampedDt;
      body.x += body.vx * clampedDt;
      body.y += body.vy * clampedDt;

      const aAcc = -LAYOUT_STIFFNESS * body.angle - LAYOUT_DAMPING * body.av;
      body.av += aAcc * clampedDt;
      body.angle += body.av * clampedDt;
    }

    const finalDx = body.x - slot.x;
    const finalDy = body.y - slot.y;
    const distSq = finalDx * finalDx + finalDy * finalDy;
    const speedSq = body.vx * body.vx + body.vy * body.vy;

    if (distSq > SETTLE_DIST_SQ || speedSq >= SETTLE_SPEED_SQ) {
      settled = false;
    }
  }

  return { settled };
}
