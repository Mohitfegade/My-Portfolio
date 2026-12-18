export interface HeroPalette {
  bg: string;
  ink: string;
  accent: string;
}

const SSR_FALLBACK_PALETTE: HeroPalette = {
  bg: "#faf7f2",
  ink: "#14110f",
  accent: "#ff6a13",
};

function toHexByte(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  return clamped.toString(16).padStart(2, "0");
}

function parseRgbChannel(token: string): number | null {
  const trimmed = token.trim();
  if (trimmed.endsWith("%")) {
    const pct = Number.parseFloat(trimmed.slice(0, -1));
    if (!Number.isFinite(pct)) return null;
    return (pct / 100) * 255;
  }
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Normalizes a CSS hex or rgb()/rgba() color string to lowercase `#rrggbb`.
 * Returns `null` if the string cannot be parsed cleanly.
 */
export function normalizeCssColor(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  if (value.startsWith("#")) {
    const hex = value.slice(1);
    if (/^[0-9a-fA-F]{3}$/.test(hex) || /^[0-9a-fA-F]{4}$/.test(hex)) {
      const r = hex[0] + hex[0];
      const g = hex[1] + hex[1];
      const b = hex[2] + hex[2];
      return `#${r}${g}${b}`.toLowerCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(hex) || /^[0-9a-fA-F]{8}$/.test(hex)) {
      return `#${hex.slice(0, 6)}`.toLowerCase();
    }
    return null;
  }

  const rgbMatch = /^rgba?\(\s*([^)]+)\s*\)$/i.exec(value);
  if (!rgbMatch) return null;

  // Support both comma-separated ("r, g, b[, a]") and CSS Color 4 space-separated ("r g b [/ a]")
  const body = rgbMatch[1].split("/")[0].trim();
  const parts = body.includes(",")
    ? body.split(",").map((part) => part.trim())
    : body.split(/\s+/);

  if (parts.length < 3) return null;

  const r = parseRgbChannel(parts[0]);
  const g = parseRgbChannel(parts[1]);
  const b = parseRgbChannel(parts[2]);

  if (r === null || g === null || b === null) return null;

  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

function readTokenColor(
  styles: CSSStyleDeclaration,
  token: string,
  fallback: string
): string {
  const raw = styles.getPropertyValue(token);
  return normalizeCssColor(raw) ?? fallback;
}

/**
 * Reads `--bg`, `--ink`, and `--accent` from `document.documentElement` at runtime
 * and normalizes each to `#rrggbb`. Falls back only on SSR or missing tokens.
 */
export function readHeroPalette(): HeroPalette {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { ...SSR_FALLBACK_PALETTE };
  }

  const styles = window.getComputedStyle(document.documentElement);

  return {
    bg: readTokenColor(styles, "--bg", SSR_FALLBACK_PALETTE.bg),
    ink: readTokenColor(styles, "--ink", SSR_FALLBACK_PALETTE.ink),
    accent: readTokenColor(styles, "--accent", SSR_FALLBACK_PALETTE.accent),
  };
}
