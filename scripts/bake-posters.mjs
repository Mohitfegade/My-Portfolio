import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const OUT_DIR = path.resolve(process.cwd(), "public/posters");
const MAX_BYTES = 40 * 1024; // 40 KB hard ceiling

const CHROME_FALLBACK =
  "C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe";

const CAPTURES = [
  {
    name: "book-poster-desktop.webp",
    viewport: { width: 1440, height: 900 },
    hash: "#story",
    selector: "#story .passport-stage-band, #story",
    waitMs: 1400,
  },
  {
    name: "book-poster-mobile.webp",
    viewport: { width: 390, height: 844 },
    hash: "#story",
    selector: "#story .passport-stage-band, #story",
    waitMs: 1400,
  },
  {
    name: "projects-poster-desktop.webp",
    viewport: { width: 1440, height: 900 },
    hash: "#projects",
    selector: "#projects .projects-ring-stage, #projects",
    waitMs: 1600,
  },
  {
    name: "projects-poster-mobile.webp",
    viewport: { width: 390, height: 844 },
    hash: "#projects",
    selector: "#projects",
    waitMs: 1600,
  },
];

async function encodeUnderBudget(pngBuffer, targetWidth) {
  let width = targetWidth;
  let best = null;

  for (let pass = 0; pass < 3; pass++) {
    for (let quality = 78; quality >= 28; quality -= 8) {
      const buf = await sharp(pngBuffer)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality, effort: 5 })
        .toBuffer();

      best = { buf, quality, width };
      if (buf.length <= MAX_BYTES) {
        return best;
      }
    }
    width = Math.round(width * 0.8);
  }

  return best;
}

async function main() {
  try {
    const res = await fetch(BASE_URL, { method: "GET" });
    if (!res.ok) {
      console.error(`Server at ${BASE_URL} responded with ${res.status}; aborting.`);
      process.exitCode = 1;
      return;
    }
  } catch (err) {
    console.error(`Server at ${BASE_URL} is not reachable (${err.message}); skipping poster bake.`);
    process.exitCode = 1;
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const executablePath = fs.existsSync(CHROME_FALLBACK)
    ? CHROME_FALLBACK
    : undefined;

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
  });

  try {
    for (const cap of CAPTURES) {
      const context = await browser.newContext({
        viewport: cap.viewport,
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();

      await page.goto(`${BASE_URL}/${cap.hash}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(cap.waitMs);

      // Dismiss preloader overlay if still covering the viewport
      await page.evaluate(() => {
        const preloader = document.querySelector("[data-preloader], .preloader-overlay");
        if (preloader && preloader instanceof HTMLElement) {
          preloader.style.display = "none";
        }
      });

      const locator = page.locator(cap.selector).first();
      await locator.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      const pngBuffer = await locator.screenshot({ type: "png", animations: "allow" });
      const { buf, quality, width } = await encodeUnderBudget(
        pngBuffer,
        cap.viewport.width,
      );

      const outPath = path.join(OUT_DIR, cap.name);
      fs.writeFileSync(outPath, buf);

      const kb = (buf.length / 1024).toFixed(1);
      const ok = buf.length <= MAX_BYTES ? "OK" : "OVER";
      console.log(`${ok}  ${cap.name}  ${kb} KB  (${width}w, q=${quality})`);

      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
