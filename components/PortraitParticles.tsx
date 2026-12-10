"use client";

import { useEffect, useRef } from "react";
import portraitDissolveJson from "@/data/portraitDissolve.json";
import { PARTICLE_START_DELAY } from "@/lib/motion";

export interface PortraitDissolveZone {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface PortraitDissolveRow {
  y: number;
  left: number;
  right: number;
}

export interface PortraitDissolveData {
  width: number;
  height: number;
  dissolveZone: PortraitDissolveZone;
  outerSideFraction?: number;
  rows?: PortraitDissolveRow[];
}

export interface PortraitParticlesProps {
  imageSrc?: string;
  fallbackSrc?: string;
  dissolveSrc?: string;
  dissolveData?: PortraitDissolveData;
  className?: string;
}

interface WeightedSpawnSample {
  nx: number;
  ny: number;
  color: string;
  baseAlpha: number;
}

interface SpawnSampler {
  samples: WeightedSpawnSample[];
  cdf: Float64Array;
  totalWeight: number;
  imageWidth: number;
  imageHeight: number;
}

type ParticleShape = "speck" | "grain" | "shard";

interface Particle {
  nx: number;
  ny: number;
  size: number;
  aspect: number;
  shape: ParticleShape;
  angle: number;
  spin: number;
  shardSkew: number;
  color: string;
  isAccent: boolean;
  baseAlpha: number;
  life: number;
  duration: number;
  driftX: number;
  driftY: number;
  wobbleFreqX: number;
  wobbleFreqY: number;
  wobbleAmpX: number;
  wobbleAmpY: number;
  wobblePhase: number;
  pushX: number;
  pushY: number;
  staticProgress: number;
}

/**
 * ============================================================================
 * LIVE HERO PORTRAIT CRUMBLE / PARTICLE ANIMATION SETTINGS
 * Edit the constants and helper functions below to tune the floating
 * particles that detach from the portrait in the Hero section.
 * ============================================================================
 */

/** Source portrait used to sample particle colors (must exist in /public). */
const DEFAULT_IMAGE_SRC = "/portrait.png";
/** Fallback image if the primary portrait fails to load. */
const DEFAULT_FALLBACK_SRC = "/portrait-dissolved.png";

/** Default spawn region & silhouette bounds (from data/portraitDissolve.json). */
const DEFAULT_DISSOLVE_DATA = portraitDissolveJson as PortraitDissolveData;

/** Seconds to wait after mount before particles start appearing (matches hero entrance). */
const ENTRANCE_DELAY_SEC = PARTICLE_START_DELAY;
/** Distance (in CSS px) from the mouse cursor that pushes nearby particles away. */
const CURSOR_RADIUS_PX = 90;
/** Caps frame delta time (seconds) so tab switches don't cause huge particle jumps. */
const MAX_FRAME_DELTA_SEC = 0.05;
/** Max width (px) of the hidden offscreen canvas used for fast pixel color sampling. */
const MAX_OFFSCREEN_WIDTH = 420;
/** Minimum pixel alpha (0-255) required for a portrait pixel to spawn particles. */
const ALPHA_THRESHOLD = 40;
/** 1 out of every N particles uses the theme --accent color (e.g. 25 = 4% orange sparks). */
const ACCENT_EVERY_N = 25;
/** Fallback accent color if CSS custom property --accent is unavailable. */
const DEFAULT_ACCENT_COLOR = "#FF6A13";
/** Fallback dark ink shades used before/if the portrait image finishes sampling. */
const FALLBACK_COLORS = ["#14110F", "#241F1C", "#332C28", "#4A403A"] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Reads the live CSS --accent color so particles match globals.css automatically. */
function getAccentColor(): string {
  if (typeof window === "undefined") return DEFAULT_ACCENT_COLOR;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue("--accent")
    .trim();
  return value || DEFAULT_ACCENT_COLOR;
}

/**
 * Controls how many live particles are on screen at once by viewport width.
 * Increase these numbers for a denser cloud; decrease for lighter GPU/CPU load.
 */
function getResponsiveParticleCount(viewportWidth: number): number {
  if (viewportWidth >= 1024) return 450; // Desktop
  if (viewportWidth >= 768) return 300; // Tablet
  return 150; // Mobile
}

function detectTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  const coarsePointer =
    window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
  const hasTouchStart = "ontouchstart" in window;
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;
  return coarsePointer || hasTouchStart || maxTouchPoints > 0;
}

