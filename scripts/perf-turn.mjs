import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function findFallbackBrowserExecutable() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  const msPlaywrightDir = path.join(localAppData, "ms-playwright");
  if (fs.existsSync(msPlaywrightDir)) {
    const entries = fs.readdirSync(msPlaywrightDir).sort().reverse();
    for (const dir of entries) {
      if (dir.startsWith("chromium_headless_shell-")) {
        const exe = path.join(msPlaywrightDir, dir, "chrome-headless-shell-win64", "chrome-headless-shell.exe");
        if (fs.existsSync(exe)) return exe;
      }
      if (dir.startsWith("chromium-")) {
        const exe = path.join(msPlaywrightDir, dir, "chrome-win64", "chrome.exe");
        if (fs.existsSync(exe)) return exe;
      }
    }
  }
  const sysCandidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const exe of sysCandidates) {
    if (fs.existsSync(exe)) return exe;
  }
  return null;
}

async function launchChromium() {
  const launchOpts = {
    headless: true,
    args: [
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
    ],
  };
  try {
    return await chromium.launch(launchOpts);
  } catch (err) {
    const fallback = findFallbackBrowserExecutable();
    if (!fallback) throw err;
    return await chromium.launch({ ...launchOpts, executablePath: fallback });
  }
}

function parseArgs(argv) {
  const args = {
    url: "http://localhost:3000/dev/flip-lab",
    baseline: false,
    turns: 20,
    drags: 10,
    quality: "AUTO",
    json: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--url" && argv[i + 1]) {
      args.url = argv[++i];
    } else if (a === "--baseline") {
      args.baseline = true;
    } else if (a === "--turns" && argv[i + 1]) {
      args.turns = Math.max(1, parseInt(argv[++i], 10) || 20);
    } else if (a === "--drags" && argv[i + 1]) {
      args.drags = Math.max(0, parseInt(argv[++i], 10) || 10);
    } else if (a === "--quality" && argv[i + 1]) {
      args.quality = argv[++i].toUpperCase();
    } else if (a === "--json" && argv[i + 1]) {
      args.json = argv[++i];
    }
  }
  return args;
}

function percentile(values, q) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[idx];
}

function summarizeRuns(label, runs) {
  const p50Ms = percentile(
    runs.map((r) => r.p50Ms),
    0.5,
  );
  const p95Ms = percentile(
    runs.map((r) => r.p95Ms),
    0.95,
  );
  const maxMs = runs.reduce((m, r) => Math.max(m, r.maxMs), 0);
  const dropped = runs.reduce((s, r) => s + r.droppedFrames, 0);
  const over50Frames = runs.reduce((s, r) => s + (r.over50Frames ?? (r.maxMs > 50 ? 1 : 0)), 0);
  const jsMaxMs = runs.reduce((m, r) => Math.max(m, r.maxJsMs), 0);
  const startLatencyMs = runs.reduce((m, r) => Math.max(m, r.startLatencyMs), 0);
  const domDelta = runs.reduce(
    (m, r) => {
      const d = r.domNodesAfter - r.domNodesBefore;
      return Math.abs(d) > Math.abs(m) ? d : m;
    },
    0,
  );

  return {
    label,
    count: runs.length,
    p50Ms: Number(p50Ms.toFixed(2)),
    p95Ms: Number(p95Ms.toFixed(2)),
    maxMs: Number(maxMs.toFixed(2)),
    dropped,
    over50Frames,
    jsMaxMs: Number(jsMaxMs.toFixed(2)),
    startLatencyMs: Number(startLatencyMs.toFixed(2)),
    domDelta,
  };
}

