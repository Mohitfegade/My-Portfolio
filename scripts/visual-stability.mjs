#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const PRELOADER_SESSION_KEY = "msf_preloader_seen_v1";
const DEFAULT_CHROMIUM_PATH =
  "C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe";

const DURATION_MS = 8000;
const MAX_FRAMES = 60;
const DIFF_WIDTH = 160;
const SPIKE_DIFF_PCT_THRESHOLD = 3.0;
const SPIKE_CHANGED_PX_THRESHOLD = 8.0;
const FLICKER_RETURN_RATIO = 0.55; // dist(i, i-2) < ratio * min(dist(i-1, i-2), dist(i, i-1))

function parseArgs(argv) {
  const args = {
    url: "http://localhost:3005",
    out: "docs/audit/round2/before",
    quick: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--url" && argv[i + 1]) {
      args.url = argv[++i];
    } else if (a.startsWith("--url=")) {
      args.url = a.slice("--url=".length);
    } else if (a === "--out" && argv[i + 1]) {
      args.out = argv[++i];
    } else if (a.startsWith("--out=")) {
      args.out = a.slice("--out=".length);
    } else if (a === "--quick") {
      args.quick = true;
    }
  }
  return args;
}

const SCENARIOS = [
  {
    id: "desktop-first-visit",
    label: "Desktop First Visit",
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
    path: "/",
    seedPreloaderSeen: false,
  },
  {
    id: "desktop-repeat-visit",
    label: "Desktop Repeat Visit",
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
    path: "/",
    seedPreloaderSeen: true,
  },
  {
    id: "desktop-nopreload",
    label: "Desktop No-Preload (?nopreload)",
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
    path: "/?nopreload",
    seedPreloaderSeen: false,
  },
  {
    id: "mobile-first-visit",
    label: "Mobile First Visit",
    viewport: { width: 412, height: 823 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    path: "/",
    seedPreloaderSeen: false,
  },
  {
    id: "mobile-repeat-visit",
    label: "Mobile Repeat Visit",
    viewport: { width: 412, height: 823 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    path: "/",
    seedPreloaderSeen: true,
  },
  {
    id: "mobile-nopreload",
    label: "Mobile No-Preload (?nopreload)",
    viewport: { width: 412, height: 823 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    path: "/?nopreload",
    seedPreloaderSeen: false,
  },
];

function buildInitScript(sessionKey, seedSeen) {
  return `(() => {
    try {
      if (${JSON.stringify(seedSeen)}) {
        window.sessionStorage.setItem(${JSON.stringify(sessionKey)}, "1");
      } else {
        window.sessionStorage.removeItem(${JSON.stringify(sessionKey)});
      }
    } catch {}

    const state = {
      fcpMs: null,
      lcp: [],
      layoutShifts: [],
      elementTiming: [],
      popIns: [],
      fontSwaps: [],
      longTasks: [],
      loaf: [],
      preloaderTimeline: [],
      preloaderDoneMs: null,
      supportedObservers: {
        layoutShift: false,
        lcp: false,
        element: false,
        longtask: false,
        loaf: false,
      },
      consoleErrors: [],
    };
    window.__VS__ = state;

    const getSelector = (el) => {
      if (!el || el.nodeType !== 1) return String(el?.nodeName || "unknown").toLowerCase();
      if (el.id) return "#" + el.id;
      const parts = [];
      let cur = el;
      let depth = 0;
      while (cur && cur.nodeType === 1 && depth < 4) {
        let part = cur.tagName.toLowerCase();
        if (cur.id) {
          parts.unshift("#" + cur.id);
          break;
        }
        const cls = typeof cur.className === "string"
          ? cur.className.trim().split(/\\s+/).filter((c) => c && c.length < 36).slice(0, 2)
          : [];
        if (cls.length) part += "." + cls.join(".");
        const parent = cur.parentElement;
        if (parent) {
          const sameTag = Array.from(parent.children).filter((c) => c.tagName === cur.tagName);
          if (sameTag.length > 1) {
            part += ":nth-of-type(" + (sameTag.indexOf(cur) + 1) + ")";
          }
        }
        parts.unshift(part);
        cur = parent;
        depth++;
      }
      return parts.join(" > ");
    };

    const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

    // Track preloader state attribute changes on <html>
    const recordPreloader = (reason) => {
      const html = document.documentElement;
      if (!html) return;
      const dp = html.getAttribute("data-preloader");
      const dh = html.getAttribute("data-handoff");
      const now = round(performance.now());
      state.preloaderTimeline.push({ ms: now, dataPreloader: dp, dataHandoff: dh, reason });
      if (dp === "off" && state.preloaderDoneMs === null) {
        state.preloaderDoneMs = now;
      }
    };
    window.addEventListener("preloader:done", () => {
      const now = round(performance.now());
      state.preloaderTimeline.push({ ms: now, event: "preloader:done" });
      state.preloaderDoneMs = now;
    });

    const observeHtml = () => {
      recordPreloader("init");
      const htmlObs = new MutationObserver(() => recordPreloader("attr"));
      htmlObs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-preloader", "data-handoff"],
      });
    };
    if (document.documentElement) observeHtml();
    else document.addEventListener("DOMContentLoaded", observeHtml, { once: true });

    // FCP
    try {
      const po = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === "first-contentful-paint" && state.fcpMs === null) {
            state.fcpMs = round(entry.startTime);
          }
        }
      });
      po.observe({ type: "paint", buffered: true });
    } catch {}

    // LCP
    try {
      const po = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          state.lcp.push({
            ms: round(entry.startTime),
            size: entry.size || 0,
            url: entry.url || null,
            selector: entry.element ? getSelector(entry.element) : null,
            loadTime: round(entry.loadTime),
            renderTime: round(entry.renderTime),
          });
        }
      });
      po.observe({ type: "largest-contentful-paint", buffered: true });
      state.supportedObservers.lcp = true;
    } catch {}

    // Layout Shifts
    try {
      const po = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.value <= 0) continue;
          const sources = (entry.sources || []).map((s) => ({
            selector: s.node ? getSelector(s.node) : "(removed)",
            previousRect: s.previousRect
              ? {
                  x: Math.round(s.previousRect.x),
                  y: Math.round(s.previousRect.y),
                  w: Math.round(s.previousRect.width),
                  h: Math.round(s.previousRect.height),
                }
              : null,
            currentRect: s.currentRect
              ? {
                  x: Math.round(s.currentRect.x),
                  y: Math.round(s.currentRect.y),
                  w: Math.round(s.currentRect.width),
                  h: Math.round(s.currentRect.height),
                }
              : null,
          }));
          state.layoutShifts.push({
            ms: round(entry.startTime),
            value: Math.round(entry.value * 100000) / 100000,
            hadRecentInput: Boolean(entry.hadRecentInput),
            sources,
          });
        }
      });
      po.observe({ type: "layout-shift", buffered: true });
      state.supportedObservers.layoutShift = true;
    } catch {}

    // Element Timing
    try {
      if (PerformanceObserver.supportedEntryTypes?.includes("element")) {
        const po = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            state.elementTiming.push({
              ms: round(entry.startTime),
              identifier: entry.identifier || null,
              url: entry.url || null,
              selector: entry.element ? getSelector(entry.element) : null,
            });
          }
        });
        po.observe({ type: "element", buffered: true });
        state.supportedObservers.element = true;
      }
    } catch {}

    // Long Tasks
    try {
      if (PerformanceObserver.supportedEntryTypes?.includes("longtask")) {
        const po = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            state.longTasks.push({
              ms: round(entry.startTime),
              duration: round(entry.duration),
              name: entry.name || "self",
              attribution: (entry.attribution || []).map((a) => ({
                name: a.name,
                containerType: a.containerType,
                containerSrc: a.containerSrc,
                containerName: a.containerName,
                containerId: a.containerId,
              })),
            });
          }
        });
        po.observe({ type: "longtask", buffered: true });
        state.supportedObservers.longtask = true;
      }
    } catch {}

    // Long Animation Frames (LoAF)
    try {
      if (PerformanceObserver.supportedEntryTypes?.includes("long-animation-frame")) {
        const po = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            state.loaf.push({
              ms: round(entry.startTime),
              duration: round(entry.duration),
              blockingDuration: round(entry.blockingDuration || 0),
              renderStart: round(entry.renderStart || 0),
              styleAndLayoutStart: round(entry.styleAndLayoutStart || 0),
              scripts: (entry.scripts || []).slice(0, 6).map((s) => ({
                sourceURL: s.sourceURL || "",
                sourceFunctionName: s.sourceFunctionName || "",
                invoker: s.invoker || "",
                invokerType: s.invokerType || "",
                duration: round(s.duration || 0),
                executionStart: round(s.executionStart || 0),
              })),
            });
          }
        });
        po.observe({ type: "long-animation-frame", buffered: true });
        state.supportedObservers.loaf = true;
      }
    } catch {}

    // Font swap events
    const seenFonts = new Set();
    const recordFont = (font, reason) => {
      const key = font.family + "|" + font.weight + "|" + font.style + "|" + font.status;
      if (seenFonts.has(key)) return;
      seenFonts.add(key);
      const now = round(performance.now());
      state.fontSwaps.push({
        ms: now,
        afterFcp: state.fcpMs !== null ? now > state.fcpMs : false,
        family: font.family,
        weight: font.weight,
        style: font.style,
        status: font.status,
        reason,
      });
    };
    const hookFonts = () => {
      if (!document.fonts) return;
      for (const f of document.fonts) {
        if (f.status === "loaded") recordFont(f, "initial-check");
      }
      document.fonts.addEventListener("loadingdone", (ev) => {
        const faces = ev.fontfaces || Array.from(document.fonts).filter((f) => f.status === "loaded");
        for (const f of faces) recordFont(f, "loadingdone");
      });
      document.fonts.ready.then(() => {
        for (const f of document.fonts) {
          if (f.status === "loaded") recordFont(f, "fonts.ready");
        }
      }).catch(() => {});
    };
    if (document.fonts) hookFonts();
    else document.addEventListener("DOMContentLoaded", hookFonts, { once: true });

    // MutationObserver for pop-ins after FCP
    const popSeen = new Set();
    const inspectEl = (el, reason) => {
      if (state.fcpMs === null) return;
      if (!el || el.nodeType !== 1) return;
      const tag = el.tagName.toLowerCase();
      if (["script", "style", "meta", "link", "noscript", "head", "html", "body"].includes(tag)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      const vpW = window.innerWidth || 1;
      const vpH = window.innerHeight || 1;
      // Compute visible area within viewport
      const visW = Math.max(0, Math.min(rect.right, vpW) - Math.max(rect.left, 0));
      const visH = Math.max(0, Math.min(rect.bottom, vpH) - Math.max(rect.top, 0));
      const areaPct = ((visW * visH) / (vpW * vpH)) * 100;
      const isMedia = tag === "img" || tag === "canvas" || tag === "video";
      if (!isMedia && areaPct < 3) return;
      if (visW < 4 || visH < 4) return;

      const cs = window.getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) return;

      const selector = getSelector(el);
      const dedupKey = selector + "|" + reason;
      if (popSeen.has(dedupKey)) return;
      if (state.popIns.length >= 120) return;
      popSeen.add(dedupKey);

      const now = round(performance.now());
      state.popIns.push({
        ms: now,
        afterFcpMs: round(now - state.fcpMs),
        tag,
        selector,
        reason,
        areaPct: round(areaPct),
        opacity: round(parseFloat(cs.opacity)),
        rect: {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        },
        src: tag === "img" ? (el.currentSrc || el.getAttribute("src") || "").slice(0, 120) : undefined,
      });
    };

    const startDomObserver = () => {
      const mo = new MutationObserver((mutations) => {
        if (state.fcpMs === null) return;
        for (const m of mutations) {
          if (m.type === "childList") {
            for (const node of m.addedNodes) {
              if (node.nodeType !== 1) continue;
              inspectEl(node, "added");
              if (node.querySelectorAll) {
                for (const child of node.querySelectorAll("img, canvas, video")) {
                  inspectEl(child, "added-media");
                }
              }
            }
          } else if (m.type === "attributes") {
            inspectEl(m.target, "attr:" + m.attributeName);
          }
        }
      });
      mo.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "src", "data-loaded", "data-ready", "hidden", "aria-hidden"],
      });

      document.addEventListener("load", (ev) => {
        const t = ev.target;
        if (t && t.nodeType === 1 && (t.tagName === "IMG" || t.tagName === "VIDEO")) {
          inspectEl(t, "media-load");
        }
      }, true);
    };
    if (document.documentElement) startDomObserver();
    else document.addEventListener("DOMContentLoaded", startDomObserver, { once: true });
  })();`;
}

function meanAbsDiffAndChangedPct(bufA, bufB, pixelDeltaThreshold = 12) {
  const len = Math.min(bufA.length, bufB.length);
  if (len === 0) return { meanDiffPct: 0, changedPxPct: 0 };
  let sumAbs = 0;
  let changedPx = 0;
  const pxCount = Math.floor(len / 3);
  for (let i = 0; i < pxCount * 3; i += 3) {
    const dr = Math.abs(bufA[i] - bufB[i]);
    const dg = Math.abs(bufA[i + 1] - bufB[i + 1]);
    const db = Math.abs(bufA[i + 2] - bufB[i + 2]);
    const avg = (dr + dg + db) / 3;
    sumAbs += avg;
    if (avg > pixelDeltaThreshold) changedPx++;
  }
  return {
    meanDiffPct: Math.round((sumAbs / (pxCount * 255)) * 10000) / 100,
    changedPxPct: Math.round((changedPx / pxCount) * 10000) / 100,
  };
}

async function computeRawThumb(jpegBuffer) {
  const { data, info } = await sharp(jpegBuffer)
    .resize({ width: DIFF_WIDTH })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

async function buildContactSheet(frames, outPath, tileWidth = 320, cols = 4) {
  if (frames.length === 0) return null;
  const maxTiles = 16;
  let selected = frames;
  if (frames.length > maxTiles) {
    selected = [];
    for (let i = 0; i < maxTiles; i++) {
      const idx = Math.round((i / (maxTiles - 1)) * (frames.length - 1));
      selected.push(frames[idx]);
    }
  }

  const firstMeta = await sharp(selected[0].buffer).metadata();
  const aspect = (firstMeta.height || 900) / (firstMeta.width || 1440);
  const tileHeight = Math.round(tileWidth * aspect);
  const labelH = 24;
  const cellH = tileHeight + labelH;
  const rows = Math.ceil(selected.length / cols);
  const sheetW = cols * tileWidth;
  const sheetH = rows * cellH;

  const composites = [];
  for (let i = 0; i < selected.length; i++) {
    const f = selected[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = col * tileWidth;
    const top = row * cellH;

    const resized = await sharp(f.buffer)
      .resize(tileWidth, tileHeight, { fit: "cover" })
      .toBuffer();

    const secLabel = `${(f.ms / 1000).toFixed(2)}s`;
    const diffLabel =
      f.diffFromPrev && f.diffFromPrev.meanDiffPct > 0
        ? ` Δ${f.diffFromPrev.meanDiffPct.toFixed(1)}%`
        : "";
    const flag = f.isSpike ? " !" : "";
    const bgColor = f.isSpike ? "#9a2a00" : "#1d1b18";
    const svg = Buffer.from(
      `<svg width="${tileWidth}" height="${labelH}">
        <rect x="0" y="0" width="${tileWidth}" height="${labelH}" fill="${bgColor}" />
        <text x="8" y="16" font-family="monospace" font-size="12" fill="#faf7f2">${secLabel}${diffLabel}${flag}</text>
      </svg>`,
    );

    composites.push({ input: resized, left, top });
    composites.push({ input: svg, left, top: top + tileHeight });
  }

  await sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 3,
      background: { r: 29, g: 27, b: 24 },
    },
  })
    .composite(composites)
    .jpeg({ quality: 82 })
    .toFile(outPath);

  return path.basename(outPath);
}

async function runScenario(browser, baseUrl, outDir, scenario, intervalMs) {
  const scenarioDir = path.join(outDir, scenario.id);
  fs.mkdirSync(scenarioDir, { recursive: true });

  const context = await browser.newContext({
    viewport: scenario.viewport,
    isMobile: scenario.isMobile,
    hasTouch: scenario.hasTouch,
    deviceScaleFactor: scenario.deviceScaleFactor,
    reducedMotion: "no-preference",
  });

  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  // Slow 4G throttling
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
    latency: 150,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  await page.addInitScript(
    buildInitScript(PRELOADER_SESSION_KEY, scenario.seedPreloaderSeen),
  );

  const consoleErrors = [];
  page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`console.error: ${msg.text()}`);
  });

  const targetUrl = new URL(scenario.path, baseUrl).toString();
  const startWall = Date.now();
  const navPromise = page
    .goto(targetUrl, { waitUntil: "commit", timeout: 30000 })
    .catch((err) => ({ error: err.message }));

  await navPromise;

  const frames = [];
  const rawThumbs = [];

  for (let i = 0; i < MAX_FRAMES; i++) {
    const elapsed = Date.now() - startWall;
    if (elapsed > DURATION_MS) break;
    try {
      const buffer = await page.screenshot({
        type: "jpeg",
        quality: 68,
        animations: "allow",
        timeout: 10000,
      });
      const captureMs = Date.now() - startWall;
      const thumb = await computeRawThumb(buffer);
      rawThumbs.push(thumb);
      const frame = {
        index: frames.length,
        ms: captureMs,
        buffer,
        diffFromPrev: null,
        isSpike: false,
      };
      if (frames.length > 0) {
        frame.diffFromPrev = meanAbsDiffAndChangedPct(
          rawThumbs[frames.length - 1].data,
          thumb.data,
        );
      }
      frames.push(frame);
    } catch {
      // Ignore transient capture error during navigation commit
    }

    const spent = Date.now() - startWall;
    const nextTarget = (i + 1) * intervalMs;
    const wait = nextTarget - spent;
    if (wait > 5) {
      await new Promise((r) => setTimeout(r, wait));
    }
  }

  // Wait briefly for observers/load to settle if still pending
  const metrics = await page.evaluate(() => {
    const vs = window.__VS__ || {};
    const clsTotal = (vs.layoutShifts || [])
      .filter((s) => !s.hadRecentInput)
      .reduce((acc, s) => acc + s.value, 0);
    return {
      ...vs,
      clsTotal: Math.round(clsTotal * 100000) / 100000,
      htmlAttrs: {
        dataPreloader: document.documentElement?.getAttribute("data-preloader"),
        dataHandoff: document.documentElement?.getAttribute("data-handoff"),
      },
    };
  });

  await context.close();

  // Analyze frame-diff spikes & non-monotonic flicker jumps
  const preloaderDoneMs = metrics.preloaderDoneMs;
  const isDuringPreloader = (ms) => {
    if (scenario.seedPreloaderSeen || scenario.path.includes("nopreload")) {
      return false;
    }
    if (preloaderDoneMs === null) return true;
    // Allow small grace window around ripple handoff
    return ms <= preloaderDoneMs + 300;
  };

  const spikes = [];
  const flickers = [];

  for (let i = 1; i < frames.length; i++) {
    const f = frames[i];
    const diff = f.diffFromPrev;
    const duringPreloader = isDuringPreloader(f.ms);
    if (
      diff &&
      (diff.meanDiffPct >= SPIKE_DIFF_PCT_THRESHOLD ||
        diff.changedPxPct >= SPIKE_CHANGED_PX_THRESHOLD)
    ) {
      if (!duringPreloader) {
        f.isSpike = true;
      }
      spikes.push({
        frameIndex: i,
        ms: f.ms,
        prevMs: frames[i - 1].ms,
        meanDiffPct: diff.meanDiffPct,
        changedPxPct: diff.changedPxPct,
        duringPreloader,
      });
    }

    if (i >= 2) {
      const d01 = frames[i - 1].diffFromPrev?.meanDiffPct ?? 0;
      const d12 = frames[i].diffFromPrev?.meanDiffPct ?? 0;
      const d02 = meanAbsDiffAndChangedPct(
        rawThumbs[i - 2].data,
        rawThumbs[i].data,
      ).meanDiffPct;
      if (
        d01 >= 1.5 &&
        d12 >= 1.5 &&
        d02 < Math.min(d01, d12) * FLICKER_RETURN_RATIO
      ) {
        flickers.push({
          frameIndex: i - 1,
          ms: frames[i - 1].ms,
          d01,
          d12,
          d02,
          duringPreloader: isDuringPreloader(frames[i - 1].ms),
        });
      }
    }
  }

  // Save contact sheet
  const contactSheetPath = path.join(scenarioDir, "contact-sheet.jpg");
  await buildContactSheet(frames, contactSheetPath);

  // Save up to 2 worst outside-preloader spike frames for inspection
  const outsideSpikes = spikes
    .filter((s) => !s.duringPreloader)
    .sort((a, b) => b.meanDiffPct - a.meanDiffPct)
    .slice(0, 2);
  for (const sp of outsideSpikes) {
    const targetFrame = frames[sp.frameIndex];
    if (targetFrame) {
      fs.writeFileSync(
        path.join(scenarioDir, `spike-${sp.ms}ms.jpg`),
        targetFrame.buffer,
      );
    }
  }

  const lcpFinal = metrics.lcp?.length
    ? metrics.lcp[metrics.lcp.length - 1]
    : null;
  const totalLongTaskMs = (metrics.longTasks || []).reduce(
    (a, t) => a + t.duration,
    0,
  );
  const totalLoafBlockingMs = (metrics.loaf || []).reduce(
    (a, t) => a + (t.blockingDuration || 0),
    0,
  );
  const fontSwapsAfterFcp = (metrics.fontSwaps || []).filter((f) => f.afterFcp);

  return {
    id: scenario.id,
    label: scenario.label,
    viewport: scenario.viewport,
    path: scenario.path,
    seedPreloaderSeen: scenario.seedPreloaderSeen,
    intervalMs,
    frameCount: frames.length,
    capturedDurationMs: frames.length ? frames[frames.length - 1].ms : 0,
    contactSheet: `${scenario.id}/contact-sheet.jpg`,
    fcpMs: metrics.fcpMs,
    lcpFinal,
    lcpHistory: metrics.lcp || [],
    clsTotal: metrics.clsTotal,
    layoutShifts: metrics.layoutShifts || [],
    popIns: metrics.popIns || [],
    fontSwaps: metrics.fontSwaps || [],
    fontSwapsAfterFcpCount: fontSwapsAfterFcp.length,
    elementTiming: metrics.elementTiming || [],
    longTasks: metrics.longTasks || [],
    totalLongTaskMs: Math.round(totalLongTaskMs * 100) / 100,
    loaf: metrics.loaf || [],
    totalLoafBlockingMs: Math.round(totalLoafBlockingMs * 100) / 100,
    preloaderDoneMs: metrics.preloaderDoneMs,
    preloaderTimeline: metrics.preloaderTimeline || [],
    htmlAttrs: metrics.htmlAttrs,
    supportedObservers: metrics.supportedObservers,
    frameDiffSpikes: spikes,
    outsidePreloaderSpikes: spikes.filter((s) => !s.duringPreloader),
    flickers,
    consoleErrors,
  };
}

