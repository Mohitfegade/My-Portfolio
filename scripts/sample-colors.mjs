import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const CANDIDATES = [
  "real-live.png",
  "data/reference/real-live.png",
  "data/reference/passport/real-live.png",
  "data/reference/passport/ai-studio-2026-builder-passport-1.png",
];

const target = CANDIDATES.find((p) => fs.existsSync(path.resolve(p)));
if (!target) {
  console.error("No reference screenshot found.");
  process.exit(1);
}

const { data, info } = await sharp(target)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

function sampleAvg(nx, ny, radius = 3) {
  const cx = Math.min(info.width - 1, Math.max(0, Math.round(nx * (info.width - 1))));
  const cy = Math.min(info.height - 1, Math.max(0, Math.round(ny * (info.height - 1))));
  let r = 0, g = 0, b = 0, n = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = Math.min(info.width - 1, Math.max(0, cx + dx));
      const y = Math.min(info.height - 1, Math.max(0, cy + dy));
      const idx = (y * info.width + x) * info.channels;
      r += data[idx];
      g += data[idx + 1];
      b += data[idx + 2];
      n++;
    }
  }
  const mr = Math.round(r / n);
  const mg = Math.round(g / n);
  const mb = Math.round(b / n);
  const hex = `#${[mr, mg, mb].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return { rgb: `rgb(${mr}, ${mg}, ${mb})`, hex, r: mr, g: mg, b: mb };
}

const points = {
  source: target,
  dimensions: `${info.width}x${info.height}`,
  center: sampleAvg(0.5, 0.5),
  midEdges: {
    top: sampleAvg(0.5, 0.04),
    right: sampleAvg(0.96, 0.5),
    bottom: sampleAvg(0.5, 0.96),
    left: sampleAvg(0.04, 0.5),
  },
  corners: {
    topLeft: sampleAvg(0.02, 0.02),
    topRight: sampleAvg(0.98, 0.02),
    bottomLeft: sampleAvg(0.02, 0.98),
    bottomRight: sampleAvg(0.98, 0.98),
  },
  matUnshadowed: {
    spot1: sampleAvg(0.5, 0.06),
    spot2: sampleAvg(0.68, 0.36),
    spot3: sampleAvg(0.24, 0.58),
  },
  coverLeather: {
    highlightTop: sampleAvg(0.45, 0.25),
    mid: sampleAvg(0.5, 0.5),
    edgeBottomRight: sampleAvg(0.58, 0.72),
  },
};

console.log(JSON.stringify(points, null, 2));