function printAsciiTable(rows) {
  const headers = [
    "Suite",
    "Runs",
    "p50(ms)",
    "p95(ms)",
    "max(ms)",
    "Dropped",
    ">50ms",
    "jsMax(ms)",
    "startLat(ms)",
    "domDelta",
  ];
  const matrix = [
    headers,
    ...rows.map((r) => [
      r.label,
      String(r.count),
      r.p50Ms.toFixed(2),
      r.p95Ms.toFixed(2),
      r.maxMs.toFixed(2),
      String(r.dropped),
      String(r.over50Frames),
      r.jsMaxMs.toFixed(2),
      r.startLatencyMs.toFixed(2),
      String(r.domDelta),
    ]),
  ];

  const widths = headers.map((_, col) =>
    Math.max(...matrix.map((row) => row[col].length)),
  );
  const sep = "+" + widths.map((w) => "-".repeat(w + 2)).join("+") + "+";
  const formatRow = (row) =>
    "| " +
    row
      .map((cell, i) => (i === 0 ? cell.padEnd(widths[i]) : cell.padStart(widths[i])))
      .join(" | ") +
    " |";

  console.log(sep);
  console.log(formatRow(matrix[0]));
  console.log(sep);
  for (let i = 1; i < matrix.length; i++) {
    console.log(formatRow(matrix[i]));
  }
  console.log(sep);
}

async function installFallbackHarness(page) {
  await page.addInitScript(() => {
    const origRaf = window.requestAnimationFrame.bind(window);
    const harness = {
      active: false,
      triggerTs: 0,
      firstFrameRecorded: false,
      startLatencyMs: 0,
      currentFrameTs: -1,
      currentFrameJs: 0,
      domNodesBefore: 0,
      frameDeltas: [],
      jsSamples: [],
      over50Frames: 0,
      longTasks: 0,
      start() {
        this.active = true;
        this.triggerTs = performance.now();
        this.firstFrameRecorded = false;
        this.startLatencyMs = 0;
        this.currentFrameTs = -1;
        this.currentFrameJs = 0;
        this.domNodesBefore = document.getElementsByTagName("*").length;
        this.frameDeltas = [];
        this.jsSamples = [];
        this.over50Frames = 0;
        this.longTasks = 0;
      },
      stop() {
        if (this.active && this.currentFrameTs > 0) {
          this.jsSamples.push(this.currentFrameJs);
        }
        this.active = false;
        const domNodesAfter = document.getElementsByTagName("*").length;
        const samples = this.frameDeltas.length;
        const sorted = this.frameDeltas.slice().sort((a, b) => a - b);
        const pct = (q) => {
          if (!sorted.length) return 0;
          const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
          return sorted[idx];
        };
        let droppedFrames = 0;
        let over24 = 0;
        for (const d of this.frameDeltas) {
          if (d > 24) over24 += 1;
          const missed = Math.round(d / (1000 / 60)) - 1;
          if (missed > 0) droppedFrames += missed;
        }
        let maxJsMs = 0;
        let sumJsMs = 0;
        for (const j of this.jsSamples) {
          if (j > maxJsMs) maxJsMs = j;
          sumJsMs += j;
        }
        return {
          samples,
          p50Ms: Number(pct(0.5).toFixed(2)),
          p95Ms: Number(pct(0.95).toFixed(2)),
          maxMs: Number((samples ? sorted[samples - 1] : 0).toFixed(2)),
          droppedFrames,
          over24MsRatio: samples ? Number((over24 / samples).toFixed(4)) : 0,
          over50Frames: this.over50Frames,
          longTasks: this.longTasks,
          maxJsMs: Number(maxJsMs.toFixed(2)),
          meanJsMs: Number((this.jsSamples.length ? sumJsMs / this.jsSamples.length : 0).toFixed(2)),
          startLatencyMs: Number(this.startLatencyMs.toFixed(2)),
          domNodesBefore: this.domNodesBefore,
          domNodesAfter,
        };
      },
    };

    try {
      if (
        typeof PerformanceObserver !== "undefined" &&
        (!PerformanceObserver.supportedEntryTypes ||
          PerformanceObserver.supportedEntryTypes.includes("longtask"))
      ) {
        const obs = new PerformanceObserver((list) => {
          if (harness.active) {
            harness.longTasks += list.getEntries().length;
          }
        });
        obs.observe({ entryTypes: ["longtask"] });
      }
    } catch {
      // Ignore if longtask unsupported
    }

    window.requestAnimationFrame = function (cb) {
      return origRaf((ts) => {
        const now = performance.now();
        if (harness.active) {
          if (!harness.firstFrameRecorded) {
            harness.firstFrameRecorded = true;
            harness.startLatencyMs = Math.max(0, now - harness.triggerTs);
            harness.currentFrameTs = ts;
            harness.currentFrameJs = 0;
          } else if (ts > harness.currentFrameTs) {
            const delta = Math.max(0, ts - harness.currentFrameTs);
            harness.frameDeltas.push(delta);
            harness.jsSamples.push(harness.currentFrameJs);
            if (delta > 50) harness.over50Frames += 1;
            harness.currentFrameTs = ts;
            harness.currentFrameJs = 0;
          }
        }
        const jsStart = performance.now();
        try {
          cb(ts);
        } finally {
          if (harness.active) {
            harness.currentFrameJs += Math.max(0, performance.now() - jsStart);
          }
        }
      });
    };

    window.__PERF_HARNESS__ = harness;
  });
}