/**
 * Picks the size (px), shape, and aspect ratio for each newly spawned particle:
 * - 42% "speck": tiny fine dust (1.5-2.3px)
 * - 40% "grain": medium rotating rectangle (2.3-3.4px)
 * - 18% "shard": larger faceted crumble chip (3.4-4.7px)
 */
function pickParticleSpec(): {
  size: number;
  shape: ParticleShape;
  aspect: number;
} {
  const r = Math.random();
  if (r < 0.42) {
    return {
      size: 1.5 + Math.random() * 0.8,
      shape: "speck",
      aspect: 0.85 + Math.random() * 0.3,
    };
  }
  if (r < 0.82) {
    return {
      size: 2.3 + Math.random() * 1.1,
      shape: "grain",
      aspect: 0.7 + Math.random() * 0.65,
    };
  }
  return {
    size: 3.4 + Math.random() * 1.3,
    shape: "shard",
    aspect: 0.65 + Math.random() * 0.7,
  };
}

/**
 * Controls where vertically inside the dissolve zone particles are most likely to spawn.
 * vNorm = 0 is the top of the dissolve zone; vNorm = 1 is the bottom edge of the portrait.
 */
function computeVerticalSpawnWeight(vNorm: number): number {
  // Concentrate spawns across the active crumbling frontier (20%-90% of zone)
  // while keeping fine dust trailing to the bottom edge.
  return 0.14 + Math.pow(vNorm, 1.35) * 2.8 * (1 - 0.32 * Math.pow(vNorm, 3));
}

function normalizeRowsToPercent(
  dissolveData: PortraitDissolveData
): PortraitDissolveRow[] | null {
  const rows = dissolveData.rows;
  if (!rows || rows.length === 0) return null;

  let maxY = 0;
  let maxX = 0;
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i].y > maxY) maxY = rows[i].y;
    if (rows[i].right > maxX) maxX = rows[i].right;
  }

  const assumePercent =
    maxY <= 100 &&
    maxX <= 100 &&
    (dissolveData.width > 100 || dissolveData.height > 100);

  const wDiv = assumePercent ? 1 : Math.max(1, dissolveData.width) / 100;
  const hDiv = assumePercent ? 1 : Math.max(1, dissolveData.height) / 100;

  return rows
    .map((row) => ({
      y: clamp(row.y / hDiv, 0, 100),
      left: clamp(row.left / wDiv, 0, 100),
      right: clamp(row.right / wDiv, 0, 100),
    }))
    .sort((a, b) => a.y - b.y);
}

function lookupRowBoundsPct(
  rows: PortraitDissolveRow[],
  yPct: number
): { left: number; right: number } {
  if (rows.length === 1) {
    return { left: rows[0].left, right: rows[0].right };
  }
  if (yPct <= rows[0].y) {
    return { left: rows[0].left, right: rows[0].right };
  }
  const last = rows[rows.length - 1];
  if (yPct >= last.y) {
    return { left: last.left, right: last.right };
  }

  let lo = 0;
  let hi = rows.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].y < yPct) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const upperIdx = clamp(lo, 1, rows.length - 1);
  const lower = rows[upperIdx - 1];
  const upper = rows[upperIdx];
  const span = Math.max(0.0001, upper.y - lower.y);
  const t = clamp((yPct - lower.y) / span, 0, 1);

  return {
    left: lower.left + (upper.left - lower.left) * t,
    right: lower.right + (upper.right - lower.right) * t,
  };
}

