import assert from "node:assert/strict";
import test from "node:test";
import {
  TURN,
  castShadow,
  cornerTilt,
  creaseOpacity,
  easeTurnProgress,
  progressFromPointer,
  sliceTransforms,
  spineAngleDeg,
  stepSpring,
} from "./turnMath.ts";

test("spineAngleDeg spans 0 -> -180 forward and -180 -> 0 backward", () => {
  assert.equal(spineAngleDeg(0, 1), 0);
  assert.equal(spineAngleDeg(0.5, 1), -90);
  assert.equal(spineAngleDeg(1, 1), -180);

  assert.equal(spineAngleDeg(0, -1), -180);
  assert.equal(spineAngleDeg(0.5, -1), -90);
  assert.equal(spineAngleDeg(1, -1), 0);
});

test("sliceTransforms produces flat contiguous strips at p=0 and p=1 and bends mid-turn", () => {
  const w = 446;
  const n = TURN.SLICES;
  const sliceW = w / n;

  const flatRight = sliceTransforms(0, 1, w, n, "soft");
  assert.equal(flatRight.length, n);
  assert.ok(Math.abs(flatRight[0].x) < 1e-6);
  assert.ok(Math.abs(flatRight[n - 1].x - (n - 1) * sliceW) < 1e-4);
  assert.equal(flatRight[0].rotYDeg, 0);

  const flatLeft = sliceTransforms(1, 1, w, n, "soft");
  assert.ok(Math.abs(flatLeft[0].x) < 1e-6);
  assert.ok(Math.abs(flatLeft[n - 1].x + (n - 1) * sliceW) < 1e-4);
  assert.equal(flatLeft[0].rotYDeg, -180);

  const midSoft = sliceTransforms(0.5, 1, w, n, "soft");
  const midHard = sliceTransforms(0.5, 1, w, n, "hard");
  assert.ok(midSoft[n - 1].rotYDeg > -90);
  assert.ok(midSoft[0].z >= w * 0.139);
  assert.ok(Math.abs(midHard[n - 1].rotYDeg - -90) <= 3.05);
});

test("castShadow and creaseOpacity behave symmetrically and track free edge", () => {
  const w = 446;
  assert.equal(castShadow(0, 1, w).opacity, 0);
  assert.equal(castShadow(1, 1, w).opacity, 0);
  const mid = castShadow(0.5, 1, w);
  assert.ok(mid.opacity > 0.45 && mid.opacity <= TURN.SHADOW_MAX);
  assert.ok(Math.abs(mid.edgeX) < 1e-3);

  assert.equal(creaseOpacity(0), 0.3);
  assert.ok(creaseOpacity(0.5) < creaseOpacity(0));
});

test("progressFromPointer maps acos geometry cleanly in both directions", () => {
  const w = 400;
  const spineX = 500;
  assert.ok(Math.abs(progressFromPointer(900, spineX, w, 1) - 0) < 1e-4);
  assert.ok(Math.abs(progressFromPointer(500, spineX, w, 1) - 0.5) < 1e-4);
  assert.ok(Math.abs(progressFromPointer(100, spineX, w, 1) - 1) < 1e-4);

  assert.ok(Math.abs(progressFromPointer(100, spineX, w, -1) - 0) < 1e-4);
  assert.ok(Math.abs(progressFromPointer(500, spineX, w, -1) - 0.5) < 1e-4);
  assert.ok(Math.abs(progressFromPointer(900, spineX, w, -1) - 1) < 1e-4);
});

test("cornerTilt, easeTurnProgress, and critically damped stepSpring converge", () => {
  assert.equal(easeTurnProgress(0), 0);
  assert.equal(easeTurnProgress(1), 1);

  const top = cornerTilt(10, 600);
  const bottom = cornerTilt(590, 600);
  assert.ok(top.rotZDeg > 0 && bottom.rotZDeg < 0);
  assert.ok(top.extraBendDeg > 3);

  let s = { p: 0.45, v: 1.2, done: false };
  for (let i = 0; i < 80 && !s.done; i++) {
    s = stepSpring({ p: s.p, v: s.v }, 1, 16);
    assert.ok(s.p >= 0 && s.p <= 1);
  }
  assert.equal(s.p, 1);
  assert.equal(s.done, true);
});