async function setDirection(page, wantedDir) {
  const dirBtn = page.locator("button", { hasText: /^Dir:/ }).first();
  const txt = (await dirBtn.textContent()) || "";
  const isForward = txt.includes("Forward");
  if ((wantedDir === 1 && !isForward) || (wantedDir === -1 && isForward)) {
    await dirBtn.click();
  }
}

async function maybeSetQuality(page, quality) {
  if (!quality) return false;
  const selector = `[data-perf-quality="${quality}"]`;
  const btn = page.locator(selector).first();
  if ((await btn.count()) > 0) {
    await btn.click();
    await page.waitForTimeout(150);
    return true;
  }
  return false;
}

async function runPlayTurn(page) {
  const prevHistLen = await page.evaluate(
    () => window.__BOOK_PERF_HISTORY__?.length ?? 0,
  );
  await page.evaluate(() => window.__PERF_HARNESS__.start());

  const playBtn = page.locator("button", { hasText: /Play Turn|Turning/i }).first();
  await playBtn.click();

  await page.waitForFunction(
    () => {
      const btns = Array.from(document.querySelectorAll("button"));
      return btns.some((b) => /Play Turn/i.test(b.textContent || ""));
    },
    null,
    { timeout: 20000 },
  );

  // Allow endTurnProbe / final rAF to flush
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

  const probeResult = await page.evaluate((prevLen) => {
    const harnessSummary = window.__PERF_HARNESS__.stop();
    const hist = window.__BOOK_PERF_HISTORY__;
    if (Array.isArray(hist) && hist.length > prevLen && window.__BOOK_PERF_LAST__) {
      return {
        ...window.__BOOK_PERF_LAST__,
        over50Frames: harnessSummary.over50Frames,
        source: "perfProbe",
      };
    }
    return { ...harnessSummary, source: "harness" };
  }, prevHistLen);

  return probeResult;
}

async function runSlowDrag(page, index) {
  const slider = page.locator('input[type="range"]').first();
  const box = await slider.boundingBox();
  if (!box) throw new Error("Scrub range slider not found");

  const forward = index % 2 === 0;
  const startX = forward ? box.x + 4 : box.x + box.width - 4;
  const endX = forward ? box.x + box.width - 4 : box.x + 4;
  const y = box.y + box.height / 2;

  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.waitForTimeout(30);

  await page.evaluate(() => window.__PERF_HARNESS__.start());
  const steps = 42; // ~750ms <= 900ms sweep
  const stepDelayMs = 16;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const curX = startX + (endX - startX) * t;
    await page.mouse.move(curX, y);
    await page.waitForTimeout(stepDelayMs);
  }
  await page.mouse.up();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

  const summary = await page.evaluate(() => ({
    ...window.__PERF_HARNESS__.stop(),
    source: "harness-drag",
  }));
  return summary;
}

async function runThrottleSuite(page, cdp, rate, args, qualityLabel) {
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await page.waitForTimeout(150);

  const fwdRuns = [];
  await setDirection(page, 1);
  for (let i = 0; i < args.turns; i++) {
    fwdRuns.push(await runPlayTurn(page));
  }

  const bwdRuns = [];
  await setDirection(page, -1);
  for (let i = 0; i < args.turns; i++) {
    bwdRuns.push(await runPlayTurn(page));
  }

  const dragRuns = [];
  for (let i = 0; i < args.drags; i++) {
    dragRuns.push(await runSlowDrag(page, i));
  }

  const prefix = qualityLabel ? `${rate}x [${qualityLabel}]` : `${rate}x`;
  return {
    rate,
    quality: qualityLabel || "DEFAULT",
    fwdRuns,
    bwdRuns,
    dragRuns,
    rows: [
      summarizeRuns(`${prefix} Forward`, fwdRuns),
      summarizeRuns(`${prefix} Backward`, bwdRuns),
      ...(dragRuns.length > 0 ? [summarizeRuns(`${prefix} SlowDrag`, dragRuns)] : []),
      summarizeRuns(`${prefix} ALL`, [...fwdRuns, ...bwdRuns, ...dragRuns]),
    ],
  };
}

