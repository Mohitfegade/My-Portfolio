import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * ============================================================================
 * STATIC PORTRAIT DISSOLVE GENERATOR (Sharp + Node.js)
 * Generates public/portrait-dissolved.png and data/portraitEdges.json.
 * Run `npm run portrait:dissolve` after modifying any setting below.
 * ============================================================================
 */

/** Input portrait path (transparent PNG). */
const INPUT_PATH = path.resolve("public/portrait.png");
/** Output dissolved portrait rendered by HeroPortrait. */
const OUTPUT_IMAGE_PATH = path.resolve("public/portrait-dissolved.png");
/** Output JSON recording dissolved left/right silhouette anchor coordinates. */
const OUTPUT_EDGES_PATH = path.resolve("data/portraitEdges.json");

// Dissolve configuration
/** Fraction of image height where dissolve begins (0.95 = top 95% stays 100% pixel-identical, bottom 5% dissolves). */
const DISSOLVE_START_RATIO = 0.84;
/** Pixels with alpha <= ALPHA_THRESHOLD are treated as transparent background. */
const ALPHA_THRESHOLD = 77;
/** Number of vertical sample points exported to portraitEdges.json for each side. */
const ANCHOR_COUNT = 88;
/** Seed for deterministic randomness (same seed always produces the exact same image). */
const SEED = 20261207;

// Configurable particle density & size (scaled automatically to image resolution)
const PARTICLE_CONFIG = {
  /** Base circular particle count for a ~1123x1400 portrait (auto-scaled by lower-zone area). */
  baseParticleCount: 280000,
  /** Quick density knob: 0.5 = half as dense, 1.5 = 50% denser cloud. */
  densityMultiplier: 1.0,
  /** Minimum circle radius in baseline px (~0.9px diameter at 1123px width). */
  minRadiusPx: 0.45,
  /** Maximum circle radius in baseline px (~2.4px diameter at 1123px width). */
  maxRadiusPx: 1.2,
  /** Max horizontal outward scatter beyond the silhouette (fraction of image width). */
  maxOutwardSpreadX: 1.6,
  /** Max downward scatter distance (fraction of image height). */
  maxOutwardSpreadY: 1.35,
  /** Share of particles (0..1) that drift outside the original silhouette into transparency. */
  outerCloudRatio: 0.28,
  /** Chance (0..1) that dark particles take on subtle charcoal/gray texture variation. */
  grayToneChance: 0.28,
};

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

/** Deterministic 2D hash returning [0, 1). */
function hash2D(ix, iy, seed = SEED) {
  let h =
    Math.imul(ix | 0, 374761393) ^
    Math.imul(iy | 0, 668265263) ^
    (seed | 0);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/** Smooth 2D value noise in [0, 1). */
function valueNoise2D(x, y, seed = SEED) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);

  const v00 = hash2D(ix, iy, seed);
  const v10 = hash2D(ix + 1, iy, seed);
  const v01 = hash2D(ix, iy + 1, seed);
  const v11 = hash2D(ix + 1, iy + 1, seed);

  return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fy);
}

/** Multi-octave 2D FBM noise in [0, 1). */
function fbm2D(x, y, baseScale) {
  const n1 = valueNoise2D(x / baseScale, y / baseScale, SEED + 101);
  const n2 = valueNoise2D(
    x / (baseScale * 0.44),
    y / (baseScale * 0.44),
    SEED + 211
  );
  const n3 = valueNoise2D(
    x / (baseScale * 0.17),
    y / (baseScale * 0.17),
    SEED + 307
  );
  return n1 * 0.52 + n2 * 0.32 + n3 * 0.16;
}

