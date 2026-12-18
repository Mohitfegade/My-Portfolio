export const MEDIA_QUERIES = {
  FINE_POINTER: "(hover: hover) and (pointer: fine)",
  REDUCED_MOTION: "(prefers-reduced-motion: reduce)",
  NO_REDUCED_MOTION: "(prefers-reduced-motion: no-preference)",
  MAGNETIC_ACTIVE:
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
} as const;

function matchesMediaQuery(query: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }

  return Boolean(window.matchMedia(query)?.matches);
}

/** Returns true when the primary input supports hover with a fine pointer. */
export function isFinePointer(): boolean {
  return matchesMediaQuery(MEDIA_QUERIES.FINE_POINTER);
}

/** Returns true when the user prefers reduced motion. */
export function prefersReducedMotion(): boolean {
  return matchesMediaQuery(MEDIA_QUERIES.REDUCED_MOTION);
}

/** Returns true when fine pointer hover is available and reduced motion is off. */
export function canUseMagnetic(): boolean {
  return matchesMediaQuery(MEDIA_QUERIES.MAGNETIC_ACTIVE);
}
