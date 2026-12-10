import { SKILLS_COPY } from "@/data/skills";

const INK_HEX = "#14110F" as const;
const CREAM_HEX = "#FFFDF8" as const;
const DARK_BURST_PALETTE = ["#14110F", "#2A2A2A", "#4A4540", "#6B655E"];

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function toHexByte(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  return clamped.toString(16).padStart(2, "0").toUpperCase();
}

/**
 * Normalizes a CSS hex string (#RGB, #RRGGBB, or #RRGGBBAA) to uppercase #RRGGBB,
 * or returns null if the input is not a valid hex color.
 */
export function normalizeHex(hex: string): string | null {
  const cleaned = hex.trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${(
      cleaned[0] +
      cleaned[0] +
      cleaned[1] +
      cleaned[1] +
      cleaned[2] +
      cleaned[2]
    ).toUpperCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(cleaned) || /^[0-9a-fA-F]{8}$/.test(cleaned)) {
    return `#${cleaned.slice(0, 6).toUpperCase()}`;
  }

  return null;
}

/**
 * Parses a CSS hex color (#RGB, #RRGGBB, or #RRGGBBAA) into RGB channels [0, 255].
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHex(hex);
  if (normalized) {
    return {
      r: parseInt(normalized.slice(1, 3), 16),
      g: parseInt(normalized.slice(3, 5), 16),
      b: parseInt(normalized.slice(5, 7), 16),
    };
  }

  return { r: 20, g: 17, b: 15 };
}

/**
 * Linearly mixes hexA toward hexB by `amount` in [0, 1], returning #RRGGBB.
 */