function findRowOuterEdges(data, width, height, channels, startY) {
  const leftEdge = new Int32Array(height).fill(-1);
  const rightEdge = new Int32Array(height).fill(-1);

  for (let y = startY; y < height; y++) {
    const rowOffset = y * width * channels;
    let left = -1;
    let right = -1;

    for (let x = 0; x < width; x++) {
      if (data[rowOffset + x * channels + 3] > ALPHA_THRESHOLD) {
        if (left === -1) left = x;
        right = x;
      }
    }

    leftEdge[y] = left;
    rightEdge[y] = right;
  }

  return { leftEdge, rightEdge };
}

/**
 * Computes a precomputed dissolve intensity field [0..1] for every pixel in the lower zone (y >= zoneTop).
 * - Starts subtly at 40% height along the outer edges (keeping cheeks/jaw/neck clean and recognizable).
 * - Sweeps inward from left and right across the shoulders while keeping the central chest partially visible initially.
 * - Intensifies organically toward the bottom with an irregular noise-driven transition boundary.
 */
function buildDissolveField(width, height, zoneTop, leftEdge, rightEdge) {
  const zoneHeight = Math.max(1, height - zoneTop);
  const field = new Float32Array(width * zoneHeight);
  const noiseScale = Math.max(16, Math.min(width, height) * 0.032);

  for (let y = zoneTop; y < height; y++) {
    const zy = y - zoneTop;
    const v = zy / Math.max(1, zoneHeight - 1);
    const lEdge = leftEdge[y];
    const rEdge = rightEdge[y];
    if (lEdge === -1 || rEdge === -1 || rEdge <= lEdge) continue;

    const rowSpan = Math.max(1, rEdge - lEdge);
    const centerX = (lEdge + rEdge) * 0.5;
    const halfSpan = Math.max(1, rowSpan * 0.5);

    // For the bottom 5% hem, dissolve sweeps inward from outer corners while ramping across the whole bottom edge.
    const inwardReach = 0.06 + 0.52 * Math.pow(v, 1.15);
    const hemRamp = Math.pow(clamp((v - 0.08) / 0.92, 0, 1), 1.05);
    const onsetGate = smoothstep(v / 0.16);

    for (let x = 0; x < width; x++) {
      const distFromEdgePx = Math.min(x - lEdge, rEdge - x);
      const edgeFrac = distFromEdgePx / rowSpan;
      if (edgeFrac < 0) {
        field[zy * width + x] = 0;
        continue;
      }

      const centerDist = Math.abs(x - centerX) / halfSpan; // 0 at center, 1 at outer edge
      const noise = fbm2D(x, y, noiseScale) - 0.5; // [-0.5, 0.5)

      const organicReach = Math.max(0.02, inwardReach + noise * 0.18);
      const bandDepth = clamp(1 - edgeFrac / organicReach, 0, 1);
      const sideIntensity = Math.pow(bandDepth, 1.05) * (0.32 + 0.68 * v);

      const hemIntensity =
        hemRamp * (0.72 + 0.28 * centerDist) + noise * 0.34 * (0.35 + 0.65 * v);

      const rawIntensity = Math.max(sideIntensity, hemIntensity) * onsetGate;
      field[zy * width + x] = clamp(rawIntensity, 0, 1);
    }
  }

  return field;
}

/**
 * Stamps a crisp anti-aliased circular particle onto a floating-point premultiplied RGBA buffer.
 * Strictly clamped to y >= zoneTop so the upper 40% remains pixel-for-pixel identical.
 */