function buildFallbackSampler(dissolveData: PortraitDissolveData): SpawnSampler {
  const { dissolveZone } = dissolveData;
  const topPct = clamp(dissolveZone.top, 0, 99);
  const bottomPct = clamp(dissolveZone.bottom, topPct + 1, 100);
  const leftPct = clamp(dissolveZone.left, 0, 98);
  const rightPct = clamp(dissolveZone.right, leftPct + 1, 100);
  const outerFrac = clamp(dissolveData.outerSideFraction ?? 0.12, 0.02, 0.45);
  const normalizedRows = normalizeRowsToPercent(dissolveData);

  const samples: WeightedSpawnSample[] = [];
  const weights: number[] = [];

  const ySteps = 36;
  const xSteps = 44;

  for (let yi = 0; yi < ySteps; yi += 1) {
    const vNorm = yi / Math.max(1, ySteps - 1);
    const yPct = topPct + vNorm * (bottomPct - topPct);
    const rowBounds = normalizedRows
      ? lookupRowBoundsPct(normalizedRows, yPct)
      : { left: leftPct, right: rightPct };

    const rowSpan = Math.max(1, rowBounds.right - rowBounds.left);
    const vWeight = computeVerticalSpawnWeight(vNorm);

    for (let xi = 0; xi < xSteps; xi += 1) {
      const hNorm = xi / Math.max(1, xSteps - 1);
      const xPct = rowBounds.left + hNorm * rowSpan;
      const edgeDistNorm = Math.min(hNorm, 1 - hNorm);

      const hWeight =
        edgeDistNorm <= outerFrac
          ? 1.6 + Math.pow(1 - edgeDistNorm / outerFrac, 1.3) * 5.2
          : 0.22 + 0.35 * vNorm;

      const weight = vWeight * hWeight;
      weights.push(weight);

      const color =
        FALLBACK_COLORS[(xi + yi) % FALLBACK_COLORS.length] ?? "#14110F";
      samples.push({
        nx: clamp(xPct / 100, 0, 1),
        ny: clamp(yPct / 100, 0, 1),
        color,
        baseAlpha: 0.88,
      });
    }
  }

  const cdf = new Float64Array(weights.length);
  let running = 0;
  for (let i = 0; i < weights.length; i += 1) {
    running += weights[i];
    cdf[i] = running;
  }

  return {
    samples,
    cdf,
    totalWeight: running,
    imageWidth: dissolveData.width || 1123,
    imageHeight: dissolveData.height || 1400,
  };
}

