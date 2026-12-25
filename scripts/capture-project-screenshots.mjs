#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = process.cwd();
const FORCE = process.argv.includes("--force");

const TARGETS = [
  {
    slug: "precious",
    url: "https://precious.preciousofficial-co.workers.dev/",
    waitForVideo: true,
  },
  {
    slug: "gst-saathi",
    url: "https://cagent-dusky.vercel.app/",
    waitForVideo: false,
  },
  {
    slug: "snake-game",
    url: "https://snake-game-five-phi-19.vercel.app/",
    waitForVideo: false,
  },
];

function findChrome() {
  const candidates = [
    "C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function captureProject(browser, target) {
  const dir = path.join(ROOT, "public", "projects", target.slug);
  const galleryDir = path.join(dir, "gallery");
  fs.mkdirSync(galleryDir, { recursive: true });

  const coverPath = path.join(dir, "cover-src.png");
  if (fs.existsSync(coverPath) && !FORCE) {
    console.log(`[skip] ${target.slug}: cover-src.png already exists (use --force to overwrite)`);
    return;
  }

  const ctx = await browser.newContext({
    viewport: { width: 1600, height: 830 },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();

  try {
    console.log(`[capture] ${target.slug}: loading ${target.url}`);
    await page.goto(target.url, { waitUntil: "networkidle", timeout: 45000 });

    if (target.waitForVideo) {
      await page
        .evaluate(async () => {
          const video = document.querySelector("video");
          if (!video) return;
          if (video.paused) {
            try {
              await video.play();
            } catch {}
          }
          await new Promise((r) => setTimeout(r, 800));
        })
        .catch(() => {});
    }

    await page.waitForTimeout(2500);
    await page.screenshot({ path: coverPath, fullPage: false });
    console.log(`[ok] ${target.slug}: saved cover-src.png`);

    const docHeight = await page.evaluate(
      () => document.documentElement.scrollHeight || document.body.scrollHeight || 0,
    );
    const maxScroll = Math.max(0, docHeight - 830);

    const scrollFractions = [0.9, 1.8, 2.7];
    let savedShots = 0;
    for (let i = 0; i < scrollFractions.length; i += 1) {
      const targetY = Math.round(scrollFractions[i] * 830);
      if (targetY > maxScroll + 120 || maxScroll < 250) break;
      await page.evaluate((y) => window.scrollTo(0, y), Math.min(targetY, maxScroll));
      await page.waitForTimeout(700);
      const shotPath = path.join(galleryDir, `shot-${i + 1}.png`);
      await page.screenshot({ path: shotPath, fullPage: false });
      savedShots += 1;
    }
    console.log(`[ok] ${target.slug}: saved ${savedShots} gallery shot(s)`);
  } catch (err) {
    console.error(`[fail] ${target.slug}: could not load ${target.url} — ${err.message}`);
  } finally {
    await ctx.close();
  }
}

async function main() {
  const executablePath = findChrome();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  for (const target of TARGETS) {
    await captureProject(browser, target);
  }

  await browser.close();
}

main().catch((err) => {
  console.error("[capture-project-screenshots]", err);
  process.exit(1);
});
