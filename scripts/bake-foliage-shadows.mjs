import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * ============================================================================
 * BAKED FOLIAGE SHADOW GENERATOR (Sharp + Node.js)
 * Generates static 1920x1080 transparent alpha WebP layers:
 *   - public/story/shadows/foliage-under.webp (soft floor/mat shadow)
 *   - public/story/shadows/foliage-over.webp  (crisper canopy dapple over book)
 *
 * Both layers share identical deterministic seeded leaf geometry so the desk
 * and passport book share a unified sun angle.
 * Run: `node scripts/bake-foliage-shadows.mjs`
 * ============================================================================
 */

const WIDTH = 1920;
const HEIGHT = 1080;
const SEED = 20261217;
const MAX_FILE_BYTES = 120 * 1000; // Strictly <= 120 KB
const FOLIAGE_COLOR = "rgb(8, 45, 22)";

const OUT_DIR = path.resolve("public/story/shadows");
const UNDER_PATH = path.join(OUT_DIR, "foliage-under.webp");
const OVER_PATH = path.join(OUT_DIR, "foliage-over.webp");
const CONFIG_PATH = path.resolve("lib/story/foliageConfig.ts");

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

async function readCoverageTarget() {
  try {
    const raw = await readFile(CONFIG_PATH, "utf8");
    const match = raw.match(/COVERAGE_TARGET:\s*([0-9.]+)/);
    if (match) {
      const parsed = Number.parseFloat(match[1]);
      if (Number.isFinite(parsed) && parsed > 0 && parsed < 1) {
        return parsed;
      }
    }
  } catch {
    // Fall back to default target if config cannot be read
  }
  return 0.25;
}

/**
 * Generates one organic curved leaf silhouette path anchored at (ax, ay)
 * pointing along `angleDeg` with length `len` and width `wid`.
 */
function buildLeafPath({ ax, ay, len, wid, angleDeg, bend = 0.18, asym = 0.12 }) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const px = -sin;
  const py = cos;

  const toWorld = (u, v) => {
    const x = ax + cos * u + px * v;
    const y = ay + sin * u + py * v;
    return `${round1(x)} ${round1(y)}`;
  };

  const tipU = len;
  const tipV = len * bend;

  const c1U = len * 0.28;
  const c1V = wid * (0.66 + asym) + tipV * 0.2;
  const c2U = len * 0.72;
  const c2V = wid * (0.5 + asym * 0.4) + tipV * 0.75;

  const c3U = len * 0.74;
  const c3V = -wid * (0.46 - asym * 0.3) + tipV * 0.75;
  const c4U = len * 0.26;
  const c4V = -wid * (0.6 - asym) + tipV * 0.2;

  return [
    `M ${toWorld(0, 0)}`,
    `C ${toWorld(c1U, c1V)} ${toWorld(c2U, c2V)} ${toWorld(tipU, tipV)}`,
    `C ${toWorld(c3U, c3V)} ${toWorld(c4U, c4V)} ${toWorld(0, 0)}`,
    "Z",
  ].join(" ");
}

/**
 * Generates a fan/spray of organic broad leaves radiating along a branch direction.
 */
function buildBranchSpray(rng, spec) {
  const {
    id,
    originX,
    originY,
    baseAngle,
    leafCount,
    lenRange,
    widRatio,
    spreadDeg,
    stepDist,
    opacity = 1,
    scale = 1,
  } = spec;

  const paths = [];
  const rad = (baseAngle * Math.PI) / 180;

  for (let i = 0; i < leafCount; i++) {
    const t = leafCount > 1 ? i / (leafCount - 1) - 0.5 : 0;
    const progress = leafCount > 1 ? i / (leafCount - 1) : 0.5;
    const jitterAngle = (rng() - 0.5) * 7;
    const angleDeg = baseAngle + t * spreadDeg + jitterAngle;

    const advance = progress * stepDist * scale;
    const lateral = (rng() - 0.5) * 20 * scale;
    const ax = originX + Math.cos(rad) * advance - Math.sin(rad) * lateral;
    const ay = originY + Math.sin(rad) * advance + Math.cos(rad) * lateral;

    const len =
      (lenRange[0] + rng() * (lenRange[1] - lenRange[0])) *
      scale *
      (1 - Math.abs(t) * 0.14);
    const wid = len * (widRatio + (rng() - 0.5) * 0.04);
    const bend = (rng() - 0.5) * 0.22 + t * 0.08;
    const asym = (rng() - 0.5) * 0.16;

    paths.push(buildLeafPath({ ax, ay, len, wid, angleDeg, bend, asym }));
  }

  return {
    id,
    opacity,
    d: paths.join(" "),
  };
}