export function mix(hexA: string, hexB: string, amount: number): string {
  const t = clamp01(amount);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);

  const r = a.r + (b.r - a.r) * t;
  const g = a.g + (b.g - a.g) * t;
  const bl = a.b + (b.b - a.b) * t;

  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(bl)}`;
}

function linearizeChannel(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.03928
    ? srgb / 12.92
    : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Computes WCAG 2.x relative luminance in [0, 1] for a hex color.
 */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const lum =
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b);
  return clamp01(lum);
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

const INK_LUMINANCE = luminance(INK_HEX);
const CREAM_LUMINANCE = luminance(CREAM_HEX);

/**
 * Picks ink (#14110F) or cream (#FFFDF8) text color for maximum contrast (>= 4.5:1).
 */
export function readableTextColor(hex: string): "#14110F" | "#FFFDF8" {
  const bgLum = luminance(hex);
  const inkContrast = contrastRatio(bgLum, INK_LUMINANCE);
  const creamContrast = contrastRatio(bgLum, CREAM_LUMINANCE);
  return inkContrast >= creamContrast ? INK_HEX : CREAM_HEX;
}

function maxReadableContrast(hex: string): number {
  const bgLum = luminance(hex);
  return Math.max(
    contrastRatio(bgLum, INK_LUMINANCE),
    contrastRatio(bgLum, CREAM_LUMINANCE)
  );
}

function ensureReadableTone(
  baseHex: string,
  targetHex: string,
  initialMix: number
): string {
  let amount = initialMix;
  let tone = mix(baseHex, targetHex, amount);
  while (maxReadableContrast(tone) < 4.5 && amount < 0.95) {
    amount = Math.min(0.95, amount + 0.05);
    tone = mix(baseHex, targetHex, amount);
  }
  return tone;
}

/**
 * Builds a flat-vector burst palette (base, lighter tint, darker shade(s)) for a base hex.
 */
export function getBurstPalette(baseHex: string): string[] {
  const normalized = normalizeHex(baseHex) ?? INK_HEX;
  const lum = luminance(normalized);
  if (lum < 0.15 || lum > 0.85) {
    return [...DARK_BURST_PALETTE];
  }
  return [
    normalized,
    ensureReadableTone(normalized, "#FFFFFF", 0.35),
    ensureReadableTone(normalized, INK_HEX, 0.25),
  ];
}

/**
 * Picks a burst tone from a palette with 50% base, 30% light, and 20% dark weights.
 */
export function pickBurstTone(
  palette: readonly string[],
  rand: () => number = Math.random
): string {
  if (palette.length === 0) return "#FF6A13";
  if (palette.length === 1) return palette[0];

  const r = Math.min(0.999999, Math.max(0, rand()));
  if (palette.length === 2) {
    return r < 0.5 ? palette[0] : palette[1];
  }

  if (r < 0.5) return palette[0];
  if (r < 0.8) return palette[1];

  const darkTones = palette.slice(2);
  const darkIdx = Math.min(
    darkTones.length - 1,
    Math.floor(((r - 0.8) / 0.2) * darkTones.length)
  );
  return darkTones[darkIdx];
}

/**
 * Picks a cursor tag label without repeating `prevLabel` twice in a row.
 */
export function pickLabel(
  prevLabel?: string,
  labels: readonly string[] = SKILLS_COPY.tagLabels,
  rand: () => number = Math.random
): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];

  const candidates =
    prevLabel !== undefined ? labels.filter((label) => label !== prevLabel) : labels;
  const pool = candidates.length > 0 ? candidates : labels;
  const r = Math.min(0.999999, Math.max(0, rand()));
  return pool[Math.floor(r * pool.length)];
}

const INK_FAMILY = ["#14110F", "#2A2A2A", "#4A4540"] as const;

/**
 * Mixes `hex` toward pure white by `amount` in [0, 1].
 */
export function lightenColor(hex: string, amount = 0.35): string {
  return mix(hex, "#FFFFFF", amount);
}

/**
 * Mixes `hex` toward portfolio ink (#14110F) by `amount` in [0, 1].
 */
export function darkenColor(hex: string, amount = 0.25): string {
  return mix(hex, INK_HEX, amount);
}

/**
 * Computes WCAG 2.x contrast ratio (>= 1) between two CSS hex colors.
 */
export function hexContrastRatio(hexA: string, hexB: string): number {
  return contrastRatio(luminance(hexA), luminance(hexB));
}

/**
 * Builds a flat-vector brand tone family [base, lighter 35%, darker 25%].
 * Very light bases (luminance > 0.85) fall back to the ink family, and
 * very dark bases (luminance < 0.15) pair the ink family with cream (#FFFDF8).
 */
export function buildBrandFamily(baseHex: string): string[] {
  const normalized = normalizeHex(baseHex) ?? INK_HEX;
  const lum = luminance(normalized);

  if (lum > 0.85) {
    return [...INK_FAMILY];
  }
  if (lum < 0.15) {
    return [...INK_FAMILY, CREAM_HEX];
  }

  return [
    normalized,
    ensureReadableTone(normalized, "#FFFFFF", 0.35),
    ensureReadableTone(normalized, INK_HEX, 0.25),
  ];
}

export interface ChapterTheme {
  bg: string;
  text: "#14110F" | "#FFFDF8";
  textMuted: string;
  chipBg: string;
  chipBorder: string;
  numeralStroke: string;
  tape: string;
  pillBg: "#14110F" | "#FFFDF8";
  pillText: string;
  pillDot: string;
  stickerPrimary: "#14110F" | "#FFFDF8";
  stickerSecondary: "#14110F" | "#FFFDF8";
  stickerAccent: string;
  dotActive: "#14110F" | "#FFFDF8";
  dotInactive: string;
  dotTrack: string;
}

/**
 * Formats an `rgba(r, g, b, alpha)` color string from a CSS hex color.
 */
export function rgbaFromHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = clamp01(alpha);
  return `rgba(${r}, ${g}, ${b}, ${Number(clamped.toFixed(3))})`;
}

const STICKER_ACCENT_BY_BG: Record<string, string> = {
  "#19B573": "#EBC747",
  "#DC4E2F": "#EBC747",
  "#2B54EB": "#EBC747",
  "#EBC747": "#2B54EB",
};

/**
 * Computes WCAG-checked chapter tokens for background, ink/cream text, muted text,
 * chips, numeral stroke, snapshot tape, stickers, and navigation dots.
 */
export function getChapterTheme(hex: string): ChapterTheme {
  const bg = normalizeHex(hex) ?? INK_HEX;
  const text = readableTextColor(bg);

  let mutedOpacity = 0.72;
  let textMuted = mix(bg, text, mutedOpacity);
  if (hexContrastRatio(bg, textMuted) < 4.5) {
    mutedOpacity = 0.85;
    textMuted = mix(bg, text, mutedOpacity);
  }
  while (hexContrastRatio(bg, textMuted) < 4.5 && mutedOpacity < 1) {
    mutedOpacity = Math.min(1, Number((mutedOpacity + 0.03).toFixed(2)));
    textMuted = mix(bg, text, mutedOpacity);
  }

  const isYellowChapter = bg === "#EBC747";
  const stickerAccent =
    STICKER_ACCENT_BY_BG[bg] ??
    (text === CREAM_HEX ? "#EBC747" : "#2B54EB");

  return {
    bg,
    text,
    textMuted,
    chipBg: rgbaFromHex(text, 0.08),
    chipBorder: rgbaFromHex(text, 0.35),
    numeralStroke: rgbaFromHex(text, 0.22),
    tape: isYellowChapter
      ? rgbaFromHex(INK_HEX, 0.25)
      : rgbaFromHex(CREAM_HEX, 0.7),
    pillBg: text,
    pillText: bg,
    pillDot: text === CREAM_HEX ? "#EBC747" : bg,
    stickerPrimary: text,
    stickerSecondary: text === CREAM_HEX ? INK_HEX : CREAM_HEX,
    stickerAccent,
    dotActive: text,
    dotInactive: rgbaFromHex(text, 0.32),
    dotTrack: rgbaFromHex(text, 0.16),
  };
}
