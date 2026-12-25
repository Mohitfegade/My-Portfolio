/**
 * Shared cover transform math used by BOTH the <video> styling and the
 * WebGL water-ripple fragment shader so frames align to the pixel.
 */

export interface CoverTransform {
  /** Multiplier to map viewport UV [0..1] into source texture UV span. */
  scale: [number, number];
  /** Offset added after scaling viewport UV so the source stays centered. */
  offset: [number, number];
}

/**
 * Matches CSS `object-fit: cover; object-position: center center`.
 *
 * Given viewport UV `uv` in [0..1]:
 *   sourceUV = uv * scale + offset
 */
export function coverTransform(
  videoW: number,
  videoH: number,
  viewW: number,
  viewH: number,
): CoverTransform {
  if (videoW <= 0 || videoH <= 0 || viewW <= 0 || viewH <= 0) {
    return { scale: [1, 1], offset: [0, 0] };
  }

  const srcAspect = videoW / videoH;
  const viewAspect = viewW / viewH;

  let sx = 1;
  let sy = 1;

  if (viewAspect > srcAspect) {
    // Viewport is wider than source: fit width, crop top/bottom
    sy = srcAspect / viewAspect;
  } else if (viewAspect < srcAspect) {
    // Viewport is taller than source: fit height, crop left/right
    sx = viewAspect / srcAspect;
  }

  return {
    scale: [sx, sy],
    offset: [(1 - sx) * 0.5, (1 - sy) * 0.5],
  };
}

/**
 * Returns true when viewport and source aspect ratios are within relative tolerance.
 */
export function aspectMatch(
  videoW: number,
  videoH: number,
  viewW: number,
  viewH: number,
  tol: number,
): boolean {
  if (videoW <= 0 || videoH <= 0 || viewW <= 0 || viewH <= 0) {
    return false;
  }
  const srcAspect = videoW / videoH;
  const viewAspect = viewW / viewH;
  const relDiff = Math.abs(viewAspect - srcAspect) / srcAspect;
  return relDiff <= tol;
}
