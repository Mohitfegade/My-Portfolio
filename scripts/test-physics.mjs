import assert from "node:assert/strict";
import { stepFloat, stepLayout } from "../lib/physics.ts";

function makeBody(overrides = {}) {
  return {
    id: "b1",
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    r: 20,
    angle: 0,
    av: 0,
    ...overrides,
  };
}

const BIG_BOUNDS = { minX: 0, maxX: 1000, minY: 0, maxY: 1000 };

// 1. dt clamping: dt <= 0 / NaN is a no-op; large dt is clamped to 1/30
{
  const b = makeBody({ x: 200, y: 200, vx: 60, vy: 30 });
  stepFloat([b], 0, BIG_BOUNDS);
  assert.equal(b.x, 200);
  assert.equal(b.y, 200);

  stepFloat([b], -0.1, BIG_BOUNDS);
  assert.equal(b.x, 200);

  stepFloat([b], Number.NaN, BIG_BOUNDS);
  assert.equal(b.x, 200);

  stepFloat([b], 5.0, BIG_BOUNDS, { minSpeed: 0 });
  // Max dt = 1/30 => dx <= 60 * (1/30) = 2, dy <= 30 * (1/30) = 1
  assert.ok(Math.abs(b.x - 202) < 1e-6, `expected x near 202, got ${b.x}`);
  assert.ok(Math.abs(b.y - 201) < 1e-6, `expected y near 201, got ${b.y}`);
}

// 2. No gravity & pinned bodies do not integrate x/y
{
  const free = makeBody({ id: "free", x: 300, y: 300, vx: 60, vy: 0 });
  const pinned = makeBody({
    id: "pinned",
    x: 700,
    y: 700,
    vx: 90,
    vy: -40,
    pinned: true,
  });

  for (let i = 0; i < 30; i++) {
    stepFloat([free, pinned], 1 / 60, BIG_BOUNDS, { minSpeed: 0 });
  }

  assert.equal(free.y, 300, "free body should have zero gravity drift in y");
  assert.ok(free.x > 325 && free.x < 335, `free body moved in x: ${free.x}`);
  assert.equal(pinned.x, 700, "pinned body x must not integrate");
  assert.equal(pinned.y, 700, "pinned body y must not integrate");
  assert.equal(pinned.vx, 90, "pinned body vx must remain untouched");
  assert.equal(pinned.vy, -40, "pinned body vy must remain untouched");
}

// 3. Bounds collision with radius and restitution + tight bounds handling
{
  // Left wall
  const left = makeBody({ id: "l", x: 18, y: 200, vx: -50, vy: 0, r: 20 });
  stepFloat([left], 1 / 60, BIG_BOUNDS, { restitution: 0.9, minSpeed: 0 });
  assert.equal(left.x, 20);
  assert.ok(left.vx > 44 && left.vx < 46, `left bounce vx=${left.vx}`);

  // Right wall
  const right = makeBody({ id: "r", x: 985, y: 200, vx: 50, vy: 0, r: 20 });
  stepFloat([right], 1 / 60, BIG_BOUNDS, { restitution: 0.9, minSpeed: 0 });
  assert.equal(right.x, 980);
  assert.ok(right.vx < -44 && right.vx > -46, `right bounce vx=${right.vx}`);

  // Top & Bottom walls
  const top = makeBody({ id: "t", x: 200, y: 15, vx: 0, vy: -40, r: 20 });
  stepFloat([top], 1 / 60, BIG_BOUNDS, { restitution: 0.8, minSpeed: 0 });
  assert.equal(top.y, 20);
  assert.ok(top.vy > 31 && top.vy < 33, `top bounce vy=${top.vy}`);

  const bottom = makeBody({ id: "b", x: 200, y: 985, vx: 0, vy: 40, r: 20 });
  stepFloat([bottom], 1 / 60, BIG_BOUNDS, { restitution: 0.8, minSpeed: 0 });
  assert.equal(bottom.y, 980);
  assert.ok(bottom.vy < -31 && bottom.vy > -33, `bottom bounce vy=${bottom.vy}`);

  // Tight bounds (narrower than diameter 2*r = 40)
  const tight = makeBody({ id: "tight", x: 5, y: 12, vx: 50, vy: -30, r: 20 });
  const tightBounds = { minX: 10, maxX: 30, minY: 10, maxY: 20 };
  stepFloat([tight], 1 / 60, tightBounds, { minSpeed: 0 });
  assert.equal(tight.x, 20);
  assert.equal(tight.y, 15);
  assert.equal(tight.vx, 0);
  assert.equal(tight.vy, 0);
}

// 4. Equal-mass elastic circle-circle collisions & overlap separation
{
  const a = makeBody({ id: "a", x: 100, y: 200, vx: 60, vy: 0, r: 20 });
  const b = makeBody({ id: "b", x: 138, y: 200, vx: 0, vy: 0, r: 20 });
  stepFloat([a, b], 1 / 60, BIG_BOUNDS, { restitution: 1, minSpeed: 0 });

  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  assert.ok(dist >= 40 - 1e-6, `overlap must be separated, dist=${dist}`);
  assert.ok(a.vx < 1, `a should transfer velocity to b, a.vx=${a.vx}`);
  assert.ok(b.vx > 58, `b should receive velocity from a, b.vx=${b.vx}`);
}

