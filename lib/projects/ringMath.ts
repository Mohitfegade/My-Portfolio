/**
 * Pure 3D cylinder (ring) carousel math — zero DOM access, fully deterministic.
 */

export const RING_PERSPECTIVE = 920;
export const RING_RADIUS_FACTOR_DESKTOP = 0.72;
export const RING_RADIUS_FACTOR_TABLET = 0.68;
export const RING_BILLBOARD = 0;
export const RING_CARD_ARC_DEG = 112;
export const RING_CURVE_SLICES = 22;
export const RING_STEP_DEG = 120;
export const RING_DIM_MAX = 0.32;
export const RING_DRAG_DEG_PER_PX = 0.2;
export const RING_DRAG_CLICK_THRESHOLD_PX = 6;
export const RING_INTRO_START_DEG = -240;

export interface CardRingTransform {
  thetaDeg: number;
  x: number;
  z: number;
  rotateYDeg: number;
  dimOpacity: number;
  zIndex: number;
  cosTheta: number;
}

const DEG_TO_RAD = Math.PI / 180;

/**
 * Normalizes any angle in degrees into (-180, 180].
 */
export function normalizeAngleDeg(deg: number): number {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a;
}

/**
 * Computes the 3D cylinder placement for card `index` out of `count` cards.
 */
export function computeCardTransform(
  index: number,
  count: number,
  ringAngleDeg: number,
  cardWidthPx: number,
  radiusFactor: number = RING_RADIUS_FACTOR_DESKTOP,
  billboard: number = RING_BILLBOARD,
  dimMax: number = RING_DIM_MAX,
): CardRingTransform {
  const step = count > 0 ? 360 / count : RING_STEP_DEG;
  const thetaDeg = normalizeAngleDeg(index * step + ringAngleDeg);
  const thetaRad = thetaDeg * DEG_TO_RAD;

  const radius = Math.max(1, radiusFactor * cardWidthPx);
  const sinTheta = Math.sin(thetaRad);
  const cosTheta = Math.cos(thetaRad);

  const x = radius * sinTheta;
  const z = radius * cosTheta - radius;
  const rotateYDeg = thetaDeg * (1 - billboard);
  const dimOpacity = dimMax * (1 - (cosTheta + 1) * 0.5);
  const zIndex = Math.round((cosTheta + 1) * 50);

  return {
    thetaDeg,
    x,
    z,
    rotateYDeg,
    dimOpacity,
    zIndex,
    cosTheta,
  };
}

/**
 * Snaps an arbitrary ring angle to the nearest slot multiple (`360 / count`).
 */
export function snapAngleToStep(angleDeg: number, count: number): number {
  const step = count > 0 ? 360 / count : RING_STEP_DEG;
  return Math.round(angleDeg / step) * step;
}

/**
 * Returns the 0-based active front card index corresponding to `ringAngleDeg`.
 */
export function frontIndexFromAngle(angleDeg: number, count: number): number {
  if (count <= 0) return 0;
  const step = 360 / count;
  const raw = Math.round(-angleDeg / step);
  return ((raw % count) + count) % count;
}

/**
 * Computes the shortest target ring angle that brings `targetIndex` to the front.
 */
export function targetAngleForIndex(
  currentAngleDeg: number,
  targetIndex: number,
  count: number,
): number {
  if (count <= 0) return 0;
  const step = 360 / count;
  const desiredMod = (-targetIndex * step) % 360;
  const currentMod = currentAngleDeg % 360;
  let delta = normalizeAngleDeg(desiredMod - currentMod);
  // Avoid floating-point drift off exact multiples of `step`
  delta = Math.round(delta / step) * step;
  return currentAngleDeg + delta;
}