function buildSamplerFromImage(
  img: HTMLImageElement,
  dissolveData: PortraitDissolveData
): SpawnSampler | null {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (natW <= 0 || natH <= 0) return null;

  const scale = Math.min(1, MAX_OFFSCREEN_WIDTH / natW);
  const offW = Math.max(1, Math.round(natW * scale));
  const offH = Math.max(1, Math.round(natH * scale));

  const offCanvas = document.createElement("canvas");
  offCanvas.width = offW;
  offCanvas.height = offH;
  const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });
  if (!offCtx) return null;

  offCtx.drawImage(img, 0, 0, offW, offH);

  const { dissolveZone } = dissolveData;
  const topPct = clamp(dissolveZone.top, 0, 99);
  const bottomPct = clamp(dissolveZone.bottom, topPct + 1, 100);
  const leftPct = clamp(dissolveZone.left, 0, 98);
  const rightPct = clamp(dissolveZone.right, leftPct + 1, 100);
  const outerFrac = clamp(dissolveData.outerSideFraction ?? 0.12, 0.02, 0.45);
  const normalizedRows = normalizeRowsToPercent(dissolveData);

  const zoneTopPx = clamp(Math.floor((topPct / 100) * offH), 0, offH - 1);
  const zoneBottomPx = clamp(
    Math.ceil((bottomPct / 100) * offH),
    zoneTopPx + 1,
    offH
  );
  const zoneLeftPx = clamp(Math.floor((leftPct / 100) * offW), 0, offW - 1);
  const zoneRightPx = clamp(
    Math.ceil((rightPct / 100) * offW),
    zoneLeftPx + 1,
    offW
  );

  const zoneHeightPx = zoneBottomPx - zoneTopPx;
  let imageData: ImageData;
  try {
    imageData = offCtx.getImageData(0, zoneTopPx, offW, zoneHeightPx);
  } catch {
    return null;
  }

  const data = imageData.data;
  const step = offW * zoneHeightPx > 45000 ? 2 : 1;

  const samples: WeightedSpawnSample[] = [];
  const weights: number[] = [];

  for (let row = 0; row < zoneHeightPx; row += step) {
    const absY = zoneTopPx + row;
    const yPct = (absY / offH) * 100;
    const vNorm = clamp(
      (yPct - topPct) / Math.max(0.001, bottomPct - topPct),
      0,
      1
    );
    const vWeight = computeVerticalSpawnWeight(vNorm);

    const rowOffset = row * offW * 4;

    let rowMinX = zoneRightPx;
    let rowMaxX = zoneLeftPx;
    if (normalizedRows) {
      const bounds = lookupRowBoundsPct(normalizedRows, yPct);
      rowMinX = clamp((bounds.left / 100) * offW, zoneLeftPx, zoneRightPx - 1);
      rowMaxX = clamp(
        (bounds.right / 100) * offW,
        rowMinX + 1,
        zoneRightPx - 1
      );
    } else {
      for (let x = zoneLeftPx; x < zoneRightPx; x += 1) {
        if (data[rowOffset + x * 4 + 3] > ALPHA_THRESHOLD) {
          if (x < rowMinX) rowMinX = x;
          if (x > rowMaxX) rowMaxX = x;
        }
      }
      if (rowMaxX <= rowMinX) continue;
    }

    const rowSpan = Math.max(1, rowMaxX - rowMinX);

    for (let x = zoneLeftPx; x < zoneRightPx; x += step) {
      const idx = rowOffset + x * 4;
      const alpha = data[idx + 3];
      if (alpha <= ALPHA_THRESHOLD) continue;

      const edgeDistNorm = Math.min(
        clamp((x - rowMinX) / rowSpan, 0, 1),
        clamp((rowMaxX - x) / rowSpan, 0, 1)
      );

      const hWeight =
        edgeDistNorm <= outerFrac
          ? 1.6 + Math.pow(1 - edgeDistNorm / outerFrac, 1.3) * 5.2
          : 0.22 + 0.35 * vNorm;

      const weight = vWeight * hWeight;
      if (weight <= 0) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      samples.push({
        nx: (x + 0.5) / offW,
        ny: (absY + 0.5) / offH,
        color: `rgb(${r},${g},${b})`,
        baseAlpha: clamp(alpha / 255, 0.35, 1),
      });
      weights.push(weight);
    }
  }

  if (samples.length === 0) return null;

  const cdf = new Float64Array(weights.length);
  let running = 0;
  for (let i = 0; i < weights.length; i += 1) {
    running += weights[i];
    cdf[i] = running;
  }

  return {
    samples,
    cdf,
    totalWeight: running,
    imageWidth: natW,
    imageHeight: natH,
  };
}

function sampleWeightedPixel(sampler: SpawnSampler): WeightedSpawnSample {
  const target = Math.random() * sampler.totalWeight;
  const cdf = sampler.cdf;
  let lo = 0;
  let hi = cdf.length - 1;

  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }

  return sampler.samples[lo];
}

/**
 * Spawns one particle with randomized lifetime, drift speed, spin, and wobble.
 * Adjust duration, driftX, driftY, or wobbleAmpX/Y here to change animation feel.
 */