function evaluateBudgets(suites) {
  const failures = [];
  for (const s of suites) {
    const allRow = s.rows[s.rows.length - 1];
    if (s.rate === 1) {
      if (allRow.p95Ms > 16.7) {
        failures.push(`${allRow.label}: 1x p95 ${allRow.p95Ms}ms > 16.7ms`);
      }
    } else if (s.rate === 4) {
      if (allRow.p95Ms > 33) {
        failures.push(`${allRow.label}: 4x p95 ${allRow.p95Ms}ms > 33ms`);
      }
    }
    if (allRow.over50Frames > 0 || allRow.maxMs > 50) {
      failures.push(`${allRow.label}: frame > 50ms (max ${allRow.maxMs}ms, count ${allRow.over50Frames})`);
    }
    if (allRow.jsMaxMs > 4) {
      failures.push(`${allRow.label}: jsMax ${allRow.jsMaxMs}ms > 4ms`);
    }
    if (allRow.startLatencyMs > 24) {
      failures.push(`${allRow.label}: startLatency ${allRow.startLatencyMs}ms > 24ms`);
    }
    if (allRow.domDelta !== 0) {
      failures.push(`${allRow.label}: domNodesDelta ${allRow.domDelta} !== 0`);
    }
  }
  return failures;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const browser = await launchChromium();
  const browserVersion = browser.version();
  const cpuModel = os.cpus()?.[0]?.model ?? "Unknown CPU";
  const cpuCount = os.cpus()?.length ?? 0;

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await installFallbackHarness(page);

    await page.goto(args.url, { waitUntil: "load", timeout: 60000 });
    await page.waitForSelector('input[type="range"]', { timeout: 30000 });
    await page.evaluate(() =>
      document.fonts
        ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])
        : Promise.resolve(),
    );
    // Let TurningLeaf mountClones finish initial mount
    await page.waitForTimeout(400);

    // Warm-up turn (excluded from metrics)
    await setDirection(page, 1);
    await runPlayTurn(page);

    const cdp = await context.newCDPSession(page);
    const qualities =
      args.quality === "ALL" ? ["HIGH", "MED", "LOW"] : [args.quality];

    const allSuites = [];
    for (const q of qualities) {
      const applied = await maybeSetQuality(page, q);
      const qLabel = applied ? q : qualities.length === 1 ? "" : q;
      const suite1x = await runThrottleSuite(page, cdp, 1, args, qLabel);
      const suite4x = await runThrottleSuite(page, cdp, 4, args, qLabel);
      allSuites.push(suite1x, suite4x);
      if (args.quality === "ALL" && !applied) break;
    }

    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

    const tableRows = allSuites.flatMap((s) => s.rows);
    console.log(`\nBook Turn Perf Report (${args.url})${args.baseline ? " [BASELINE]" : ""}`);
    console.log(`Browser: Chromium ${browserVersion} | CPU: ${cpuModel} (${cpuCount} logical) | OS: ${os.platform()} ${os.release()}`);
    printAsciiTable(tableRows);

    const failures = evaluateBudgets(allSuites);
    if (failures.length > 0) {
      console.log("\nBudget Failures:");
      for (const f of failures) {
        console.log(`  - ${f}`);
      }
    } else {
      console.log("\nAll perf budgets PASSED.");
    }

    if (args.json) {
      const outPath = path.resolve(args.json);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(
        outPath,
        JSON.stringify(
          {
            url: args.url,
            baseline: args.baseline,
            timestamp: new Date().toISOString(),
            env: {
              browser: `Chromium ${browserVersion}`,
              cpu: cpuModel,
              logicalCores: cpuCount,
              os: `${os.platform()} ${os.release()}`,
              node: process.version,
            },
            tableRows,
            failures,
            suites: allSuites,
          },
          null,
          2,
        ),
      );
      console.log(`Saved JSON report to ${outPath}`);
    }

    if (!args.baseline && failures.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
