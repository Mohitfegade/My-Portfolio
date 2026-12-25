#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "preloader");
const REF_DIR = path.join(ROOT, "data", "reference");
const DEFAULT_SRC = path.join(ROOT, "public", "preloderPortfolio.mp4");

function parseArgs(argv) {
  const args = {
    source: DEFAULT_SRC,
    last: 4.5,
    from: null,
    duration: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--last" && argv[i + 1]) {
      args.last = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--from" && argv[i + 1]) {
      args.from = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--duration" && argv[i + 1]) {
      args.duration = Number(argv[i + 1]);
      i += 1;
    } else if (!token.startsWith("--")) {
      args.source = path.resolve(ROOT, token);
    }
  }
  return args;
}

function findBinary(name) {
  const probe = spawnSync(name, ["-version"], { stdio: "ignore" });
  if (probe.status === 0) return name;

  const wingetBase = path.join(
    process.env.LOCALAPPDATA || "",
    "Microsoft",
    "WinGet",
    "Packages",
  );
  if (fs.existsSync(wingetBase)) {
    const stack = [wingetBase];
    while (stack.length > 0) {
      const dir = stack.pop();
      let entries = [];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isFile() && entry.name.toLowerCase() === `${name}.exe`) {
          return full;
        }
        if (entry.isDirectory() && full.split(path.sep).length - wingetBase.split(path.sep).length <= 4) {
          stack.push(full);
        }
      }
    }
  }
  throw new Error(`Could not find ${name}. Install ffmpeg or add it to PATH.`);
}

function run(bin, args, label) {
  const res = spawnSync(bin, args, { encoding: "utf8" });
  if (res.status !== 0) {
    console.error(`[optimize-preloader] ${label} failed:\n${res.stderr || res.stdout}`);
    process.exit(res.status || 1);
  }
  return res.stdout;
}

function toHex(n) {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");
}

async function sampleCornerBg(imagePath) {
  const img = sharp(imagePath).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const ch = info.channels;
  const pad = Math.min(12, Math.floor(Math.min(w, h) * 0.05));
  const corners = [
    [pad, pad],
    [w - 1 - pad, pad],
    [pad, h - 1 - pad],
    [w - 1 - pad, h - 1 - pad],
  ];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  for (const [cx, cy] of corners) {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const x = Math.max(0, Math.min(w - 1, cx + dx));
        const y = Math.max(0, Math.min(h - 1, cy + dy));
        const idx = (y * w + x) * ch;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count += 1;
      }
    }
  }
  return `#${toHex(rSum / count)}${toHex(gSum / count)}${toHex(bSum / count)}`;
}

async function writeOptimizedWebp(pngPath, webpPath, maxWidth = 1280) {
  const qualities = [78, 68, 58, 48, 38];
  let buf = null;
  for (const quality of qualities) {
    buf = await sharp(pngPath)
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toBuffer();
    if (buf.length <= 80 * 1024) break;
  }
  fs.writeFileSync(webpPath, buf);
  return buf.length;
}