function createParticle(
  index: number,
  sampler: SpawnSampler,
  accentColor: string,
  initialStagger = false
): Particle {
  const sample = sampleWeightedPixel(sampler);
  const isAccent = index % ACCENT_EVERY_N === 0;
  const spec = pickParticleSpec();

  // Push particles outward away from the horizontal center of the portrait
  const distFromCenter = sample.nx - 0.5;
  const dirX =
    Math.abs(distFromCenter) < 0.025
      ? Math.random() < 0.5
        ? -1
        : 1
      : distFromCenter < 0
        ? -1
        : 1;
  const sideStrength = 0.35 + 0.65 * Math.min(1, Math.abs(distFromCenter) * 2.2);

  // Lifetime in seconds: heavier shards fall slightly faster; fine specks linger longer
  const duration =
    spec.shape === "shard"
      ? 1.9 + Math.random() * 2.2
      : 2.2 + Math.random() * 2.9;
  // Negative initial life staggers the very first wave over 0..2.8s after entrance
  const staggerDelay = initialStagger ? Math.random() * 2.8 : 0;
  const horizontalScale = spec.shape === "speck" ? 1.15 : 0.85;
  const verticalScale = spec.shape === "shard" ? 1.25 : 0.95;

  return {
    nx: sample.nx,
    ny: sample.ny,
    size: spec.size,
    aspect: spec.aspect,
    shape: spec.shape,
    angle: Math.random() * Math.PI * 2, // Starting rotation (radians)
    spin: (Math.random() - 0.5) * (spec.shape === "shard" ? 2.4 : 1.5), // Rotation speed (rad/sec)
    shardSkew: 0.72 + Math.random() * 0.45, // Irregularity of 4-corner shard polygon
    color: isAccent ? accentColor : sample.color,
    isAccent,
    baseAlpha: isAccent ? 0.94 : sample.baseAlpha,
    life: -staggerDelay,
    duration,
    driftX: dirX * (7 + Math.random() * 30) * sideStrength * horizontalScale, // Total sideways travel (px)
    driftY: (12 + Math.random() * 52) * verticalScale, // Total downward fall distance (px)
    wobbleFreqX: 1.5 + Math.random() * 2.2, // Side-to-side flutter speed
    wobbleFreqY: 1.3 + Math.random() * 2.0, // Vertical bobbing speed
    wobbleAmpX: (1.4 + Math.random() * 4.2) * horizontalScale, // Side-to-side flutter width (px)
    wobbleAmpY: 0.8 + Math.random() * 2.4, // Vertical bobbing height (px)
    wobblePhase: Math.random() * Math.PI * 2,
    pushX: 0,
    pushY: 0,
    staticProgress: 0.14 + Math.random() * 0.42, // Frozen progress used under prefers-reduced-motion
  };
}

function respawnParticle(
  particle: Particle,
  index: number,
  sampler: SpawnSampler,
  accentColor: string
): void {
  Object.assign(particle, createParticle(index, sampler, accentColor, false));
}

