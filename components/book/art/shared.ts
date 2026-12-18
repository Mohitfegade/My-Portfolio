/**
 * Deterministic utilities and SVG ink-texture helpers for passport stamps and stickers.
 * No Math.random() is used anywhere so SSR and client hydration match 100%.
 */

export type InkIntensity = "subtle" | "medium" | "rough";

export interface InkTurbulenceSpec {
  baseFrequency: string;
  numOctaves: number;
  seed: number;
  scale: number;
}

/**
 * Computes a deterministic unsigned 32-bit FNV-1a hash from an arbitrary string seed.
 */
export function hashSeed(seed: string): number {
  const input = seed.length > 0 ? seed : "legacy-passport";
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Returns a deterministic floating-point number in [0, 1) derived from a seed string.
 */
export function seededUnit(seed: string): number {
  return hashSeed(seed) / 0x100000000;
}

/**
 * Computes a deterministic rotation angle in [-maxDeg, +maxDeg], rounded to 2 decimals.
 */
export function seededRotation(seed: string, maxDeg = 6): number {
  if (maxDeg <= 0 || !Number.isFinite(maxDeg)) {
    return 0;
  }
  const unit = seededUnit(`${seed}::rot`);
  const raw = (unit * 2 - 1) * maxDeg;
  return Math.round(raw * 100) / 100;
}

/**
 * Resolves either an explicit rotation override or a deterministic seeded rotation.
 */
export function resolveRotation(
  seed: string,
  maxDeg = 6,
  explicitRotate?: number,
): number {
  if (typeof explicitRotate === "number" && Number.isFinite(explicitRotate)) {
    return Math.round(explicitRotate * 100) / 100;
  }
  return seededRotation(seed, maxDeg);
}

/**
 * Sanitizes a string for safe usage inside SVG id="..." and url(#...) attributes.
 */
export function sanitizeSvgId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.length > 0 ? cleaned : "s";
}

/**
 * Builds a collision-free SVG definition ID combining a prefix, component id, and React useId().
 */
export function makeFilterId(
  prefix: string,
  id?: string,
  reactId?: string,
): string {
  const parts = [
    sanitizeSvgId(prefix),
    id ? sanitizeSvgId(id) : "",
    reactId ? sanitizeSvgId(reactId) : "",
  ].filter(Boolean);
  return parts.join("-");
}

/**
 * @deprecated Runtime SVG feTurbulence filters were removed from stamp components
 * for turn performance; retained only for backwards export compatibility.
 */
export function getInkTurbulenceProps(
  seed: string,
  intensity: InkIntensity = "subtle",
): InkTurbulenceSpec {
  const h = hashSeed(`${seed}::ink`);
  const numericSeed = (h % 900) + 1;

  switch (intensity) {
    case "rough":
      return {
        baseFrequency: "0.055 0.065",
        numOctaves: 2,
        seed: numericSeed,
        scale: 2.1,
      };
    case "medium":
      return {
        baseFrequency: "0.045 0.05",
        numOctaves: 2,
        seed: numericSeed,
        scale: 1.5,
      };
    case "subtle":
    default:
      return {
        baseFrequency: "0.04 0.04",
        numOctaves: 2,
        seed: numericSeed,
        scale: 1.1,
      };
  }
}

/**
 * Derives a compact uppercase code (e.g., "PNQ", "GSA") from a label when none is provided.
 */
export function deriveStampCode(label: string, maxChars = 3): string {
  const words = label
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "LEG";
  }

  if (words.length >= maxChars) {
    return words
      .slice(0, maxChars)
      .map((word) => word[0])
      .join("");
  }

  const joined = words.join("");
  return joined.slice(0, maxChars).padEnd(maxChars, "X");
}