/**
 * Builds deterministic shared leaf cluster geometry on a 1920x1080 canvas.
 * Framing matches the original sunlit corner canopy + gentle dappled mid-clusters
 * while covering ~25% of the viewport.
 */
function buildLeafClusters(coverageScale = 1) {
  const rng = createRng(SEED);

  const clusterSpecs = [
    // Top-left primary corner canopy
    {
      id: "tl-main",
      originX: -45,
      originY: -25,
      baseAngle: 33,
      leafCount: 4,
      lenRange: [340, 445],
      widRatio: 0.28,
      spreadDeg: 58,
      stepDist: 165,
      opacity: 1,
    },
    {
      id: "tl-mid-spray",
      originX: 280,
      originY: -25,
      baseAngle: 44,
      leafCount: 3,
      lenRange: [260, 340],
      widRatio: 0.27,
      spreadDeg: 44,
      stepDist: 165,
      opacity: 0.94,
    },
    {
      id: "upper-center-dapple",
      originX: 675,
      originY: 48,
      baseAngle: 38,
      leafCount: 2,
      lenRange: [195, 250],
      widRatio: 0.27,
      spreadDeg: 34,
      stepDist: 125,
      opacity: 0.78,
    },

    // Top-right primary corner canopy
    {
      id: "tr-main",
      originX: 1965,
      originY: -25,
      baseAngle: 147,
      leafCount: 4,
      lenRange: [345, 450],
      widRatio: 0.28,
      spreadDeg: 58,
      stepDist: 165,
      opacity: 1,
    },
    {
      id: "tr-mid-branch",
      originX: 1615,
      originY: 165,
      baseAngle: 152,
      leafCount: 2,
      lenRange: [230, 300],
      widRatio: 0.26,
      spreadDeg: 40,
      stepDist: 130,
      opacity: 0.88,
    },

    // Mid-left & mid-right outer sprays
    {
      id: "mid-left-spray",
      originX: -45,
      originY: 410,
      baseAngle: 8,
      leafCount: 3,
      lenRange: [255, 345],
      widRatio: 0.27,
      spreadDeg: 46,
      stepDist: 115,
      opacity: 0.94,
    },
    {
      id: "mid-right-edge",
      originX: 1965,
      originY: 485,
      baseAngle: 172,
      leafCount: 2,
      lenRange: [245, 320],
      widRatio: 0.27,
      spreadDeg: 36,
      stepDist: 110,
      opacity: 0.92,
    },

    // Gentle dappled mid-clusters (sparse so book pages stay readable)
    {
      id: "mid-center-dapple",
      originX: 1150,
      originY: 360,
      baseAngle: 28,
      leafCount: 2,
      lenRange: [175, 225],
      widRatio: 0.27,
      spreadDeg: 30,
      stepDist: 120,
      opacity: 0.72,
    },

    // Bottom-left primary corner canopy
    {
      id: "bl-main",
      originX: -45,
      originY: 1105,
      baseAngle: -35,
      leafCount: 4,
      lenRange: [340, 445],
      widRatio: 0.28,
      spreadDeg: 58,
      stepDist: 165,
      opacity: 1,
    },
    {
      id: "bl-dapple",
      originX: 430,
      originY: 945,
      baseAngle: -34,
      leafCount: 2,
      lenRange: [195, 250],
      widRatio: 0.27,
      spreadDeg: 32,
      stepDist: 125,
      opacity: 0.78,
    },

    // Bottom-right primary corner canopy
    {
      id: "br-main",
      originX: 1965,
      originY: 1095,
      baseAngle: -146,
      leafCount: 3,
      lenRange: [330, 430],
      widRatio: 0.28,
      spreadDeg: 54,
      stepDist: 160,
      opacity: 1,
    },
  ];

  return clusterSpecs.map((spec) =>
    buildBranchSpray(rng, { ...spec, scale: coverageScale }),
  );
}

