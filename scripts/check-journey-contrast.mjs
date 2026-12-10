const CHAPTER_COLORS = ["#19b573", "#dc4e2f", "#2b54eb", "#ebc747"];
const INK_HEX = "#14110F";
const CREAM_HEX = "#FFFDF8";

function normalizeHex(hex) {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  throw new Error(`Invalid hex color: ${hex}`);
}

function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

function mix(hexA, hexB, amount) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const toByte = (v) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(a.r + (b.r - a.r) * amount)}${toByte(
    a.g + (b.g - a.g) * amount,
  )}${toByte(a.b + (b.b - a.b) * amount)}`;
}

function linearize(channel255) {
  const s = channel255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  );
}

function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function getChapterTheme(hex) {
  const bg = normalizeHex(hex);
  const inkRatio = contrastRatio(bg, INK_HEX);
  const creamRatio = contrastRatio(bg, CREAM_HEX);
  const text = inkRatio >= creamRatio ? INK_HEX : CREAM_HEX;

  let mutedOpacity = 0.72;
  let textMuted = mix(bg, text, mutedOpacity);
  if (contrastRatio(bg, textMuted) < 4.5) {
    mutedOpacity = 0.85;
    textMuted = mix(bg, text, mutedOpacity);
  }
  while (contrastRatio(bg, textMuted) < 4.5 && mutedOpacity < 1) {
    mutedOpacity = Math.min(1, Number((mutedOpacity + 0.03).toFixed(2)));
    textMuted = mix(bg, text, mutedOpacity);
  }

  return { bg, text, textMuted, mutedOpacity };
}

let hasFailure = false;

console.log("Journey Chapter Contrast Check (WCAG AA: body/muted >= 4.5:1, title >= 3.0:1)\n");

for (const rawHex of CHAPTER_COLORS) {
  const theme = getChapterTheme(rawHex);
  const titleRatio = contrastRatio(theme.bg, theme.text);
  const bodyRatio = contrastRatio(theme.bg, theme.text);
  const mutedRatio = contrastRatio(theme.bg, theme.textMuted);

  const okTitle = titleRatio >= 3.0;
  const okBody = bodyRatio >= 4.5;
  const okMuted = mutedRatio >= 4.5;

  if (!okTitle || !okBody || !okMuted) {
    hasFailure = true;
  }

  console.log(
    `${theme.bg} -> text ${theme.text} | title ${titleRatio.toFixed(2)}:1 ${
      okTitle ? "PASS" : "FAIL"
    } | body ${bodyRatio.toFixed(2)}:1 ${
      okBody ? "PASS" : "FAIL"
    } | muted (${Math.round(theme.mutedOpacity * 100)}%) ${mutedRatio.toFixed(2)}:1 ${
      okMuted ? "PASS" : "FAIL"
    }`,
  );
}

if (hasFailure) {
  console.error("\nContrast check failed!");
  process.exit(1);
}

console.log("\nAll 4 Journey chapter colors pass WCAG AA contrast.");