function buildMarkdownReport(report) {
  const lines = [];
  lines.push("# Round 2 Visual Stability Report");
  lines.push("");
  lines.push(`- **Generated:** ${report.generatedAt}`);
  lines.push(`- **URL:** ${report.url}`);
  lines.push(`- **Throttling:** Slow 4G (1.6 Mbps down, 750 kbps up, 150ms RTT), 4× CPU, cache disabled`);
  lines.push(`- **Capture interval:** ${report.intervalMs}ms (max ${MAX_FRAMES} frames / ${DURATION_MS / 1000}s)`);
  lines.push("");

  lines.push("## Scenario Summary");
  lines.push("");
  lines.push(
    "| Scenario | Frames | FCP (ms) | LCP (ms) | CLS | Pop-ins | Font Swaps (after FCP) | Outside Spikes | Flickers | Long Tasks (ms) | LoAF Blocking (ms) | Preloader Done (ms) |",
  );
  lines.push(
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  );
  for (const s of report.scenarios) {
    lines.push(
      `| ${s.label} | ${s.frameCount} | ${s.fcpMs ?? "n/a"} | ${s.lcpFinal?.ms ?? "n/a"} | ${s.clsTotal} | ${s.popIns.length} | ${s.fontSwaps.length} (${s.fontSwapsAfterFcpCount}) | ${s.outsidePreloaderSpikes.length} | ${s.flickers.length} | ${s.longTasks.length} (${Math.round(s.totalLongTaskMs)}) | ${s.loaf.length} (${Math.round(s.totalLoafBlockingMs)}) | ${s.preloaderDoneMs ?? "n/a"} |`,
    );
  }
  lines.push("");

  // Ranked Worst Offenders across all scenarios
  lines.push("## Ranked Worst Offenders");
  lines.push("");

  // 1. Layout shifts
  const allShifts = report.scenarios
    .flatMap((s) =>
      s.layoutShifts.map((ls) => ({
        scenario: s.id,
        ...ls,
      })),
    )
    .sort((a, b) => b.value - a.value)
    .slice(0, 12);
  lines.push("### Top Layout Shifts");
  if (allShifts.length === 0) {
    lines.push("- None detected.");
  } else {
    for (const ls of allShifts) {
      const src = ls.sources.map((x) => x.selector).join(", ") || "(no source)";
      lines.push(
        `- **[${ls.scenario}]** CLS \`${ls.value}\` at \`${ls.ms}ms\` (recentInput=${ls.hadRecentInput}) — \`${src}\``,
      );
    }
  }
  lines.push("");

  // 2. Pop-in events
  const allPopIns = report.scenarios
    .flatMap((s) =>
      s.popIns.map((p) => ({
        scenario: s.id,
        ...p,
      })),
    )
    .sort((a, b) => b.areaPct - a.areaPct || b.afterFcpMs - a.afterFcpMs)
    .slice(0, 15);
  lines.push("### Top Pop-In Events (after FCP)");
  if (allPopIns.length === 0) {
    lines.push("- None detected.");
  } else {
    for (const p of allPopIns) {
      lines.push(
        `- **[${p.scenario}]** \`${p.selector}\` (${p.tag}, ${p.areaPct}% vp) at \`${p.ms}ms\` (+${p.afterFcpMs}ms after FCP) via \`${p.reason}\``,
      );
    }
  }
  lines.push("");

  // 3. Frame-diff spikes outside preloader
  const allSpikes = report.scenarios
    .flatMap((s) =>
      s.outsidePreloaderSpikes.map((sp) => ({
        scenario: s.id,
        ...sp,
      })),
    )
    .sort((a, b) => b.meanDiffPct - a.meanDiffPct)
    .slice(0, 15);
  lines.push("### Top Frame-Diff Spikes (outside preloader transition)");
  if (allSpikes.length === 0) {
    lines.push("- None detected.");
  } else {
    for (const sp of allSpikes) {
      lines.push(
        `- **[${sp.scenario}]** \`${sp.ms}ms\` (from \`${sp.prevMs}ms\`): mean Δ \`${sp.meanDiffPct}%\`, changed px \`${sp.changedPxPct}%\``,
      );
    }
  }
  lines.push("");

  // 4. Flicker jumps
  const allFlickers = report.scenarios
    .flatMap((s) =>
      s.flickers.map((fl) => ({
        scenario: s.id,
        ...fl,
      })),
    )
    .sort((a, b) => Math.min(b.d01, b.d12) - Math.min(a.d01, a.d12))
    .slice(0, 12);
  lines.push("### Non-Monotonic Flicker Jumps (disappear-then-reappear)");
  if (allFlickers.length === 0) {
    lines.push("- None detected.");
  } else {
    for (const fl of allFlickers) {
      lines.push(
        `- **[${fl.scenario}]** \`${fl.ms}ms\` (duringPreloader=${fl.duringPreloader}): d01=\`${fl.d01}%\`, d12=\`${fl.d12}%\`, return d02=\`${fl.d02}%\``,
      );
    }
  }
  lines.push("");

  // 5. Font swaps after FCP
  const allFonts = report.scenarios
    .flatMap((s) =>
      s.fontSwaps
        .filter((f) => f.afterFcp)
        .map((f) => ({
          scenario: s.id,
          ...f,
        })),
    )
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 15);
  lines.push("### Font Swaps After FCP");
  if (allFonts.length === 0) {
    lines.push("- None detected.");
  } else {
    for (const f of allFonts) {
      lines.push(
        `- **[${f.scenario}]** \`${f.family}\` ${f.weight} ${f.style} at \`${f.ms}ms\` (${f.reason})`,
      );
    }
  }
  lines.push("");

  // 6. Long tasks & LoAF
  const allLoaf = report.scenarios
    .flatMap((s) =>
      s.loaf.map((l) => ({
        scenario: s.id,
        ...l,
      })),
    )
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 12);
  lines.push("### Top Long Animation Frames (LoAF)");
  if (allLoaf.length === 0) {
    lines.push("- None detected (or unsupported).");
  } else {
    for (const l of allLoaf) {
      const topScript = l.scripts[0]
        ? `${l.scripts[0].sourceURL.split("/").pop() || l.scripts[0].invoker || "inline"}:${l.scripts[0].sourceFunctionName || "?"} (${l.scripts[0].duration}ms)`
        : "no script";
      lines.push(
        `- **[${l.scenario}]** \`${l.duration}ms\` (blocking \`${l.blockingDuration}ms\`) at \`${l.ms}ms\` — ${topScript}`,
      );
    }
  }
  lines.push("");

  const allLt = report.scenarios
    .flatMap((s) =>
      s.longTasks.map((t) => ({
        scenario: s.id,
        ...t,
      })),
    )
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 12);
  lines.push("### Top Long Tasks");
  if (allLt.length === 0) {
    lines.push("- None detected.");
  } else {
    for (const t of allLt) {
      lines.push(
        `- **[${t.scenario}]** \`${t.duration}ms\` at \`${t.ms}ms\` (${t.name})`,
      );
    }
  }
  lines.push("");

  lines.push("## Contact Sheets");
  lines.push("");
  for (const s of report.scenarios) {
    lines.push(`- [${s.label}](${s.contactSheet})`);
  }
  lines.push("");

  if (report.scenarios.some((s) => s.consoleErrors.length > 0)) {
    lines.push("## Console / Page Errors");
    lines.push("");
    for (const s of report.scenarios) {
      for (const e of s.consoleErrors.slice(0, 5)) {
        lines.push(`- **[${s.id}]** ${e}`);
      }
    }
    lines.push("");
  }

  return lines.join("\n");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(process.cwd(), args.out);
  fs.mkdirSync(outDir, { recursive: true });
  const intervalMs = args.quick ? 150 : 100;

  const launchOpts = { headless: true };
  if (fs.existsSync(DEFAULT_CHROMIUM_PATH)) {
    launchOpts.executablePath = DEFAULT_CHROMIUM_PATH;
  }

  console.log(
    `[visual-stability] Launching Chromium (interval=${intervalMs}ms, url=${args.url})...`,
  );
  const browser = await chromium.launch(launchOpts);
  const results = [];

  try {
    for (const scenario of SCENARIOS) {
      console.log(`[visual-stability] Running ${scenario.id}...`);
      const res = await runScenario(
        browser,
        args.url,
        outDir,
        scenario,
        intervalMs,
      );
      results.push(res);
      console.log(
        `  -> frames=${res.frameCount}, FCP=${res.fcpMs ?? "n/a"}ms, LCP=${res.lcpFinal?.ms ?? "n/a"}ms, CLS=${res.clsTotal}, popIns=${res.popIns.length}, fontSwapsAfterFCP=${res.fontSwapsAfterFcpCount}, spikes=${res.outsidePreloaderSpikes.length}, flickers=${res.flickers.length}, LT=${res.longTasks.length}, LoAF=${res.loaf.length}`,
      );
    }
  } finally {
    await browser.close();
  }

  const report = {
    generatedAt: new Date().toISOString(),
    url: args.url,
    outDir: args.out,
    intervalMs,
    scenarios: results,
  };

  fs.writeFileSync(
    path.join(outDir, "report.json"),
    JSON.stringify(report, null, 2),
    "utf8",
  );
  fs.writeFileSync(
    path.join(outDir, "report.md"),
    buildMarkdownReport(report),
    "utf8",
  );

  console.log(
    `[visual-stability] Done. Wrote ${path.join(args.out, "report.json")} and ${path.join(args.out, "report.md")}.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
