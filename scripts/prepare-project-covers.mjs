#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PROJECTS_DIR = path.join(ROOT, "public", "projects");
const TARGET_RATIO = 1.93;
const COVER_MAX_BYTES = 140 * 1024;
const BLUR_MAX_BYTES = 25 * 1024;

async function findCoverSource(dir) {
  const exts = [".png", ".jpg", ".jpeg", ".webp"];
  for (const ext of exts) {
    const p = path.join(dir, `cover-src${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function encodeWebpUnderLimit(pipeline, maxBytes, qualities) {
  let buf = null;
  for (const quality of qualities) {
    buf = await pipeline.clone().webp({ quality, effort: 5 }).toBuffer();
    if (buf.length <= maxBytes) return buf;
  }
  return buf;
}

async function measureBottomLuminance(buffer) {
  const { data, info } = await sharp(buffer)
    .raw()
    .ensureAlpha()
    .toBuffer({ resolveWithObject: true });

  const startY = Math.floor(info.height * 0.55);
  let lumSum = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (let y = startY; y < info.height; y += 2) {
    for (let x = 0; x < info.width; x += 2) {
      const idx = (y * info.width + x) * info.channels;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Relative luminance approximation [0..1]
      lumSum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      rSum += r;
      gSum += g;
      bSum += b;
      count += 1;
    }
  }

  const hex = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");

  return {
    luminance: Number((lumSum / Math.max(1, count)).toFixed(3)),
    dominantColor: `#${hex(rSum / Math.max(1, count))}${hex(gSum / Math.max(1, count))}${hex(bSum / Math.max(1, count))}`,
  };
}

async function processProjectFolder(slug) {
  const dir = path.join(PROJECTS_DIR, slug);
  const srcPath = await findCoverSource(dir);
  if (!srcPath) {
    console.log(`[skip] ${slug}: no cover-src.* found`);
    return true;
  }

  const targetW = 1280;
  const targetH = Math.round(targetW / TARGET_RATIO); // 663

  const coverPipeline = sharp(srcPath).resize({
    width: targetW,
    height: targetH,
    fit: "cover",
    position: "top",
  });

  const coverBuf = await encodeWebpUnderLimit(
    coverPipeline,
    COVER_MAX_BYTES,
    [82, 74, 66, 58, 50, 42],
  );
  const blurPipeline = sharp(coverBuf).resize({ width: 640 }).blur(20);
  const blurBuf = await encodeWebpUnderLimit(
    blurPipeline,
    BLUR_MAX_BYTES,
    [68, 58, 48, 38, 30],
  );

  const stats = await measureBottomLuminance(coverBuf);
  const meta = {
    luminance: stats.luminance,
    dominantColor: stats.dominantColor,
    width: targetW,
    height: targetH,
  };

  fs.writeFileSync(path.join(dir, "cover.webp"), coverBuf);
  fs.writeFileSync(path.join(dir, "cover-blur.webp"), blurBuf);
  fs.writeFileSync(
    path.join(dir, "meta.json"),
    `${JSON.stringify(meta, null, 2)}\n`,
    "utf8",
  );

  let ok = true;
  if (coverBuf.length > COVER_MAX_BYTES) {
    console.error(`[FAIL] ${slug}/cover.webp: ${(coverBuf.length / 1024).toFixed(1)} KB > 140 KB`);
    ok = false;
  } else {
    console.log(`[OK] ${slug}/cover.webp: ${(coverBuf.length / 1024).toFixed(1)} KB`);
  }

  if (blurBuf.length > BLUR_MAX_BYTES) {
    console.error(`[FAIL] ${slug}/cover-blur.webp: ${(blurBuf.length / 1024).toFixed(1)} KB > 25 KB`);
    ok = false;
  } else {
    console.log(`[OK] ${slug}/cover-blur.webp: ${(blurBuf.length / 1024).toFixed(1)} KB`);
  }
  console.log(`[meta] ${slug}:`, JSON.stringify(meta));

  // Optimize gallery shots if present
  const galleryDir = path.join(dir, "gallery");
  if (fs.existsSync(galleryDir)) {
    const files = fs
      .readdirSync(galleryDir)
      .filter((f) => /\.(png|jpe?g)$/i.test(f));
    for (const file of files) {
      const inFile = path.join(galleryDir, file);
      const outName = file.replace(/\.(png|jpe?g)$/i, ".webp");
      const outFile = path.join(galleryDir, outName);
      const gBuf = await sharp(inFile)
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 78, effort: 4 })
        .toBuffer();
      fs.writeFileSync(outFile, gBuf);
      console.log(`[OK] ${slug}/gallery/${outName}: ${(gBuf.length / 1024).toFixed(1)} KB`);
    }
  }

  return ok;
}

async function main() {
  if (!fs.existsSync(PROJECTS_DIR)) {
    console.log("[prepare-project-covers] No public/projects directory found.");
    return;
  }

  const entries = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
  let allOk = true;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const ok = await processProjectFolder(entry.name);
    if (!ok) allOk = false;
  }

  if (!allOk) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[prepare-project-covers]", err);
  process.exit(1);
});