function reportSize(label, bytes, warnBytes, maxBytes) {
  const kb = (bytes / 1024).toFixed(1);
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  const status =
    bytes > maxBytes ? "FAIL" : bytes > warnBytes ? "WARN" : "OK";
  console.log(`[${status}] ${label}: ${kb} KB (${mb} MB) [warn>${(warnBytes / 1024).toFixed(0)}KB, max<=${(maxBytes / 1024).toFixed(0)}KB]`);
  return status !== "FAIL";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(args.source)) {
    console.error(`[optimize-preloader] Source file not found: ${args.source}`);
    process.exit(1);
  }

  const ffmpeg = findBinary("ffmpeg");
  const ffprobe = findBinary("ffprobe");

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(REF_DIR, { recursive: true });

  const mp4Out = path.join(OUT_DIR, "preloader.mp4");
  const webmOut = path.join(OUT_DIR, "preloader.webm");
  const firstPng = path.join(OUT_DIR, "_first.tmp.png");
  const lastPng = path.join(OUT_DIR, "_last.tmp.png");
  const firstWebp = path.join(OUT_DIR, "preloader-first.webp");
  const lastWebp = path.join(OUT_DIR, "preloader-last.webp");
  const refPng = path.join(REF_DIR, "preloader-last-frame.png");
  const metaPath = path.join(OUT_DIR, "meta.json");

  const seekArgs = [];
  if (args.from !== null && Number.isFinite(args.from)) {
    seekArgs.push("-ss", String(args.from));
    if (args.duration !== null && Number.isFinite(args.duration)) {
      seekArgs.push("-t", String(args.duration));
    }
  } else {
    seekArgs.push("-sseof", `-${Math.max(0.5, args.last)}`);
  }

  const scaleFilter = "scale='min(1280,iw)':-2,fps=30";

  console.log(`[optimize-preloader] Source: ${args.source}`);
  console.log(`[optimize-preloader] Trim args: ${seekArgs.join(" ")}`);

  // 1. MP4 (H.264, no audio, faststart)
  run(
    ffmpeg,
    [
      "-y",
      ...seekArgs,
      "-i",
      args.source,
      "-vf",
      scaleFilter,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "28",
      "-pix_fmt",
      "yuv420p",
      "-an",
      "-movflags",
      "+faststart",
      mp4Out,
    ],
    "mp4 encode",
  );

  // 2. WebM (VP9, no audio)
  run(
    ffmpeg,
    [
      "-y",
      ...seekArgs,
      "-i",
      args.source,
      "-vf",
      scaleFilter,
      "-c:v",
      "libvpx-vp9",
      "-b:v",
      "0",
      "-crf",
      "36",
      "-row-mt",
      "1",
      "-deadline",
      "good",
      "-cpu-used",
      "2",
      "-an",
      webmOut,
    ],
    "webm encode",
  );

  // 3. Extract first and last frames from the trimmed MP4 so poster/fallback match the exact encoded video
  run(
    ffmpeg,
    ["-y", "-i", mp4Out, "-frames:v", "1", firstPng],
    "first frame extract",
  );
  run(
    ffmpeg,
    ["-y", "-sseof", "-0.1", "-i", mp4Out, "-update", "1", "-frames:v", "1", lastPng],
    "last frame extract",
  );

  fs.copyFileSync(lastPng, refPng);

  const firstSize = await writeOptimizedWebp(firstPng, firstWebp, 1280);
  const lastSize = await writeOptimizedWebp(lastPng, lastWebp, 1280);
  const bg = await sampleCornerBg(lastWebp);

  fs.unlinkSync(firstPng);
  fs.unlinkSync(lastPng);

  const probeJson = run(
    ffprobe,
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,duration",
      "-show_entries",
      "format=duration",
      "-of",
      "json",
      mp4Out,
    ],
    "ffprobe mp4",
  );
  const parsed = JSON.parse(probeJson);
  const stream = parsed.streams?.[0] ?? {};
  const width = Number(stream.width) || 1280;
  const height = Number(stream.height) || 720;
  const durationSec = Number(
    (Number(stream.duration ?? parsed.format?.duration) || 4.5).toFixed(3),
  );

  const meta = { bg, width, height, durationSec };
  fs.writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`, "utf8");

  console.log("[optimize-preloader] meta.json:", JSON.stringify(meta));
  const mp4Size = fs.statSync(mp4Out).size;
  const webmSize = fs.statSync(webmOut).size;

  const okMp4 = reportSize("preloader.mp4", mp4Size, 1.5 * 1024 * 1024, 2 * 1024 * 1024);
  reportSize("preloader.webm", webmSize, 1.5 * 1024 * 1024, 2 * 1024 * 1024);
  const okFirst = reportSize("preloader-first.webp", firstSize, 40 * 1024, 80 * 1024);
  const okLast = reportSize("preloader-last.webp", lastSize, 40 * 1024, 80 * 1024);

  if (!okMp4 || !okFirst || !okLast) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[optimize-preloader]", err);
  process.exit(1);
});
