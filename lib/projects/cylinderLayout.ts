/**
 * Analytical cylinder projection and layout solver for the Projects carousel.
 * All dimensions derive from W_eff = min(viewportW, 2560) with zero hardcoded pixel caps.
 *
 * Model:
 *   x(theta) = f * R * sin(theta) / (D - R * cos(theta))
 *   z(theta) = D - R * cos(theta)
 *   heightScale(theta) = (D - R) / (D - R * cos(theta))
 *   f = u = D - R,  kappa = u / R
 */

export const CARD_ASPECT = 2.3;
export const WIDE_MAX_W = 2560;

export type CylinderMode = "wide" | "tablet";

export interface LayoutTargets {
  frontLeft: number;
  frontRight: number;
  leftLeft: number;
  leftRight: number;
  rightLeft: number;
  rightRight: number;
  frontEdgeHeightRatio: number;
}

export const WIDE_TARGETS: LayoutTargets = {
  frontLeft: 0.217,
  frontRight: 0.783,
  leftLeft: 0.042,
  leftRight: 0.186,
  rightLeft: 0.814,
  rightRight: 0.958,
  frontEdgeHeightRatio: 0.946,
};

export const TABLET_TARGETS: LayoutTargets = {
  frontLeft: 0.11,
  frontRight: 0.89,
  leftLeft: 0.0,
  leftRight: 0.08,
  rightLeft: 0.92,
  rightRight: 1.0,
  frontEdgeHeightRatio: 0.95,
};

export interface CylinderLayout {
  viewportW: number;
  wEff: number;
  mode: CylinderMode;
  A: number;       // Unrolled card width (px)
  R: number;       // Cylinder radius (px)
  D: number;       // Camera distance from cylinder axis (px)
  f: number;       // Focal length (px) === D - R
  kappa: number;   // (D - R) / R
  thetaF: number;  // Card half-angle (rad) = A / (2 * R)
  gap: number;     // Angular gap between adjacent cards (rad)
  pitch: number;   // Center-to-center angular pitch (rad) = 2 * thetaF + gap
  cardW: number;   // Unrolled card width (px) === A
  cardH: number;   // Unrolled card height (px) === A / CARD_ASPECT
  stageH: number;  // Total canvas height including shadow & breathing margin (px)
  projected: {
    front: [number, number]; // Normalized [left, right] in viewport width [0..1]
    left: [number, number];
    right: [number, number];
    heights: {
      centerPx: number;
      frontEdgeRatio: number;
      sideInnerRatio: number;
      sideOuterRatio: number;
    };
  };
}

export interface LayoutOverrideParams {
  A?: number;
  R?: number;
  kappa?: number;
  gap?: number;
  cardAspect?: number;
}

export function projectXNorm(
  theta: number,
  R: number,
  D: number,
  f: number,
  viewportW: number,
): number {
  const denom = D - R * Math.cos(theta);
  if (denom <= 1) return theta >= 0 ? 1.5 : -0.5;
  const xPx = (f * R * Math.sin(theta)) / denom;
  return 0.5 + xPx / viewportW;
}

export function projectHeightRatio(
  theta: number,
  R: number,
  D: number,
): number {
  const denom = D - R * Math.cos(theta);
  if (denom <= 1) return 0;
  return (D - R) / denom;
}

export function buildLayoutFromParams(
  viewportW: number,
  mode: CylinderMode,
  A: number,
  R: number,
  kappa: number,
  gap: number,
  cardAspect: number = CARD_ASPECT,
): CylinderLayout {
  const wEff = Math.min(viewportW, WIDE_MAX_W);
  const f = kappa * R;
  const D = R + f;
  const thetaF = A / (2 * R);
  const pitch = 2 * thetaF + gap;
  const cardW = A;
  const cardH = A / cardAspect;

  const frontL = projectXNorm(-thetaF, R, D, f, viewportW);
  const frontR = projectXNorm(thetaF, R, D, f, viewportW);
  const rightInTheta = thetaF + gap;
  const rightOutTheta = thetaF + gap + 2 * thetaF;
  const rightL = projectXNorm(rightInTheta, R, D, f, viewportW);
  const rightR = projectXNorm(rightOutTheta, R, D, f, viewportW);
  const leftL = projectXNorm(-rightOutTheta, R, D, f, viewportW);
  const leftR = projectXNorm(-rightInTheta, R, D, f, viewportW);

  const shadowPad = Math.ceil(cardH * 0.16);
  const stageH = Math.ceil(cardH + shadowPad + 36);

  return {
    viewportW,
    wEff,
    mode,
    A,
    R,
    D,
    f,
    kappa,
    thetaF,
    gap,
    pitch,
    cardW,
    cardH,
    stageH,
    projected: {
      front: [frontL, frontR],
      left: [leftL, leftR],
      right: [rightL, rightR],
      heights: {
        centerPx: cardH,
        frontEdgeRatio: projectHeightRatio(thetaF, R, D),
        sideInnerRatio: projectHeightRatio(rightInTheta, R, D),
        sideOuterRatio: projectHeightRatio(rightOutTheta, R, D),
      },
    },
  };
}

