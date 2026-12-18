import { stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Pre-bakes the leather cover base color, multiply texture, and 48% overlay
 * relief grain into single 512x512 seamless WebP tiles so CSS never needs
 * runtime `background-blend-mode` or `mix-blend-mode` inside the book DOM.
 *
 * Usage: node scripts/bake-leather.mjs
 */

const TILE_SIZE = 512;
const RELIEF_OPACITY = 0.48;
const TEXTURES_DIR = path.resolve("public/story/textures");

const VARIANTS = [
  {
    name: "navy",
    baseRgb: [0x30, 0x41, 0x78], // #304178
    multiplyWeight: 1.0,
    input: path.join(TEXTURES_DIR, "leather-navy.webp"),
    output: path.join(TEXTURES_DIR, "leather-navy-baked.webp"),
  },
  {
    name: "ink",
    baseRgb: [0x1b, 0x18, 0x15], // #1b1815
    multiplyWeight: 0.35,
    input: path.join(TEXTURES_DIR, "leather-ink.webp"),
    output: path.join(TEXTURES_DIR, "leather-ink-baked.webp"),
  },
];

const RELIEF_INPUT = path.join(TEXTURES_DIR, "leather-relief.webp");

function overlayChannel(base, blend) {
  return base < 0.5
    ? 2 * base * blend
    : 1 - 2 * (1 - base) * (1 - blend);
}

async function loadResizedRgb(filePath) {
  const { data } = await sharp(filePath)
    .resize(TILE_SIZE, TILE_SIZE, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data;
}

async function bakeVariant(variant, reliefData) {
  const texData = await loadResizedRgb(variant.input);
  const out = Buffer.allocUnsafe(TILE_SIZE * TILE_SIZE * 3);
  const [br, bg, bb] = variant.baseRgb;
  const baseNorm = [br / 255, bg / 255, bb / 255];

  const weight = variant.multiplyWeight ?? 1.0;

  for (let i = 0; i < texData.length; i += 3) {
    for (let c = 0; c < 3; c += 1) {
      const texNorm = texData[i + c] / 255;
      const multiplied =
        texNorm * (1 - weight) + baseNorm[c] * texNorm * weight;
      const relief = reliefData[i + c] / 255;
      const overlaid = overlayChannel(multiplied, relief);
      const mixed =
        multiplied * (1 - RELIEF_OPACITY) + overlaid * RELIEF_OPACITY;
      out[i + c] = Math.max(0, Math.min(255, Math.round(mixed * 255)));
    }
  }

  await sharp(out, {
    raw: { width: TILE_SIZE, height: TILE_SIZE, channels: 3 },
  })
    .webp({ quality: 82, effort: 6 })
    .toFile(variant.output);

  const info = await stat(variant.output);
  console.log(
    `Baked ${variant.name}: ${path.relative(process.cwd(), variant.output)} (${(
      info.size / 1024
    ).toFixed(1)} KB)`,
  );
}

async function main() {
  const reliefData = await loadResizedRgb(RELIEF_INPUT);
  for (const variant of VARIANTS) {
    await bakeVariant(variant, reliefData);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