function splatRoundParticle(
  accum,
  width,
  height,
  zoneTop,
  cx,
  cy,
  radius,
  r,
  g,
  b,
  opacity
) {
  const outerR = radius + 0.65;
  const x0 = Math.max(0, Math.floor(cx - outerR));
  const x1 = Math.min(width - 1, Math.ceil(cx + outerR));
  const y0 = Math.max(zoneTop, Math.floor(cy - outerR));
  const y1 = Math.min(height - 1, Math.ceil(cy + outerR));

  for (let y = y0; y <= y1; y++) {
    const dy = y + 0.5 - cy;
    const dy2 = dy * dy;
    const zy = y - zoneTop;

    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dist2 = dx * dx + dy2;
      if (dist2 >= outerR * outerR) continue;

      const dist = Math.sqrt(dist2);
      const cov = clamp(radius + 0.5 - dist, 0, 1) * opacity;
      if (cov <= 0.004) continue;

      const idx = (zy * width + x) * 4;
      const inv = 1 - cov;
      accum[idx] = r * cov + accum[idx] * inv;
      accum[idx + 1] = g * cov + accum[idx + 1] * inv;
      accum[idx + 2] = b * cov + accum[idx + 2] * inv;
      accum[idx + 3] = cov + accum[idx + 3] * inv;
    }
  }
}

/**
 * Carves a round perforation into the surviving portrait alpha mask along the fracture front
 * so the edge fractures into circular stipples instead of square pixels.
 */
function carveRoundHole(alphaMask, width, height, zoneTop, cx, cy, radius, strength) {
  const outerR = radius + 0.6;
  const x0 = Math.max(0, Math.floor(cx - outerR));
  const x1 = Math.min(width - 1, Math.ceil(cx + outerR));
  const y0 = Math.max(zoneTop, Math.floor(cy - outerR));
  const y1 = Math.min(height - 1, Math.ceil(cy + outerR));

  for (let y = y0; y <= y1; y++) {
    const dy = y + 0.5 - cy;
    const dy2 = dy * dy;
    const zy = y - zoneTop;

    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dist2 = dx * dx + dy2;
      if (dist2 >= outerR * outerR) continue;

      const dist = Math.sqrt(dist2);
      const cov = clamp(radius + 0.5 - dist, 0, 1) * strength;
      if (cov <= 0.01) continue;

      const idx = zy * width + x;
      alphaMask[idx] = alphaMask[idx] * (1 - cov);
    }
  }
}

/**
 * Builds an importance-sampled table of active source pixels in y >= zoneTop
 * weighted by dissolve intensity and vertical sparsity near the bottom.
 */
function buildActiveSourceSamples(data, width, height, channels, zoneTop, field) {
  const zoneHeight = Math.max(1, height - zoneTop);
  const sampleStep = width * zoneHeight > 1200000 ? 2 : 1;

  const xs = [];
  const ys = [];
  const intensities = [];
  const cdf = [];
  let totalWeight = 0;

  for (let y = zoneTop; y < height; y += sampleStep) {
    const zy = y - zoneTop;
    const v = zy / Math.max(1, zoneHeight - 1);
    const rowOffset = y * width * channels;

    // Taper density near the bottom so the disintegration cloud fades out organically
    const bottomSparseWeight = 1 - Math.pow(clamp((v - 0.65) / 0.35, 0, 1), 1.35) * 0.78;

    for (let x = 0; x < width; x += sampleStep) {
      const alpha = data[rowOffset + x * channels + 3];
      if (alpha <= ALPHA_THRESHOLD) continue;

      const d = field[zy * width + x];
      if (d <= 0.02) continue;

      // Concentrate grain cloud along the active breaking transition band
      const transitionBand = d < 0.78 ? 1.35 : 0.72;
      const weight = Math.pow(d, 0.9) * transitionBand * bottomSparseWeight;
      if (weight <= 0.01) continue;

      totalWeight += weight;
      xs.push(x);
      ys.push(y);
      intensities.push(d);
      cdf.push(totalWeight);
    }
  }

  return {
    xs: Int32Array.from(xs),
    ys: Int32Array.from(ys),
    intensities: Float32Array.from(intensities),
    cdf: Float64Array.from(cdf),
    totalWeight,
  };
}

function pickWeightedSampleIndex(cdf, totalWeight, rng) {
  const target = rng() * totalWeight;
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

  return lo;
}