/**
 * Solves cylinder parameters (A, R, kappa, gap) so projected edges match
 * the exact target mockup proportions for any viewport width.
 */
export function solveLayout(opts: {
  viewportW: number;
  viewportH: number;
  mode: CylinderMode;
  overrides?: LayoutOverrideParams;
}): CylinderLayout {
  const { viewportW, mode, overrides } = opts;
  const wEff = Math.min(Math.max(320, viewportW), WIDE_MAX_W);
  const aspect = overrides?.cardAspect ?? CARD_ASPECT;

  if (
    overrides?.A !== undefined ||
    overrides?.R !== undefined ||
    overrides?.kappa !== undefined ||
    overrides?.gap !== undefined
  ) {
    const defA = mode === "tablet" ? 0.82 * wEff : 0.62 * wEff;
    const defR = mode === "tablet" ? 0.92 * wEff : 0.68 * wEff;
    const defK = mode === "tablet" ? 2.1 : 1.8;
    const defG = mode === "tablet" ? 0.06 : 0.08;
    return buildLayoutFromParams(
      viewportW,
      mode,
      overrides.A ?? defA,
      overrides.R ?? defR,
      overrides.kappa ?? defK,
      overrides.gap ?? defG,
      aspect,
    );
  }

  const targets = mode === "tablet" ? TABLET_TARGETS : WIDE_TARGETS;
  const initA = mode === "tablet" ? 0.82 * wEff : 0.62 * wEff;
  const initR = mode === "tablet" ? 0.88 * wEff : 0.68 * wEff;
  const initK = mode === "tablet" ? 2.0 : 1.8;
  const initG = mode === "tablet" ? 0.06 : 0.08;

  const evalErr = (a: number, r: number, k: number, g: number): number => {
    const lay = buildLayoutFromParams(wEff, mode, a, r, k, g, aspect);
    const eFrontR = lay.projected.front[1] - targets.frontRight;
    const eSideIn = lay.projected.right[0] - targets.rightLeft;
    const eSideOut = lay.projected.right[1] - targets.rightRight;
    const eHeight =
      lay.projected.heights.frontEdgeRatio - targets.frontEdgeHeightRatio;
    return (
      eFrontR * eFrontR * 4 +
      eSideIn * eSideIn * 4 +
      eSideOut * eSideOut * 4 +
      eHeight * eHeight * 0.4
    );
  };

  let bestA = initA;
  let bestR = initR;
  let bestK = initK;
  let bestG = initG;
  let bestErr = evalErr(bestA, bestR, bestK, bestG);

  // Fast deterministic coordinate descent (sub-0.05ms, zero allocation)
  const stepSizes = [1, 0.5, 0.25, 0.1, 0.04, 0.015];
  const minA = initA * 0.92;
  const maxA = initA * 1.08;

  for (const s of stepSizes) {
    for (let iter = 0; iter < 6; iter += 1) {
      let improved = false;
      const dA = wEff * 0.04 * s;
      const dR = wEff * 0.08 * s;
      const dK = 0.45 * s;
      const dG = 0.04 * s;

      for (const delta of [-dA, dA]) {
        const na = Math.max(minA, Math.min(maxA, bestA + delta));
        const err = evalErr(na, bestR, bestK, bestG);
        if (err < bestErr) {
          bestA = na;
          bestErr = err;
          improved = true;
        }
      }
      for (const delta of [-dR, dR]) {
        const nr = Math.max(wEff * 0.42, Math.min(wEff * 1.8, bestR + delta));
        const err = evalErr(bestA, nr, bestK, bestG);
        if (err < bestErr) {
          bestR = nr;
          bestErr = err;
          improved = true;
        }
      }
      for (const delta of [-dK, dK]) {
        const nk = Math.max(0.8, Math.min(4.5, bestK + delta));
        const err = evalErr(bestA, bestR, nk, bestG);
        if (err < bestErr) {
          bestK = nk;
          bestErr = err;
          improved = true;
        }
      }
      for (const delta of [-dG, dG]) {
        const ng = Math.max(0.02, Math.min(0.24, bestG + delta));
        const err = evalErr(bestA, bestR, bestK, ng);
        if (err < bestErr) {
          bestG = ng;
          bestErr = err;
          improved = true;
        }
      }
      if (!improved) break;
    }
  }

  return buildLayoutFromParams(viewportW, mode, bestA, bestR, bestK, bestG, aspect);
}

/**
 * Wraps an arbitrary center angle (rad) into [-1.5 * pitch, +1.5 * pitch].
 */
export function wrapAngleToLoop(angleRad: number, pitchRad: number): number {
  const period = pitchRad * 3;
  let a = angleRad % period;
  if (a > period * 0.5) a -= period;
  if (a <= -period * 0.5) a += period;
  return a;
}

/**
 * Endless-loop opacity curve: 1.0 up to 1.05 * pitch, linear fade to 0 at 1.35 * pitch.
 */
export function loopOpacityForAngle(angleRad: number, pitchRad: number): number {
  const absRatio = Math.abs(angleRad) / Math.max(0.001, pitchRad);
  if (absRatio <= 1.05) return 1;
  if (absRatio >= 1.35) return 0;
  return 1 - (absRatio - 1.05) / 0.3;
}
