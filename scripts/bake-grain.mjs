import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SIZE = 256;
const MAX_BYTES = 20 * 1024;
const OUT_PATH = path.join(
  process.cwd(),
  "public",
  "story",
  "textures",
  "grain.webp",
);

/** Deterministic Mulberry32 PRNG for reproducible grain baking. */
function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a tileable 2D value-noise lattice of period `period` and samples
 * bilinearly so opposite edges wrap seamlessly.
 */
function createPeriodicNoise(period, rand) {
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) {
    grid[i] = rand();
  }

  return (x, y) => {
    const px = ((x % period) + period) % period;
    const py = ((y % period) + period) % period;
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const tx = px - x0;
    const ty = py - y0;

    const v00 = grid[y0 * period + x0];
    const v10 = grid[y0 * period + x1];
    const v01 = grid[y1 * period + x0];
    const v11 = grid[y1 * period + x1];

    const a = v00 + (v10 - v00) * tx;
    const b = v01 + (v11 - v01) * tx;
    return a + (b - a) * ty;
  };
}

async function main() {
  const rand = mulberry32(0x50617373); // "Pass"

  // 3 octaves of periodic monochrome noise so the 256x256 tile is 100% seamless
  const p1 = 128;
  const p2 = 64;
  const p3 = 32;
  const oct1 = createPeriodicNoise(p1, rand);
  const oct2 = createPeriodicNoise(p2, rand);
  const oct3 = createPeriodicNoise(p3, rand);

  const rgba = Buffer.alloc(SIZE * SIZE * 4);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // Combine octaves centered around 0 (-0.5 .. +0.5)
      const n1 = oct1((x * p1) / SIZE, (y * p1) / SIZE) - 0.5;
      const n2 = oct2((x * p2) / SIZE, (y * p2) / SIZE) - 0.5;
      const n3 = oct3((x * p3) / SIZE, (y * p3) / SIZE) - 0.5;
      const signed = n1 * 0.62 + n2 * 0.26 + n3 * 0.12;

      // Monochrome grain in luma with uniform alpha so WebP compresses cleanly <= 20 KB
      const lum = Math.max(0, Math.min(255, Math.round(128 + signed * 255)));

      const idx = (y * SIZE + x) * 4;
      rgba[idx] = lum;
      rgba[idx + 1] = lum;
      rgba[idx + 2] = lum;
      rgba[idx + 3] = 200;
    }
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

  // Encode WebP and guarantee <= 20 KB
  let buffer = null;
  for (const quality of [78, 70, 62, 52, 42]) {
    const candidate = await sharp(rgba, {
      raw: { width: SIZE, height: SIZE, channels: 4 },
    })
      .webp({
        quality,
        alphaQuality: 100,
        effort: 6,
      })
      .toBuffer();

    buffer = candidate;
    if (candidate.length <= MAX_BYTES) {
      break;
    }
  }

  if (!buffer || buffer.length > MAX_BYTES) {
    throw new Error(
      `Generated grain.webp (${buffer?.length ?? 0} bytes) exceeds ${MAX_BYTES} byte limit`,
    );
  }

  fs.writeFileSync(OUT_PATH, buffer);
  console.log(
    `Baked ${OUT_PATH} (${SIZE}x${SIZE}, ${buffer.length} bytes / ${(buffer.length / 1024).toFixed(2)} KB)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