function sampleDissolvedEdges(data, width, height, channels, zoneTop, count) {
  const left = [];
  const right = [];
  const span = Math.max(1, height - 1 - zoneTop);
  const bandHalf = Math.max(3, Math.round(height * 0.008));

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const bandCenterY = Math.round(zoneTop + t * span);
    const yMin = clamp(bandCenterY - bandHalf, zoneTop, height - 1);
    const yMax = clamp(bandCenterY + bandHalf, zoneTop, height - 1);

    const leftSamples = [];
    const rightSamples = [];

    for (let y = yMin; y <= yMax; y++) {
      const rowOffset = y * width * channels;
      let rowLeft = -1;
      let rowRight = -1;

      for (let x = 0; x < width; x++) {
        if (data[rowOffset + x * channels + 3] > ALPHA_THRESHOLD) {
          if (rowLeft === -1) rowLeft = x;
          rowRight = x;
        }
      }

      if (rowLeft !== -1) leftSamples.push(rowLeft);
      if (rowRight !== -1) rightSamples.push(rowRight);
    }

    if (leftSamples.length > 0) {
      leftSamples.sort((a, b) => a - b);
      const medianLeft = leftSamples[Math.floor(leftSamples.length / 2)];
      left.push({
        x: round2((medianLeft / width) * 100),
        y: round2((bandCenterY / height) * 100),
      });
    }

    if (rightSamples.length > 0) {
      rightSamples.sort((a, b) => a - b);
      const medianRight = rightSamples[Math.floor(rightSamples.length / 2)];
      right.push({
        x: round2((medianRight / width) * 100),
        y: round2((bandCenterY / height) * 100),
      });
    }
  }

  return { left, right };
}

