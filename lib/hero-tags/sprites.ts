import {
  CONFETTI_MAX_H,
  CONFETTI_MAX_W,
  CONFETTI_MIN_H,
  CONFETTI_MIN_W,
  getSizeScale,
  TAG_BORDER_PX,
  TAG_FONT_MIN_PX,
  TAG_FONT_PX,
  TAG_FONT_WEIGHT,
  TAG_LETTER_SPACING_EM,
  TAG_LINE_HEIGHT,
  TAG_LINES,
  TAG_PAD,
  TAG_RADIUS,
  TOKEN_ACCENT,
  TOKEN_BG,
  TOKEN_INK,
} from "@/lib/hero-tags/config";
import type { HeroTagsPalette, SpriteSet } from "@/lib/hero-tags/types";

function readCssTokens(): HeroTagsPalette {
  const styles = getComputedStyle(document.documentElement);
  const bg = styles.getPropertyValue(TOKEN_BG).trim() || styles.backgroundColor;
  const ink = styles.getPropertyValue(TOKEN_INK).trim() || styles.color;
  const accent = styles.getPropertyValue(TOKEN_ACCENT).trim() || ink;
  const surface = styles.getPropertyValue("--surface").trim() || bg;
  return { bg, ink, accent, white: surface };
}

function getMonoFontFamily(): string {
  const styles = getComputedStyle(document.documentElement);
  const mono = styles.getPropertyValue("--font-jetbrains-mono").trim();
  return mono
    ? `${mono}, ui-monospace, SFMono-Regular, monospace`
    : "ui-monospace, SFMono-Regular, monospace";
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function measureTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacing: number,
): number {
  if (!text) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i += 1) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += letterSpacing;
  }
  return total;
}

function drawTrackedTextCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  letterSpacing: number,
): void {
  const totalW = measureTrackedText(ctx, text, letterSpacing);
  let x = Math.round(centerX - totalW / 2);
  const y = Math.round(centerY);
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + letterSpacing;
  }
}

interface TagLook {
  bg: string;
  fg: string;
  border?: string;
}