function buildSvgDocument(clusters, blurStdDev) {
  const pathsMarkup = clusters
    .map(
      (cluster) =>
        `    <path d="${cluster.d}" opacity="${round1(cluster.opacity)}" data-cluster="${cluster.id}" />`,
    )
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <filter id="foliage-blur" filterUnits="userSpaceOnUse" x="-160" y="-160" width="${WIDTH + 320}" height="${HEIGHT + 320}" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="${blurStdDev}" />
    </filter>
  </defs>
  <g fill="${FOLIAGE_COLOR}" filter="url(#foliage-blur)">
${pathsMarkup}
  </g>
</svg>`;
}

/**
 * Measures fraction of pixels covered by foliage (alpha > 12) and effective
 * alpha-weighted coverage across the 1920x1080 raster.
 */
async function measureCoverage(svgString) {
  const { data, info } = await sharp(Buffer.from(svgString))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const totalPixels = info.width * info.height;
  let coveredPixels = 0;
  let alphaSum = 0;

  for (let i = 3; i < data.length; i += 4) {
    const a = data[i];
    if (a > 12) coveredPixels += 1;
    alphaSum += a / 255;
  }

  return {
    width: info.width,
    height: info.height,
    channels: info.channels,
    pixelCoverage: coveredPixels / totalPixels,
    alphaCoverage: alphaSum / totalPixels,
  };
}

async function calibrateScaleForTarget(targetCoverage) {
  let scale = 1.0;
  for (let step = 0; step < 3; step++) {
    const clusters = buildLeafClusters(scale);
    const probeSvg = buildSvgDocument(clusters, 10.5);
    const stats = await measureCoverage(probeSvg);
    const ratio = targetCoverage / Math.max(0.01, stats.pixelCoverage);
    if (Math.abs(stats.pixelCoverage - targetCoverage) <= 0.015) {
      return { scale, stats };
    }
    scale *= Math.sqrt(ratio);
  }
  const clusters = buildLeafClusters(scale);
  const probeSvg = buildSvgDocument(clusters, 10.5);
  return { scale, stats: await measureCoverage(probeSvg) };
}

async function bakeLayer({ name, outPath, clusters, blurStdDev }) {
  const svg = buildSvgDocument(clusters, blurStdDev);
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Clean unpremultiplication RGB fringes from librsvg blur and quantize alpha
  // to 64 levels (step=4; <0.006 opacity step after CSS opacity) so WebP
  // compresses cleanly under 120 KB at quality=82, alphaQuality=90, effort=6.
  const ALPHA_STEP = 4;
  for (let i = 0; i < data.length; i += 4) {
    const quantized = Math.min(
      255,
      Math.round(data[i + 3] / ALPHA_STEP) * ALPHA_STEP,
    );
    if (quantized === 0) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    } else {
      data[i] = 8;
      data[i + 1] = 45;
      data[i + 2] = 22;
      data[i + 3] = quantized;
    }
  }

  const webpBuffer = await sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: info.channels,
    },
  })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toBuffer();

  await writeFile(outPath, webpBuffer);

  const meta = await sharp(webpBuffer).metadata();
  const fileStat = await stat(outPath);
  const coverage = await measureCoverage(svg);

  console.log(
    `  - ${name}: ${(fileStat.size / 1024).toFixed(2)} KB (${fileStat.size} B), blur=${blurStdDev}, coverage=${(coverage.pixelCoverage * 100).toFixed(1)}% (alpha-weighted ${(coverage.alphaCoverage * 100).toFixed(1)}%)`,
  );

  if (meta.width !== WIDTH || meta.height !== HEIGHT) {
    throw new Error(
      `${name}: expected ${WIDTH}x${HEIGHT}, got ${meta.width}x${meta.height}`,
    );
  }
  if (!meta.hasAlpha) {
    throw new Error(`${name}: expected transparent alpha channel`);
  }
  if (fileStat.size > MAX_FILE_BYTES) {
    throw new Error(
      `${name}: size ${fileStat.size} bytes exceeds limit ${MAX_FILE_BYTES} bytes`,
    );
  }

  return {
    name,
    outPath,
    bytes: fileStat.size,
  };
}

async function main() {
  const coverageTarget = await readCoverageTarget();
  await mkdir(OUT_DIR, { recursive: true });

  const { scale } = await calibrateScaleForTarget(coverageTarget);
  const sharedClusters = buildLeafClusters(scale);

  console.log(
    `Baking foliage shadows (target=${(coverageTarget * 100).toFixed(0)}%, scale=${scale.toFixed(3)}):`,
  );

  await bakeLayer({
    name: "foliage-under",
    outPath: UNDER_PATH,
    clusters: sharedClusters,
    blurStdDev: 11,
  });

  await bakeLayer({
    name: "foliage-over",
    outPath: OVER_PATH,
    clusters: sharedClusters,
    blurStdDev: 10,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
