/**
 * Pure 3D page-bend & hinge-chain math (FIX PASS 2 Contract).
 * Zero DOM dependencies — shared single source of truth for TurningLeaf, BookLighting, gestures, and tests.
 */

export const TURN = {
  SLICES: 14,
  SLICES_LOW: 10,
  PERSPECTIVE_W: 4.4,
  LIFT_W: 0.14,
  BEND_DEG: 22,
  BEND_POWER: 1.6,
  SAG_DEG: 2.5,
  SHADE_MIN: 0.42,
  SHADOW_MAX: 0.5,
  SPEC_OPACITY: 0.12,
  CORNER_R: 30,
  DURATION_MS: 900,
  DURATION_MIN: 350,
  DURATION_MAX: 1100,
  COMMIT_P: 0.4,
  FLICK_V: 0.9,
  DRAG_START_PX: 6,
  PEEL_ZONE: 0.14,
  PEEL_P: 0.05,
  SETTLE_MS: 160,
} as const;

export type Dir = 1 | -1; // 1 = forward (right -> left), -1 = backward (left -> right)

export type SliceTx = {
  x: number;
  z: number;
  rotYDeg: number;
  rotXDeg: number;
  shade: number;
  spec: number;
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

/**
 * Spine rotation angle in degrees:
 * - Forward (`dir = 1`): 0 -> -180 as `p` goes 0 -> 1
 * - Backward (`dir = -1`): -180 -> 0 as `p` goes 0 -> 1
 */
export function spineAngleDeg(p: number, dir: Dir): number {
  const cp = clamp(p, 0, 1);
  const deg = dir === 1 ? -180 * cp : -180 * (1 - cp);
  return deg === 0 ? 0 : deg;
}

/**
 * Cubic-bezier (.45, 0, .2, 1) progress easing approximation via Newton solve.
 */
export function easeTurnProgress(t: number): number {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  const cx = 0.45;
  const bx = 0.2;
  // Solve B_x(u) = x via 5 Newton-Raphson iterations:
  // B_x(u) = 3(1-u)^2 u * 0.45 + 3(1-u) u^2 * 0.2 + u^3
  let u = x;
  for (let i = 0; i < 6; i++) {
    const inv = 1 - u;
    const xEst = 3 * inv * inv * u * cx + 3 * inv * u * u * bx + u * u * u;
    const dx =
      3 * inv * inv * cx +
      6 * inv * u * (bx - cx) +
      3 * u * u * (1 - bx);
    if (Math.abs(dx) < 1e-6) break;
    u = clamp(u - (xEst - x) / dx, 0, 1);
  }
  const inv = 1 - u;
  // y control points: (0, 1) -> B_y(u) = 3(1-u)u^2 + u^3 = u^2 * (3 - 2u) since p1y=0, p2y=1
  return clamp(3 * inv * u * u + u * u * u, 0, 1);
}

const DEG_TO_RAD = Math.PI / 180;

function r4(v: number): number {
  const rounded = Math.round(v * 10000) / 10000;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Allocation-free slice hinge-chain writer. Reuses existing `SliceTx` slots in `out`
 * (allocating only when a slot is uninitialized) and returns the number of slices written.
 * When `count <= 2` or `cornerExtra?.rigid` is true, renders a flat rigid leaf with zero curl bend.
 */
export function sliceTransformsInto(
  p: number,
  dir: Dir,
  pageW: number,
  n: number,
  density: "soft" | "hard",
  out: SliceTx[],
  cornerExtra?: { extraBendDeg?: number; sagSign?: number; rigid?: boolean },
): number {
  const cp = clamp(p, 0, 1);
  const count = Math.max(1, Math.round(n));
  const sliceW = pageW / count;
  const baseDeg = spineAngleDeg(cp, dir);
  const sinPiP = Math.sin(Math.PI * cp);
  const isRigid = Boolean(cornerExtra?.rigid) || count <= 2;

  // Soft pages bend up to TURN.BEND_DEG * sin(pi*p)^0.9 trailing spine motion;
  // Hard leaves (front/back leather board) bend <= 3 degrees;
  // Rigid mode (n <= 2 or rigid: true) stays strictly flat.
  const maxBend = isRigid
    ? 0
    : density === "hard"
      ? 3 * Math.pow(sinPiP, 0.9)
      : (TURN.BEND_DEG + (cornerExtra?.extraBendDeg ?? 0)) *
        Math.pow(sinPiP, 0.9);

  // Lift along +Z toward viewer up to LIFT_W * pageW mid-turn
  const liftZ =
    (density === "hard" ? TURN.LIFT_W * 1.15 : TURN.LIFT_W) * pageW * sinPiP;

  // Directional light vector top-left-front normalized: (-0.42, -0.35, 0.84)
  const lx = -0.42;
  const ly = -0.35;
  const lz = 0.84;

  let curX = 0;
  let curZ = liftZ;

  for (let i = 0; i < count; i++) {
    const sMid = (i + 0.5) / count;
    // Trailing direction: forward motion reduces magnitude of negative angle (+bend);
    // backward motion trails toward -180 (-bend).
    const bendOffset =
      maxBend === 0 ? 0 : dir * maxBend * Math.pow(sMid, TURN.BEND_POWER);
    const rotYDeg = baseDeg + bendOffset;
    const radY = rotYDeg * DEG_TO_RAD;

    // Keep sibling strip rotXDeg colinear (0) so adjacent strip vertical edges stay seamlessly
    // joined with zero staircase artifacts; holistic sag/tilt is applied to the preserve-3d sheet.
    const rotXDeg = 0;

    // Slice surface normal: front face normal starts as (0, 0, +1), rotated by rotYDeg around +Y:
    // nx = -sin(radY), nz = cos(radY) in CSS (+Y down) coordinates
    const absAngleDeg = Math.abs(rotYDeg);
    const showingBack = absAngleDeg > 90;
    const cosY = Math.cos(radY);
    const sinY = Math.sin(radY);
    const nx = showingBack ? sinY : -sinY;
    const nz = showingBack ? -cosY : cosY;
    const cosL = Math.max(0, nx * lx + -0.05 * ly + nz * lz);
    const shade = TURN.SHADE_MIN + (1 - TURN.SHADE_MIN) * cosL;

    // Specular sweep peak near 25-35 degrees (either from 0 or from 180)
    const distFrom30 = Math.min(
      Math.abs(absAngleDeg - 30),
      Math.abs(absAngleDeg - 150),
    );
    const spec =
      distFrom30 < 22 && sinPiP > 0.04
        ? TURN.SPEC_OPACITY * (1 - distFrom30 / 22)
        : 0;

    let slot = out[i];
    if (!slot) {
      slot = { x: curX, z: curZ, rotYDeg, rotXDeg, shade, spec };
      out[i] = slot;
    } else {
      slot.x = curX;
      slot.z = curZ;
      slot.rotYDeg = rotYDeg;
      slot.rotXDeg = rotXDeg;
      slot.shade = shade;
      slot.spec = spec;
    }

    // Integrate next slice origin along current slice tangent vector:
    // Point (sliceW, 0, 0) rotated by rotateY(radY) -> (sliceW*cos(radY), -sliceW*sin(radY))
    curX += sliceW * cosY;
    curZ -= sliceW * sinY;
  }

  return count;
}

/**
 * Integrates the slice hinge chain from spine (`x = 0`) to free edge (`s = 1`)
 * into absolute sibling transforms (no nested DOM rotations, zero cumulative blur).
 */
export function sliceTransforms(
  p: number,
  dir: Dir,
  pageW: number,
  n: number,
  density: "soft" | "hard",
  cornerExtra?: { extraBendDeg?: number; sagSign?: number; rigid?: boolean },
): SliceTx[] {
  const count = Math.max(1, Math.round(n));
  const out: SliceTx[] = new Array(count);
  sliceTransformsInto(p, dir, pageW, count, density, out, cornerExtra);
  return out;
}

/**
 * Computes a CSS column-major `matrix3d(...)` string for
 * `T(x, 0, z) * Rz(rotZDeg) * Ry(rotYDeg) * Rx(rotXDeg)`.
 */
export function sliceMatrix3d(
  tx: Pick<SliceTx, "x" | "z" | "rotYDeg" | "rotXDeg">,
  rotZDeg = 0,
): string {
  const x = r4(tx.x);
  const z = r4(tx.z);
  const ry = tx.rotYDeg * DEG_TO_RAD;
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);

  if (tx.rotXDeg === 0 && rotZDeg === 0) {
    const r00 = r4(cy);
    const r20 = r4(-sy);
    const r02 = r4(sy);
    const r22 = r4(cy);
    return `matrix3d(${r00},0,${r20},0,0,1,0,0,${r02},0,${r22},0,${x},0,${z},1)`;
  }

  const rx = tx.rotXDeg * DEG_TO_RAD;
  const rz = rotZDeg * DEG_TO_RAD;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const r00 = r4(cz * cy);
  const r10 = r4(sz * cy);
  const r20 = r4(-sy);

  const r01 = r4(cz * sy * sx - sz * cx);
  const r11 = r4(sz * sy * sx + cz * cx);
  const r21 = r4(cy * sx);

  const r02 = r4(cz * sy * cx + sz * sx);
  const r12 = r4(sz * sy * cx - cz * sx);
  const r22 = r4(cy * cx);

  return `matrix3d(${r00},${r10},${r20},0,${r01},${r11},${r21},0,${r02},${r12},${r22},0,${x},0,${z},1)`;
}

/**
 * Cast shadow on the static page underneath the turning leaf.
 * Tracks the leaf's projected free edge and peaks near 60-100 degrees.
 */
export function castShadow(
  p: number,
  dir: Dir,
  pageW: number,
): { edgeX: number; width: number; opacity: number } {
  const cp = clamp(p, 0, 1);
  const absDeg = Math.abs(spineAngleDeg(cp, dir));
  const rad = (absDeg * Math.PI) / 180;
  // Projected horizontal position relative to spine: +pageW on right -> -pageW on left
  const edgeX = pageW * Math.cos(rad);
  // Asymmetric curve peaking near 75-95 degrees and strictly 0 at p=0 and p=1
  const bell = Math.sin(Math.PI * Math.pow(cp, 0.92));
  const opacity = cp <= 0.001 || cp >= 0.999 ? 0 : TURN.SHADOW_MAX * Math.max(0, bell);
  const width = Math.max(24, pageW * (0.28 + 0.42 * bell));
  return { edgeX, width, opacity };
}

/**
 * Darker spine crease shadow on both static pages, strongest at rest (p=0 / p=1)
 * and slightly softer while the leaf is airborne mid-turn.
 */
export function creaseOpacity(p: number): number {
  const cp = clamp(p, 0, 1);
  return 0.3 - 0.1 * Math.sin(Math.PI * cp);
}

/**
 * Geometric acos mapping so the grabbed free edge tracks pointerX across [-pageW, +pageW].
 */
export function progressFromPointer(
  pointerX: number,
  spineX: number,
  pageW: number,
  dir: Dir,
): number {
  if (pageW <= 0) return 0;
  const ratio = clamp((pointerX - spineX) / pageW, -1, 1);
  const pForward = Math.acos(ratio) / Math.PI;
  return clamp(dir === 1 ? pForward : 1 - pForward, 0, 1);
}

/**
 * Corner curl offsets when grabbing near top or bottom edges of a page.
 */
export function cornerTilt(
  pointerY: number,
  pageH: number,
): { rotZDeg: number; extraBendDeg: number } {
  if (pageH <= 0) return { rotZDeg: 0, extraBendDeg: 0 };
  const norm = clamp(pointerY / pageH, 0, 1) * 2 - 1; // -1 top .. +1 bottom
  const edgeFactor = Math.max(0, (Math.abs(norm) - 0.25) / 0.75);
  return {
    rotZDeg: Number((-norm * edgeFactor * 3.5).toFixed(2)),
    extraBendDeg: Number((edgeFactor * 6).toFixed(2)),
  };
}

/**
 * Critically damped spring integrator preserving release velocity cleanly without overshoot bounce.
 */
export function stepSpring(
  state: { p: number; v: number },
  target: 0 | 1,
  dtMs: number,
): { p: number; v: number; done: boolean } {
  const omega = 13.5; // settles ~400-550ms cleanly with zero overshoot
  const totalSec = clamp(dtMs, 0, 100) / 1000;
  const steps = Math.max(1, Math.ceil(totalSec / 0.008));
  const dt = totalSec / steps;

  let p = state.p;
  let v = state.v;

  for (let i = 0; i < steps; i++) {
    const x = p - target;
    const acc = -omega * omega * x - 2 * omega * v;
    v += acc * dt;
    p += v * dt;
  }

  p = clamp(p, 0, 1);
  const done = Math.abs(p - target) < 0.002 && Math.abs(v) < 0.015;
  if (done) {
    return { p: target, v: 0, done: true };
  }
  return { p, v, done: false };
}