// 5. d === 0 deterministic separation & pinned wall collision
{
  const a = makeBody({ id: "a", x: 300, y: 300, vx: 0, vy: 0, r: 25 });
  const b = makeBody({ id: "b", x: 300, y: 300, vx: 0, vy: 0, r: 25 });
  stepFloat([a, b], 1 / 60, BIG_BOUNDS, { minSpeed: 0 });
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  assert.ok(Number.isFinite(d) && Math.abs(d - 50) < 1e-6, `expected dist 50, got ${d}`);

  // Pinned body acts as immovable wall
  const wall = makeBody({ id: "w", x: 500, y: 500, vx: 0, vy: 0, r: 30, pinned: true });
  const ball = makeBody({ id: "ball", x: 455, y: 500, vx: 60, vy: 0, r: 20 });
  stepFloat([wall, ball], 1 / 60, BIG_BOUNDS, { restitution: 0.9, minSpeed: 0 });
  assert.equal(wall.x, 500);
  assert.equal(wall.y, 500);
  assert.equal(wall.vx, 0);
  assert.ok(wall.x - ball.x >= 50 - 1e-6, "ball should be pushed fully out of pinned wall");
  assert.ok(ball.vx < -50, `ball should bounce off pinned wall, vx=${ball.vx}`);
}

// 6. Friction damping, minSpeed re-energize, maxSpeed cap
{
  const damped = makeBody({ id: "d", x: 400, y: 400, vx: 100, vy: 0 });
  stepFloat([damped], 1 / 60, BIG_BOUNDS, { minSpeed: 0 });
  assert.ok(
    Math.abs(damped.vx - 99.9) < 1e-4,
    `expected ~0.999 damping per 60fps step, got ${damped.vx}`
  );

  const stalled = makeBody({ id: "s", x: 400, y: 400, vx: 0, vy: 0 });
  for (let i = 0; i < 30; i++) {
    stepFloat([stalled], 1 / 60, BIG_BOUNDS, { minSpeed: 8, maxSpeed: 140 });
  }
  const stalledSpeed = Math.hypot(stalled.vx, stalled.vy);
  assert.ok(
    stalledSpeed >= 8,
    `stalled body should re-energize to >= 8 px/s, got ${stalledSpeed}`
  );

  const fast = makeBody({ id: "f", x: 400, y: 400, vx: 300, vy: 400 });
  stepFloat([fast], 1 / 60, BIG_BOUNDS, { maxSpeed: 140 });
  const fastSpeed = Math.hypot(fast.vx, fast.vy);
  assert.ok(fastSpeed <= 140 + 1e-6, `speed must be capped at 140, got ${fastSpeed}`);
}

// 7. Wobble: angle springs toward 0, av <= 12 deg/s, angle clamped to [-25, 25]
{
  const w = makeBody({ id: "w", x: 500, y: 500, vx: 20, vy: 15, angle: 40, av: 50 });
  stepFloat([w], 1 / 60, BIG_BOUNDS);
  assert.ok(w.angle <= 25 && w.angle >= -25, `angle clamped: ${w.angle}`);
  assert.ok(Math.abs(w.av) <= 12 + 1e-6, `av clamped: ${w.av}`);

  for (let i = 0; i < 180; i++) {
    stepFloat([w], 1 / 60, BIG_BOUNDS);
    assert.ok(w.angle <= 25 && w.angle >= -25, `angle stayed clamped: ${w.angle}`);
    assert.ok(Math.abs(w.av) <= 12 + 1e-6, `av stayed clamped: ${w.av}`);
  }
  assert.ok(Math.abs(w.angle) < 5, `angle should spring near 0, got ${w.angle}`);
}

// 8. stepLayout: critically damped spring settles within 0.5 px and speed < 2 px/s
{
  const bodies = [
    makeBody({ id: "s1", x: 10, y: 300, vx: 80, vy: -40, angle: 22, av: 10 }),
    makeBody({ id: "s2", x: 900, y: 50, vx: -50, vy: 60, angle: -18, av: -8 }),
    makeBody({ id: "extra", x: 999, y: 999, vx: 50, vy: 50 }),
  ];
  const slots = {
    s1: { x: 200, y: 200 },
    s2: { x: 320, y: 200 },
  };

  // dt = 0 checks current state
  assert.equal(stepLayout(bodies, slots, 0).settled, false);

  let settled = false;
  for (let i = 0; i < 120; i++) {
    const res = stepLayout(bodies, slots, 1 / 60);
    if (res.settled) {
      settled = true;
      break;
    }
  }

  assert.equal(settled, true, "stepLayout should settle within 2 seconds");
  assert.ok(Math.hypot(bodies[0].x - 200, bodies[0].y - 200) <= 0.5);
  assert.ok(Math.hypot(bodies[1].x - 320, bodies[1].y - 200) <= 0.5);
  assert.ok(Math.hypot(bodies[0].vx, bodies[0].vy) < 2);
  assert.ok(Math.hypot(bodies[1].vx, bodies[1].vy) < 2);
  assert.ok(Math.abs(bodies[0].angle) < 0.5);
  assert.ok(Math.abs(bodies[1].angle) < 0.5);

  // Pinned body away from slot prevents settling
  const pinnedFar = [makeBody({ id: "s1", x: 50, y: 50, pinned: true })];
  const resPinned = stepLayout(pinnedFar, { s1: { x: 200, y: 200 } }, 1 / 60);
  assert.equal(resPinned.settled, false);
  assert.equal(pinnedFar[0].x, 50);
}

console.log("All physics tests passed!");