async function main() {
  const { data, info } = await sharp(INPUT_PATH)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const output = Buffer.from(data);
  const zoneTop = Math.floor(height * DISSOLVE_START_RATIO);
  const zoneHeight = Math.max(1, height - zoneTop);

  const resScale = clamp(Math.min(width, height) / 1123, 0.7, 2.5);
  const minR = PARTICLE_CONFIG.minRadiusPx * resScale;
  const maxR = PARTICLE_CONFIG.maxRadiusPx * resScale;
  const rng = createRng(SEED);

  const { leftEdge, rightEdge } = findRowOuterEdges(
    data,
    width,
    height,
    channels,
    zoneTop
  );
  const field = buildDissolveField(width, height, zoneTop, leftEdge, rightEdge);

  // 1. Build base alpha mask for the surviving portrait below 40%
  const baseAlphaMask = new Float32Array(width * zoneHeight);
  for (let y = zoneTop; y < height; y++) {
    const zy = y - zoneTop;
    const v = zy / Math.max(1, zoneHeight - 1);
    const rowOffset = y * width * channels;
    const bottomTaper = 1 - Math.pow(clamp((v - 0.68) / 0.32, 0, 1), 1.6) * 0.98;

    for (let x = 0; x < width; x++) {
      const origA = data[rowOffset + x * channels + 3] / 255;
      if (origA <= 0) {
        baseAlphaMask[zy * width + x] = 0;
        continue;
      }

      const d = field[zy * width + x];
      // Preserve dark solid torso where dissolve intensity is low; dissolve sharply past threshold.
      const fadeOut = 1 - smoothstep((d - 0.34) / 0.38);
      baseAlphaMask[zy * width + x] = origA * fadeOut * bottomTaper;
    }
  }

  const samples = buildActiveSourceSamples(
    data,
    width,
    height,
    channels,
    zoneTop,
    field
  );

  // 2. Carve round stippled perforations along the breaking transition edge
  const areaScale = (width * zoneHeight) / (1123 * Math.floor(1400 * 0.6));
  const totalParticles = Math.round(
    PARTICLE_CONFIG.baseParticleCount *
      PARTICLE_CONFIG.densityMultiplier *
      clamp(areaScale, 0.06, 3.5)
  );
  const carveCount = Math.round(totalParticles * 0.52);

  if (samples.totalWeight > 0) {
    for (let i = 0; i < carveCount; i++) {
      const idx = pickWeightedSampleIndex(samples.cdf, samples.totalWeight, rng);
      const sx = samples.xs[idx];
      const sy = samples.ys[idx];
      const d = samples.intensities[idx];

      if (d > 0.78) continue;

      const cx = sx + (rng() - 0.5) * 3.0 * resScale;
      const cy = sy + (rng() - 0.5) * 3.0 * resScale;
      const r = lerp(minR * 0.85, maxR * 1.2, rng());
      const strength = clamp(0.45 + d * 0.65, 0.35, 1);

      carveRoundHole(baseAlphaMask, width, height, zoneTop, cx, cy, r, strength);
    }
  }

  // 3. Splat dense cloud of tiny circular black/gray particles inside & beyond the silhouette
  const particleAccum = new Float32Array(width * zoneHeight * 4);

  if (samples.totalWeight > 0) {
    for (let i = 0; i < totalParticles; i++) {
      const idx = pickWeightedSampleIndex(samples.cdf, samples.totalWeight, rng);
      const sx = samples.xs[idx];
      const sy = samples.ys[idx];
      const d = samples.intensities[idx];

      const v = (sy - zoneTop) / Math.max(1, zoneHeight - 1);
      const lEdge = leftEdge[sy];
      const rEdge = rightEdge[sy];
      const centerX =
        lEdge !== -1 && rEdge !== -1 ? (lEdge + rEdge) * 0.5 : width * 0.5;
      const sideDir = sx < centerX ? -1 : 1;

      const srcIdx = (sy * width + sx) * channels;
      let pr = data[srcIdx];
      let pg = data[srcIdx + 1];
      let pb = data[srcIdx + 2];

      const isOuterCloud =
        rng() < PARTICLE_CONFIG.outerCloudRatio * (0.28 + 0.9 * d);

      let px = sx + (rng() - 0.5) * 3.0 * resScale;
      let py = sy + (rng() - 0.5) * 3.0 * resScale;

      if (isOuterCloud) {
        const spreadPow = Math.pow(rng(), 1.85);
        const outwardX =
          sideDir *
            spreadPow *
            width *
            PARTICLE_CONFIG.maxOutwardSpreadX *
            (0.18 + 0.95 * d) +
          (rng() - 0.5) * width * 0.038;
        const outwardY =
          Math.pow(rng(), 1.45) *
          height *
          PARTICLE_CONFIG.maxOutwardSpreadY *
          (0.15 + 0.85 * v);

        px = sx + outwardX;
        py = sy + outwardY;
      } else {
        const jitter = (2.5 + 20 * d) * resScale;
        px = sx + (rng() - 0.5) * jitter;
        py = sy + (rng() - 0.35) * jitter * 0.8;
      }

      if (py < zoneTop || px < -4 || px >= width + 4 || py >= height + 4) {
        continue;
      }

      // Skip particles that drift onto the lower bottom margin too densely
      const pyNorm = (py - zoneTop) / Math.max(1, zoneHeight - 1);
      const bottomKeepProb = 1 - Math.pow(clamp((pyNorm - 0.74) / 0.26, 0, 1), 1.35) * 0.72;
      if (rng() > bottomKeepProb) {
        continue;
      }

      // Keep blacks rich; add subtle charcoal & gray variation mostly on outer/lower dispersed particles
      const luma = 0.299 * pr + 0.587 * pg + 0.114 * pb;
      if (luma < 85 && rng() < PARTICLE_CONFIG.grayToneChance * (0.35 + 0.65 * d)) {
        const toneRoll = rng();
        const grayShade =
          toneRoll < 0.65
            ? lerp(18, 56, rng()) // deep charcoal
            : lerp(58, 108, rng()); // textured mid-gray
        const mix = 0.5 + rng() * 0.45;
        pr = lerp(pr, grayShade, mix);
        pg = lerp(pg, grayShade, mix);
        pb = lerp(pb, grayShade, mix);
      } else if (luma >= 85 && isOuterCloud && rng() < 0.35) {
        // Softly neutralize outer skin-edge specks toward warm charcoal/taupe
        const muted = clamp(luma * 0.45 + 24, 24, 120);
        pr = lerp(pr, muted, 0.55);
        pg = lerp(pg, muted, 0.55);
        pb = lerp(pb, muted, 0.55);
      }

      // Tiny circular grain sizes (~0.5 - 2 px), tapering gently toward the bottom
      const sizeRand = Math.pow(rng(), 1.55);
      const bottomSizeTaper = 1 - Math.pow(pyNorm, 2.0) * 0.28;
      const radius = lerp(minR, maxR, sizeRand) * bottomSizeTaper;

      const distOut =
        Math.hypot(px - sx, py - sy) /
        Math.max(1, width * PARTICLE_CONFIG.maxOutwardSpreadX);
      const outerFade = clamp(1 - distOut * 0.65, 0.18, 1);
      const bottomFade = clamp(1 - Math.pow(pyNorm, 2.2) * 0.68, 0.16, 1);
      const opacity = clamp(
        (0.62 + rng() * 0.38) * outerFade * bottomFade,
        0.12,
        0.98
      );

      splatRoundParticle(
        particleAccum,
        width,
        height,
        zoneTop,
        px,
        py,
        radius,
        pr,
        pg,
        pb,
        opacity
      );
    }
  }

  // 4. Composite eroded base portrait + round particle cloud back into output (only for y >= zoneTop)
  for (let y = zoneTop; y < height; y++) {
    const zy = y - zoneTop;
    const rowOffset = y * width * channels;

    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x * channels;
      const pIdx = (zy * width + x) * 4;

      const baseA = baseAlphaMask[zy * width + x];
      const baseR = data[idx];
      const baseG = data[idx + 1];
      const baseB = data[idx + 2];

      const partPremulR = particleAccum[pIdx];
      const partPremulG = particleAccum[pIdx + 1];
      const partPremulB = particleAccum[pIdx + 2];
      const partA = clamp(particleAccum[pIdx + 3], 0, 1);

      const outA = partA + baseA * (1 - partA);
      if (outA <= 0.002) {
        output[idx] = 0;
        output[idx + 1] = 0;
        output[idx + 2] = 0;
        output[idx + 3] = 0;
        continue;
      }

      const premulR = partPremulR + baseR * baseA * (1 - partA);
      const premulG = partPremulG + baseG * baseA * (1 - partA);
      const premulB = partPremulB + baseB * baseA * (1 - partA);

      output[idx] = clamp(Math.round(premulR / outA), 0, 255);
      output[idx + 1] = clamp(Math.round(premulG / outA), 0, 255);
      output[idx + 2] = clamp(Math.round(premulB / outA), 0, 255);
      output[idx + 3] = clamp(Math.round(outA * 255), 0, 255);
    }
  }

  await mkdir(path.dirname(OUTPUT_IMAGE_PATH), { recursive: true });
  await sharp(output, {
    raw: {
      width,
      height,
      channels,
    },
  })
    .png()
    .toFile(OUTPUT_IMAGE_PATH);

  const edges = sampleDissolvedEdges(
    output,
    width,
    height,
    channels,
    zoneTop,
    ANCHOR_COUNT
  );

  const payload = {
    width,
    height,
    left: edges.left,
    right: edges.right,
  };

  await mkdir(path.dirname(OUTPUT_EDGES_PATH), { recursive: true });
  await writeFile(OUTPUT_EDGES_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");

  console.log(
    `Generated ${OUTPUT_IMAGE_PATH} (${width}x${height}, start=${zoneTop}px, particles=${totalParticles}) and ${OUTPUT_EDGES_PATH} (left=${edges.left.length}, right=${edges.right.length})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
