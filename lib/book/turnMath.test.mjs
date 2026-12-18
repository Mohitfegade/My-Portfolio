import assert from "node:assert/strict";
import test from "node:test";
import {
  TURN,
  castShadow,
  cornerTilt,
  creaseOpacity,
  easeTurnProgress,
  progressFromPointer,
  sliceMatrix3d,
  sliceTransforms,
  sliceTransformsInto,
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

test("TURN slice counts are 14 (high) and 10 (low)", () => {
  assert.equal(TURN.SLICES, 14);
  assert.equal(TURN.SLICES_LOW, 10);
});

test("sliceTransformsInto matches sliceTransforms, reuses slots, and supports rigid mode", () => {
  const w = 446;
  const n = TURN.SLICES;
  const pool = [];

  const count1 = sliceTransformsInto(0.35, 1, w, n, "soft", pool, {
    extraBendDeg: 4,
  });
  assert.equal(count1, n);
  const expected1 = sliceTransforms(0.35, 1, w, n, "soft", {
    extraBendDeg: 4,
  });
  assert.deepEqual(pool.slice(0, count1), expected1);

  const slotRefs = pool.map((slot) => slot);
  const count2 = sliceTransformsInto(0.65, -1, w, n, "hard", pool);
  assert.equal(count2, n);
  const expected2 = sliceTransforms(0.65, -1, w, n, "hard");
  assert.deepEqual(pool.slice(0, count2), expected2);
  for (let i = 0; i < count2; i++) {
    assert.equal(pool[i], slotRefs[i]);
  }

  // Rigid/flat mode for n <= 2 and explicit rigid flag
  const rigidPool = [];
  const rigidCount = sliceTransformsInto(0.5, 1, w, 2, "soft", rigidPool);
  assert.equal(rigidCount, 2);
  assert.equal(rigidPool[0].rotYDeg, -90);
  assert.equal(rigidPool[1].rotYDeg, -90);

  const explicitRigid = sliceTransforms(0.5, 1, w, n, "soft", { rigid: true });
  for (const tx of explicitRigid) {
    assert.equal(tx.rotYDeg, -90);
  }
});

test("sliceMatrix3d outputs identity at p=0 and expected T*Ry and T*Rz*Ry*Rx matrices", () => {
  const w = 446;
  const flatTxs = sliceTransforms(0, 1, w, TURN.SLICES, "soft");
  assert.equal(
    sliceMatrix3d(flatTxs[0]),
    "matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)",
  );

  const midTxs = sliceTransforms(0.5, 1, w, TURN.SLICES, "soft");
  for (const tx of midTxs) {
    const str = sliceMatrix3d(tx);
    assert.ok(str.startsWith("matrix3d(") && str.endsWith(")"));
    const nums = str.slice(9, -1).split(",").map(Number);
    assert.equal(nums.length, 16);
    assert.ok(nums.every((v) => Number.isFinite(v)));

    const radY = (tx.rotYDeg * Math.PI) / 180;
    const cy = Math.cos(radY);
    const sy = Math.sin(radY);
    assert.ok(Math.abs(nums[0] - cy) <= 1e-4);
    assert.equal(nums[1], 0);
    assert.ok(Math.abs(nums[2] - -sy) <= 1e-4);
    assert.equal(nums[3], 0);
    assert.equal(nums[5], 1);
    assert.ok(Math.abs(nums[8] - sy) <= 1e-4);
    assert.ok(Math.abs(nums[10] - cy) <= 1e-4);
    assert.ok(Math.abs(nums[12] - tx.x) <= 1e-4);
    assert.equal(nums[13], 0);
    assert.ok(Math.abs(nums[14] - tx.z) <= 1e-4);
    assert.equal(nums[15], 1);
  }

  // Combined T(12, 0, -34) * Rz(30) * Ry(-60) * Rx(15)
  const combined = sliceMatrix3d(
    { x: 12, z: -34, rotYDeg: -60, rotXDeg: 15 },
    30,
  );
  const cNums = combined.slice(9, -1).split(",").map(Number);
  assert.equal(cNums.length, 16);
  const rx = (15 * Math.PI) / 180;
  const ry = (-60 * Math.PI) / 180;
  const rz = (30 * Math.PI) / 180;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  assert.ok(Math.abs(cNums[0] - cz * cy) <= 1e-4);
  assert.ok(Math.abs(cNums[1] - sz * cy) <= 1e-4);
  assert.ok(Math.abs(cNums[2] - -sy) <= 1e-4);
  assert.ok(Math.abs(cNums[4] - (cz * sy * sx - sz * cx)) <= 1e-4);
  assert.ok(Math.abs(cNums[5] - (sz * sy * sx + cz * cx)) <= 1e-4);
  assert.ok(Math.abs(cNums[6] - cy * sx) <= 1e-4);
  assert.ok(Math.abs(cNums[8] - (cz * sy * cx + sz * sx)) <= 1e-4);
  assert.ok(Math.abs(cNums[9] - (sz * sy * cx - cz * sx)) <= 1e-4);
  assert.ok(Math.abs(cNums[10] - cy * cx) <= 1e-4);
  assert.equal(cNums[12], 12);
  assert.equal(cNums[14], -34);
});