function renderMultiLineTagSprite(
  lines: readonly string[],
  look: TagLook,
  fontFamily: string,
  fontSizePx: number,
  sizeScale: number,
  dpr: number,
): { canvas: HTMLCanvasElement; boxW: number; boxH: number } {
  const upperLines = lines.map((line) => line.toUpperCase());
  const letterSpacing = fontSizePx * TAG_LETTER_SPACING_EM;
  const lineH = Math.ceil(fontSizePx * TAG_LINE_HEIGHT);
  const padX = Math.round(TAG_PAD[0] * sizeScale);
  const padY = Math.round(TAG_PAD[1] * sizeScale);
  const radius = TAG_RADIUS * sizeScale;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return { canvas, boxW: 84, boxH: 34 };

  const fontSpec = `${TAG_FONT_WEIGHT} ${fontSizePx}px ${fontFamily}`;
  ctx.font = fontSpec;

  let maxLineW = 0;
  for (const line of upperLines) {
    const w = measureTrackedText(ctx, line, letterSpacing);
    if (w > maxLineW) maxLineW = w;
  }

  const boxW = Math.round(maxLineW + padX * 2);
  const textBlockH = upperLines.length * lineH;
  const boxH = Math.round(textBlockH + padY * 2);
  const shadowPad = 3;

  const cssW = boxW + shadowPad * 2;
  const cssH = boxH + shadowPad * 2;
  canvas.width = Math.ceil(cssW * dpr);
  canvas.height = Math.ceil(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  ctx.scale(dpr, dpr);

  // Pixel-snapped soft baked shadow (no runtime shadowBlur per frame)
  ctx.fillStyle = "rgba(20, 17, 15, 0.14)";
  drawRoundedRect(ctx, shadowPad, shadowPad + 1, boxW, boxH, radius);
  ctx.fill();

  // Tag fill
  drawRoundedRect(ctx, shadowPad, shadowPad, boxW, boxH, radius);
  ctx.fillStyle = look.bg;
  ctx.fill();

  if (look.border) {
    const inset = TAG_BORDER_PX * 0.5;
    drawRoundedRect(
      ctx,
      shadowPad + inset,
      shadowPad + inset,
      boxW - TAG_BORDER_PX,
      boxH - TAG_BORDER_PX,
      Math.max(1, radius - inset),
    );
    ctx.lineWidth = TAG_BORDER_PX;
    ctx.strokeStyle = look.border;
    ctx.stroke();
  }

  // Crisp centered multi-line mono text
  ctx.font = fontSpec;
  ctx.fillStyle = look.fg;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const centerX = shadowPad + boxW / 2;
  const topY = shadowPad + (boxH - textBlockH) / 2;
  upperLines.forEach((line, idx) => {
    const cy = topY + lineH * (idx + 0.5) + 0.5;
    drawTrackedTextCentered(ctx, line, centerX, cy, letterSpacing);
  });

  return { canvas, boxW, boxH };
}

function renderConfettiSprite(
  color: string,
  borderColor: string | null,
  w: number,
  h: number,
  dpr: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const pad = 2;
  const cssW = w + pad * 2;
  const cssH = h + pad * 2;
  canvas.width = Math.ceil(cssW * dpr);
  canvas.height = Math.ceil(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(dpr, dpr);
  drawRoundedRect(ctx, pad, pad, w, h, 1);
  ctx.fillStyle = color;
  ctx.fill();
  if (borderColor) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
  }
  return canvas;
}

export function createSpriteSet(
  initialDpr: number,
  initialSizeScale?: number,
): SpriteSet {
  const tags: HTMLCanvasElement[] = [];
  const confetti: HTMLCanvasElement[] = [];
  let tagBoxSize = { w: 84, h: 34 };
  let fontSizePx = TAG_FONT_PX;
  let currentScale = initialSizeScale ?? getSizeScale(window.innerWidth || 1440);

  const rebuild = (rawDpr: number, overrideScale?: number) => {
    const dpr = Math.max(1, Math.min(2, rawDpr || 1));
    currentScale = overrideScale ?? getSizeScale(window.innerWidth || 1440);
    fontSizePx = Math.max(TAG_FONT_MIN_PX, TAG_FONT_PX * currentScale);

    const palette = readCssTokens();
    const fontFamily = getMonoFontFamily();

    // All three looks stay >= 4.5:1 contrast even at 9.5–11.5px mono text:
    // ink on warm-white (~18:1), warm-white on ink (~18:1), ink on orange (~6.7:1).
    const looks: TagLook[] = [
      { bg: palette.ink, fg: palette.white },
      { bg: palette.accent, fg: palette.ink },
      { bg: palette.bg, fg: palette.ink, border: palette.ink },
    ];

    tags.length = 0;
    for (const lines of TAG_LINES) {
      for (const look of looks) {
        const rendered = renderMultiLineTagSprite(
          lines,
          look,
          fontFamily,
          fontSizePx,
          currentScale,
          dpr,
        );
        tags.push(rendered.canvas);
        tagBoxSize = { w: rendered.boxW, h: rendered.boxH };
      }
    }

    confetti.length = 0;
    const confettiSpecs: Array<[string, string | null, number, number]> = [
      [palette.accent, null, CONFETTI_MAX_W, CONFETTI_MIN_H + 1],
      [palette.ink, null, CONFETTI_MIN_W + 2, CONFETTI_MAX_H],
      [palette.bg, palette.ink, CONFETTI_MAX_W - 2, CONFETTI_MIN_H],
      [palette.accent, palette.ink, CONFETTI_MIN_W, CONFETTI_MAX_H - 1],
    ];
    for (const [color, border, w, h] of confettiSpecs) {
      confetti.push(renderConfettiSprite(color, border, w, h, dpr));
    }
  };

  rebuild(initialDpr, currentScale);

  return {
    tags,
    confetti,
    get tagBoxSize() {
      return tagBoxSize;
    },
    get fontSizePx() {
      return fontSizePx;
    },
    get sizeScale() {
      return currentScale;
    },
    rebuild,
  };
}
