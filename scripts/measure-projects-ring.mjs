import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const ARTIFACT_DIR =
  process.env.ARTIFACT_DIR ||
  "C:/Users/Mohit/.gemini/antigravity/brain/3f6645c7-2cd9-4589-b3cb-0892d371937f";

const CHROME_FALLBACK =
  "C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe";

const WIDE_TARGETS = {
  frontLeft: 0.217,
  frontRight: 0.783,
  leftLeft: 0.042,
  leftRight: 0.186,
  rightLeft: 0.814,
  rightRight: 0.958,
};

const TABLET_TARGETS = {
  frontLeft: 0.11,
  frontRight: 0.89,
  leftLeft: 0.0,
  leftRight: 0.08,
  rightLeft: 0.92,
  rightRight: 1.0,
};

const VIEWPORTS = [
  { w: 1920, h: 1080, mode: "wide", shot: "projects-ring-1920.png" },
  { w: 1440, h: 900, mode: "wide", shot: "projects-ring-1440.png" },
  { w: 1366, h: 768, mode: "wide" },
  { w: 1280, h: 720, mode: "wide" },
  { w: 1024, h: 768, mode: "wide" },
  { w: 768, h: 1024, mode: "tablet" },
];

const TOL = 0.015;

async function main() {
  const executablePath = fs.existsSync(CHROME_FALLBACK)
    ? CHROME_FALLBACK
    : undefined;

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
  });

  let anyFail = false;

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    console.log("Measuring Projects Cylinder Ring on", `${BASE_URL}/dev/projects-lab`);
    console.log("Tolerance: +-0.015 of viewport width\n");

    await page.goto(`${BASE_URL}/dev/projects-lab`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.waitForTimeout(1400); // Allow ResizeObserver + intro spin to settle

      // Force settle onto angle 0 if needed via click on first dot
      const tab0 = page.locator('[role="tab"]').first();
      if (await tab0.count()) {
        await tab0.click();
        await page.waitForTimeout(1000);
      }

      const snap = await page.evaluate(() => {
        const api = window.__projectsRing;
        if (!api || typeof api.getProjectedRects !== "function") return null;
        return api.getProjectedRects();
      });

      if (!snap || !snap.front || !snap.left || !snap.right) {
        console.log(`FAIL ${vp.w}x${vp.h}: __projectsRing hook missing or incomplete`);
        anyFail = true;
        continue;
      }

      const targets = vp.mode === "tablet" ? TABLET_TARGETS : WIDE_TARGETS;
      const checks = [
        ["frontL", snap.front.leftNorm, targets.frontLeft],
        ["frontR", snap.front.rightNorm, targets.frontRight],
        ["leftL", snap.left.leftNorm, targets.leftLeft],
        ["leftR", snap.left.rightNorm, targets.leftRight],
        ["rightL", snap.right.leftNorm, targets.rightLeft],
        ["rightR", snap.right.rightNorm, targets.rightRight],
      ];

      const fails = checks.filter(([, a, t]) => Math.abs(a - t) > TOL);
      const status = fails.length === 0 ? "PASS" : "FAIL";
      if (fails.length > 0) anyFail = true;

      console.log(
        `${status}  ${vp.w}x${vp.h} (${vp.mode})  ` +
          `front=[${snap.front.leftNorm.toFixed(3)}, ${snap.front.rightNorm.toFixed(3)}] ` +
          `left=[${snap.left.leftNorm.toFixed(3)}, ${snap.left.rightNorm.toFixed(3)}] ` +
          `right=[${snap.right.leftNorm.toFixed(3)}, ${snap.right.rightNorm.toFixed(3)}] ` +
          `fH=${snap.front.rightEdgeHeightRatio.toFixed(3)}`,
      );

      if (vp.shot && fs.existsSync(ARTIFACT_DIR)) {
        // Hide target guides for clean visual inspection
        const guidesBtn = page.getByRole("button", { name: /Target Guides/i });
        if (await guidesBtn.count()) {
          const text = await guidesBtn.innerText();
          if (text.includes("ON")) {
            await guidesBtn.click();
            await page.waitForTimeout(150);
          }
        }
        const stage = page.locator(".projects-ring-stage");
        await stage.scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, vp.shot),
          fullPage: false,
        });
      }
    }

    // Also capture the real home page #projects section at 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/#projects`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1600);
    const homeSection = page.locator("#projects");
    if (await homeSection.count()) {
      await homeSection.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1400);
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, "projects-home-1440.png"),
        fullPage: false,
      });
    }
  } finally {
    await browser.close();
  }

  if (anyFail) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