function drawCrumbleParticle(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  x: number,
  y: number,
  angle: number,
  alpha: number
): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = p.color;

  const w = p.size;
  const h = p.size * p.aspect;

  if (p.shape === "speck") {
    ctx.fillRect(x - w * 0.5, y - h * 0.5, w, h);
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (p.shape === "grain") {
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  } else {
    // Faceted irregular crumble shard
    const hw = w * 0.52;
    const hh = h * 0.52;
    const sk = p.shardSkew;
    ctx.beginPath();
    ctx.moveTo(-hw * sk, -hh);
    ctx.lineTo(hw, -hh * 0.72);
    ctx.lineTo(hw * sk, hh);
    ctx.lineTo(-hw, hh * 0.65);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function getContainedBottomRect(
  canvasWidth: number,
  canvasHeight: number,
  imgWidth: number,
  imgHeight: number
): { drawX: number; drawY: number; drawW: number; drawH: number } {
  const safeImgW = Math.max(1, imgWidth);
  const safeImgH = Math.max(1, imgHeight);
  const scale = Math.min(canvasWidth / safeImgW, canvasHeight / safeImgH);
  const drawW = safeImgW * scale;
  const drawH = safeImgH * scale;
  const drawX = (canvasWidth - drawW) / 2;
  const drawY = canvasHeight - drawH;
  return { drawX, drawY, drawW, drawH };
}

/**
 * Fade-in (first 16% of life) and smooth fade-out (remaining 84% of life).
 * Adjust 0.16 / 1.35 to make particles appear faster or linger longer before fading.
 */
function computeParticleOpacity(progress: number, baseAlpha: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  const fadeIn = progress < 0.16 ? progress / 0.16 : 1;
  const fadeOut =
    progress > 0.16 ? Math.pow(1 - (progress - 0.16) / 0.84, 1.35) : 1;
  return clamp(fadeIn * fadeOut * baseAlpha, 0, 1);
}

export function PortraitParticles({
  imageSrc = DEFAULT_IMAGE_SRC,
  fallbackSrc,
  dissolveSrc,
  dissolveData = DEFAULT_DISSOLVE_DATA,
  className = "",
}: PortraitParticlesProps) {
  const resolvedFallbackSrc =
    fallbackSrc ?? dissolveSrc ?? DEFAULT_FALLBACK_SRC;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let rafId: number | null = null;
    let lastTimestamp: number | null = null;
    const mountTimestamp = performance.now();

    let cssWidth = 0;
    let cssHeight = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let accentColor = getAccentColor();
    let sampler: SpawnSampler = buildFallbackSampler(dissolveData);
    let targetCount = getResponsiveParticleCount(window.innerWidth);
    let particles: Particle[] = [];

    let isTouch = detectTouchDevice();
    let isTabVisible = !document.hidden;
    let isInViewport = true;
    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = motionQuery?.matches ?? false;

    const pointer = {
      active: false,
      clientX: 0,
      clientY: 0,
    };

    const syncParticlePool = (nextCount: number, initialStagger: boolean) => {
      targetCount = nextCount;
      if (particles.length < targetCount) {
        for (let i = particles.length; i < targetCount; i += 1) {
          particles.push(
            createParticle(i, sampler, accentColor, initialStagger)
          );
        }
      } else if (particles.length > targetCount) {
        particles.length = targetCount;
      }
    };

    const rebuildParticles = (initialStagger: boolean) => {
      particles = [];
      syncParticlePool(targetCount, initialStagger);
    };

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      cssWidth = rect.width;
      cssHeight = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (cssWidth <= 0 || cssHeight <= 0) return;

      const backingW = Math.max(1, Math.round(cssWidth * dpr));
      const backingH = Math.max(1, Math.round(cssHeight * dpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const nextCount = getResponsiveParticleCount(window.innerWidth);
      if (nextCount !== targetCount) {
        syncParticlePool(nextCount, false);
      }
    };

    const drawReducedMotionFrame = () => {
      if (cssWidth <= 0 || cssHeight <= 0) return;
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      const { drawX, drawY, drawW, drawH } = getContainedBottomRect(
        cssWidth,
        cssHeight,
        sampler.imageWidth,
        sampler.imageHeight
      );

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const progress = p.staticProgress;
        const alpha = computeParticleOpacity(progress, p.baseAlpha) * 0.88;
        if (alpha <= 0.01) continue;

        const driftEase = 1 - Math.pow(1 - progress, 1.6);
        const fallEase = 0.55 * driftEase + 0.45 * progress * progress;
        const x = drawX + p.nx * drawW + p.driftX * driftEase;
        const y = drawY + p.ny * drawH + p.driftY * fallEase;

        drawCrumbleParticle(ctx, p, x, y, p.angle, alpha);
      }
      ctx.globalAlpha = 1;
    };

    const cancelAnimation = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = null;
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (prefersReducedMotion || !isTabVisible || !isInViewport) {
        cancelAnimation();
        return;
      }

      const rawDt = lastTimestamp === null ? 0 : (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DELTA_SEC);

      const elapsedAfterMount = (now - mountTimestamp) / 1000;

      if (cssWidth > 0 && cssHeight > 0) {
        ctx.clearRect(0, 0, cssWidth, cssHeight);

        if (elapsedAfterMount >= ENTRANCE_DELAY_SEC) {
          const { drawX, drawY, drawW, drawH } = getContainedBottomRect(
            cssWidth,
            cssHeight,
            sampler.imageWidth,
            sampler.imageHeight
          );

          let cursorLocalX = 0;
          let cursorLocalY = 0;
          const hasCursor = !isTouch && pointer.active;
          if (hasCursor) {
            const canvasRect = canvas.getBoundingClientRect();
            cursorLocalX = pointer.clientX - canvasRect.left;
            cursorLocalY = pointer.clientY - canvasRect.top;
          }

          const radiusSq = CURSOR_RADIUS_PX * CURSOR_RADIUS_PX;
          const pushInEase = 1 - Math.exp(-10 * dt);
          const pushOutEase = 1 - Math.exp(-5 * dt);

          for (let i = 0; i < particles.length; i += 1) {
            const p = particles[i];
            p.life += dt;

            if (p.life < 0) continue;

            if (p.life >= p.duration) {
              respawnParticle(p, i, sampler, accentColor);
              continue;
            }

            const progress = p.life / p.duration;
            const alpha = computeParticleOpacity(progress, p.baseAlpha);
            if (alpha <= 0.01) continue;

            // Outward horizontal ease (decelerating) + gravity-blended vertical fall
            const driftEase = 1 - Math.pow(1 - progress, 1.6);
            const fallEase = 0.55 * driftEase + 0.45 * progress * progress;
            const wobbleX =
              Math.sin(p.life * p.wobbleFreqX + p.wobblePhase) *
              p.wobbleAmpX *
              progress;
            const wobbleY =
              Math.cos(p.life * p.wobbleFreqY + p.wobblePhase * 1.3) *
              p.wobbleAmpY *
              progress;

            const baseX = drawX + p.nx * drawW + p.driftX * driftEase + wobbleX;
            const baseY = drawY + p.ny * drawH + p.driftY * fallEase + wobbleY;

            // Cursor repulsion: gently pushes particles up to 32px away inside CURSOR_RADIUS_PX
            let targetPushX = 0;
            let targetPushY = 0;

            if (hasCursor) {
              const dx = baseX - cursorLocalX;
              const dy = baseY - cursorLocalY;
              const distSq = dx * dx + dy * dy;

              if (distSq < radiusSq && distSq > 0.0001) {
                const dist = Math.sqrt(distSq);
                const falloff = 1 - dist / CURSOR_RADIUS_PX;
                const pushMag = 32 * falloff * falloff;
                targetPushX = (dx / dist) * pushMag;
                targetPushY = (dy / dist) * pushMag;
              }
            }

            const ease =
              targetPushX !== 0 || targetPushY !== 0
                ? pushInEase
                : pushOutEase;
            p.pushX += (targetPushX - p.pushX) * ease;
            p.pushY += (targetPushY - p.pushY) * ease;

            drawCrumbleParticle(
              ctx,
              p,
              baseX + p.pushX,
              baseY + p.pushY,
              p.angle + p.spin * p.life,
              alpha
            );
          }

          ctx.globalAlpha = 1;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoopState = () => {
      if (disposed) return;
      if (prefersReducedMotion) {
        cancelAnimation();
        drawReducedMotionFrame();
        return;
      }
      if (isTabVisible && isInViewport) {
        if (rafId === null) {
          lastTimestamp = null;
          rafId = window.requestAnimationFrame(tick);
        }
      } else {
        cancelAnimation();
      }
    };

    // Initial setup
    rebuildParticles(true);
    resizeCanvas();
    syncLoopState();

    // Load portrait image(s) into offscreen canvas to sample dissolve-zone pixels
    const toOptimizedSampleUrl = (rawSrc: string): string => {
      if (
        rawSrc.startsWith("/") &&
        !rawSrc.startsWith("/_next/") &&
        !rawSrc.endsWith(".svg")
      ) {
        return `/_next/image?url=${encodeURIComponent(rawSrc)}&w=384&q=75`;
      }
      return rawSrc;
    };

    const loadSource = (src: string, allowFallback: boolean, preferOptimized = true) => {
      const targetUrl = preferOptimized ? toOptimizedSampleUrl(src) : src;
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        if (disposed) return;
        accentColor = getAccentColor();
        const sampled = buildSamplerFromImage(img, dissolveData);
        if (sampled) {
          sampler = sampled;
          rebuildParticles(true);
          if (prefersReducedMotion) {
            drawReducedMotionFrame();
          }
        } else if (preferOptimized && targetUrl !== src) {
          loadSource(src, allowFallback, false);
        } else if (
          allowFallback &&
          resolvedFallbackSrc &&
          resolvedFallbackSrc !== src
        ) {
          loadSource(resolvedFallbackSrc, false, true);
        }
      };
      img.onerror = () => {
        if (disposed) return;
        if (preferOptimized && targetUrl !== src) {
          loadSource(src, allowFallback, false);
        } else if (
          allowFallback &&
          resolvedFallbackSrc &&
          resolvedFallbackSrc !== src
        ) {
          loadSource(resolvedFallbackSrc, false, true);
        }
      };
      img.src = targetUrl;
    };

    let loadDelayTimer: number | null = null;
    if (prefersReducedMotion) {
      loadSource(imageSrc || DEFAULT_IMAGE_SRC, true);
    } else {
      loadDelayTimer = window.setTimeout(() => {
        if (!disposed) {
          loadSource(imageSrc || DEFAULT_IMAGE_SRC, true);
        }
      }, 450);
    }

    // ResizeObserver for DPR-aware canvas scaling and breakpoint count updates
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (disposed) return;
            accentColor = getAccentColor();
            resizeCanvas();
            if (prefersReducedMotion) {
              drawReducedMotionFrame();
            }
          })
        : null;
    resizeObserver?.observe(canvas);

    // IntersectionObserver to pause when off-screen
    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isInViewport = entry.isIntersecting;
              syncLoopState();
            },
            { threshold: 0.01 }
          )
        : null;
    intersectionObserver?.observe(canvas);

    // visibilitychange to pause when tab is hidden
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      syncLoopState();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Pointer tracking (disabled on touch devices)
    const handlePointerMove = (event: PointerEvent) => {
      if (isTouch || event.pointerType === "touch") return;
      pointer.active = true;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    document.addEventListener("mouseleave", handlePointerLeave, {
      passive: true,
    });
    window.addEventListener("blur", handlePointerLeave);

    // Media query listeners for touch & reduced motion
    const pointerQuery = window.matchMedia?.("(pointer: coarse)");
    const handlePointerQueryChange = () => {
      isTouch = detectTouchDevice();
      if (isTouch) {
        pointer.active = false;
      }
    };
    pointerQuery?.addEventListener?.("change", handlePointerQueryChange);

    const handleMotionChange = () => {
      prefersReducedMotion = motionQuery?.matches ?? false;
      syncLoopState();
    };
    motionQuery?.addEventListener?.("change", handleMotionChange);

    return () => {
      disposed = true;
      if (loadDelayTimer !== null) {
        window.clearTimeout(loadDelayTimer);
      }
      cancelAnimation();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      window.removeEventListener("blur", handlePointerLeave);
      pointerQuery?.removeEventListener?.("change", handlePointerQueryChange);
      motionQuery?.removeEventListener?.("change", handleMotionChange);
    };
  }, [imageSrc, resolvedFallbackSrc, dissolveData]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`.trim()}
    />
  );
}

export default PortraitParticles;
