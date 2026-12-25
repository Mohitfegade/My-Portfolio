#!/usr/bin/env node
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const URL = process.env.HERO_TAGS_URL || "http://localhost:3000/";
const EXEC_PATH =
  "C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe";

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: EXEC_PATH,
  });

  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });
  const page = await ctx.newPage();

  await page.addInitScript(() => {
    window.sessionStorage.setItem("msf_preloader_seen_v1", "1");
    window.sessionStorage.setItem("msf_hero_tags_intro_v1", "1");
  });

  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // Start frame sampler for window.__heroTagsDebug.snapshot()
  await page.evaluate(() => {
    window.__tagSamples = new Map();
    window.__maxTagsAlive = 0;
    window.__samplingDone = false;

    const sample = () => {
      if (window.__samplingDone) return;
      const dbg = window.__heroTagsDebug;
      if (dbg) {
        const snap = dbg.snapshot();
        const tags = snap.filter((p) => !p.isConfetti);
        if (tags.length > window.__maxTagsAlive) {
          window.__maxTagsAlive = tags.length;
        }
        const now = performance.now();
        for (const t of tags) {
          let rec = window.__tagSamples.get(t.id);
          if (!rec) {
            rec = {
              id: t.id,
              legibleMs: 0,
              lastAgeMs: t.ageMs,
              maxAgeMs: t.ageMs,
              lifeMs: t.lifeMs,
            };
            window.__tagSamples.set(t.id, rec);
          } else {
            const dAge = Math.max(0, t.ageMs - rec.lastAgeMs);
            if (dAge > 0 && t.alpha >= 0.95 && Math.abs(t.rotationDeg) <= 10) {
              rec.legibleMs += dAge;
            }
            rec.lastAgeMs = t.ageMs;
            if (t.ageMs > rec.maxAgeMs) rec.maxAgeMs = t.ageMs;
          }
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });

  // Sweep smoothly through wide-open cream margins (left & right corners)
  const pathPoints = [
    [100, 110],
    [100, 210],
    [110, 310],
    [220, 140],
    [1820, 110],
    [1820, 220],
    [1800, 340],
    [1680, 140],
  ];
  for (let i = 0; i < pathPoints.length; i += 1) {
    const [x, y] = pathPoints[i];
    await page.mouse.move(x, y, { steps: 5 });
    await page.waitForTimeout(260);
  }

  await page.screenshot({
    path: "C:/Users/Mohit/.gemini/antigravity/brain/3f6645c7-2cd9-4589-b3cb-0892d371937f/hero-tags-2line.png",
  });

  // Wait for tags to complete their full 3.1s life
  await page.waitForTimeout(3400);

  const report = await page.evaluate(() => {
    window.__samplingDone = true;
    const dbg = window.__heroTagsDebug;
    const tags = Array.from(window.__tagSamples.values()).map((r) => ({
      id: r.id,
      legibleDwellMs: Math.round(r.legibleMs),
      totalLifeMs: Math.round(r.maxAgeMs),
      configuredLifeMs: Math.round(r.lifeMs),
    }));
    return {
      viewport: "1920x1080",
      tagBoxSize: dbg ? dbg.tagBoxSize() : null,
      fontSizePx: dbg ? Number(dbg.fontSizePx().toFixed(2)) : null,
      sizeScale: dbg ? Number(dbg.sizeScale().toFixed(3)) : null,
      maxSimultaneousTags: window.__maxTagsAlive,
      tagCount: tags.length,
      tags,
    };
  });

  console.log(JSON.stringify(report, null, 2));
  await browser.close();
}

main().catch((err) => {
  console.error("[measure-hero-tags]", err);
  process.exit(1);
});
