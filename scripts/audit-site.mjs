import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';
import sharp from 'sharp';

const DEFAULT_URL = 'http://localhost:3000';
const DEFAULT_OUT = 'docs/audit/baseline';
const EXISTING_CHROMIUM =
  'C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe';

const FILMSTRIP_FRAMES = 30;
const FILMSTRIP_INTERVAL_MS = 200;
const FILMSTRIP_QUALITY = 65;

function parseArgs(argv) {
  let url = DEFAULT_URL;
  let out = DEFAULT_OUT;
  let skipLighthouse = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      url = argv[++i];
    } else if (arg.startsWith('--url=')) {
      url = arg.slice('--url='.length);
    } else if (arg === '--out' && argv[i + 1]) {
      out = argv[++i];
    } else if (arg.startsWith('--out=')) {
      out = arg.slice('--out='.length);
    } else if (arg === '--skip-lighthouse') {
      skipLighthouse = true;
    }
  }

  return { url, out, skipLighthouse };
}

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function getGitInfo() {
  try {
    const head = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    const status = execSync('git status --short', { encoding: 'utf8' }).trim();
    const changedCount = status ? status.split(/\r?\n/).filter(Boolean).length : 0;
    return {
      head,
      dirty: changedCount > 0,
      changedCount,
    };
  } catch {
    return { head: 'unknown', dirty: false, changedCount: 0 };
  }
}

function normalizeResourceType(rawType = '') {
  const t = String(rawType).toLowerCase();
  if (t === 'script') return 'script';
  if (t === 'stylesheet') return 'stylesheet';
  if (t === 'image') return 'image';
  if (t === 'font') return 'font';
  if (t === 'media') return 'media';
  return 'other';
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return 'n/a';
  return `${ms.toFixed(1)} ms`;
}

function escapeMd(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .slice(0, 140);
}

async function buildContactSheet(frames, outPath, profile) {
  const validFrames = frames.filter((f) => f.path);
  if (validFrames.length === 0) return null;

  const cols = 6;
  const rows = Math.ceil(validFrames.length / cols);
  const thumbW = profile === 'mobile' ? 180 : 280;
  const thumbH = profile === 'mobile' ? 360 : 175;
  const pad = 8;
  const labelH = 18;
  const sheetW = cols * thumbW + (cols + 1) * pad;
  const sheetH = rows * (thumbH + labelH) + (rows + 1) * pad;

  const composites = [];
  for (let i = 0; i < validFrames.length; i += 1) {
    const f = validFrames[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = pad + col * (thumbW + pad);
    const top = pad + row * (thumbH + labelH + pad);

    try {
      const resized = await sharp(f.path)
        .resize(thumbW, thumbH, { fit: 'contain', background: { r: 20, g: 20, b: 20, alpha: 1 } })
        .jpeg({ quality: 72 })
        .toBuffer();

      composites.push({ input: resized, left, top });

      const svgLabel = Buffer.from(
        `<svg width="${thumbW}" height="${labelH}" xmlns="http://www.w3.org/2000/svg">
          <rect width="${thumbW}" height="${labelH}" fill="#111111"/>
          <text x="6" y="13" font-family="monospace" font-size="11" fill="#e5e5e5">#${String(f.index).padStart(2, '0')} @ ${Math.round(f.tsMs)}ms</text>
        </svg>`
      );
      composites.push({ input: svgLabel, left, top: top + thumbH });
    } catch {
      // Skip unreadable frame
    }
  }

  await sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 3,
      background: { r: 10, g: 10, b: 10 },
    },
  })
    .composite(composites)
    .jpeg({ quality: 75 })
    .toFile(outPath);

  return outPath;
}

const OBSERVER_INIT_SCRIPT = () => {
  function cssSelector(el) {
    if (!el || el.nodeType !== 1) return el?.nodeName || 'unknown';
    if (el.id) return `#${el.id}`;
    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === 1 && depth < 4) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) {
        parts.unshift(`#${cur.id}`);
        break;
      }
      if (cur.classList && cur.classList.length > 0) {
        const classes = Array.from(cur.classList)
          .slice(0, 2)
          .map((c) => c.replace(/[^a-zA-Z0-9_-]/g, ''));
        if (classes.filter(Boolean).length > 0) {
          part += '.' + classes.filter(Boolean).join('.');
        }
      }
      const parent = cur.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((s) => s.tagName === cur.tagName);
        if (siblings.length > 1) {
          const idx = siblings.indexOf(cur) + 1;
          part += `:nth-of-type(${idx})`;
        }
      }
      parts.unshift(part);
      cur = parent;
      depth += 1;
    }
    return parts.join(' > ');
  }

  function rectObj(r) {
    if (!r) return null;
    return {
      x: Math.round(r.x * 100) / 100,
      y: Math.round(r.y * 100) / 100,
      width: Math.round(r.width * 100) / 100,
      height: Math.round(r.height * 100) / 100,
    };
  }

  window.__audit = {
    layoutShifts: [],
    lcp: null,
    lcpEntries: [],
    longTasks: [],
    paints: [],
  };

  try {
    const lsObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const sources = (entry.sources || []).map((s) => ({
          selector: cssSelector(s.node),
          previousRect: rectObj(s.previousRect),
          currentRect: rectObj(s.currentRect),
        }));
        window.__audit.layoutShifts.push({
          value: entry.value,
          startTime: entry.startTime,
          hadRecentInput: entry.hadRecentInput,
          sources,
        });
      }
    });
    lsObs.observe({ type: 'layout-shift', buffered: true });
  } catch {
    // unsupported
  }

  try {
    const lcpObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const el = entry.element;
        const item = {
          startTime: entry.startTime,
          renderTime: entry.renderTime,
          loadTime: entry.loadTime,
          size: entry.size,
          url: entry.url || '',
          selector: el ? cssSelector(el) : '(none)',
          tagName: el ? el.tagName.toLowerCase() : null,
          text: el ? (el.textContent || '').trim().slice(0, 80) : null,
        };
        window.__audit.lcpEntries.push(item);
        window.__audit.lcp = item;
      }
    });
    lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // unsupported
  }

  try {
    const ltObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__audit.longTasks.push({
          name: entry.name,
          startTime: entry.startTime,
          duration: entry.duration,
        });
      }
    });
    ltObs.observe({ type: 'longtask', buffered: true });
  } catch {
    // unsupported
  }

  try {
    const pObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__audit.paints.push({
          name: entry.name,
          startTime: entry.startTime,
        });
      }
    });
    pObs.observe({ type: 'paint', buffered: true });
  } catch {
    // unsupported
  }
};

async function runProfile({ browser, url, outDir, profile }) {
  const isMobile = profile === 'mobile';
  const viewport = isMobile ? { width: 412, height: 823 } : { width: 1440, height: 900 };

  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: isMobile ? 2.625 : 1,
    isMobile,
    hasTouch: isMobile,
    userAgent: isMobile
      ? 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
      : undefined,
  });

  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');

  if (isMobile) {
    // Slow 4G & 4x CPU throttle matching Lighthouse mobile defaults
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
      latency: 150,
      connectionType: 'cellular4g',
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }

  const reqMap = new Map();
  let navWallStart = null;

  cdp.on('Network.requestWillBeSent', (e) => {
    if (navWallStart === null) navWallStart = e.timestamp;
    const relStartMs = Math.max(0, (e.timestamp - navWallStart) * 1000);
    reqMap.set(e.requestId, {
      requestId: e.requestId,
      url: e.request.url,
      method: e.request.method,
      type: normalizeResourceType(e.type),
      rawType: e.type || 'Other',
      startMs: relStartMs,
      endMs: null,
      status: null,
      encodedBytes: 0,
      mimeType: '',
      failed: false,
    });
  });

  cdp.on('Network.responseReceived', (e) => {
    const rec = reqMap.get(e.requestId);
    if (!rec) return;
    rec.status = e.response.status;
    rec.mimeType = e.response.mimeType || '';
    if (e.type) rec.type = normalizeResourceType(e.type);
    rec.rawType = e.type || rec.rawType;
    const contentLen = Number(e.response.headers?.['content-length'] || e.response.headers?.['Content-Length'] || 0);
    if (contentLen > 0 && rec.encodedBytes === 0) {
      rec.encodedBytes = contentLen;
    }
  });

  cdp.on('Network.loadingFinished', (e) => {
    const rec = reqMap.get(e.requestId);
    if (!rec) return;
    if (navWallStart !== null) {
      rec.endMs = Math.max(rec.startMs, (e.timestamp - navWallStart) * 1000);
    }
    if (Number.isFinite(e.encodedDataLength) && e.encodedDataLength > 0) {
      rec.encodedBytes = e.encodedDataLength;
    }
  });

  cdp.on('Network.loadingFailed', (e) => {
    const rec = reqMap.get(e.requestId);
    if (!rec) return;
    rec.failed = true;
    rec.errorText = e.errorText;
    if (navWallStart !== null) {
      rec.endMs = Math.max(rec.startMs, (e.timestamp - navWallStart) * 1000);
    }
  });

  const consoleErrors = [];
  const consoleWarnings = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error') {
      consoleErrors.push({
        text: msg.text(),
        location: msg.location(),
      });
    } else if (type === 'warning') {
      consoleWarnings.push({
        text: msg.text(),
        location: msg.location(),
      });
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push({
      name: err.name,
      message: err.message,
      stack: (err.stack || '').slice(0, 600),
    });
  });

  await page.addInitScript(OBSERVER_INIT_SCRIPT);

  const filmstripDir = path.join(outDir, 'filmstrip', profile);
  await fs.mkdir(filmstripDir, { recursive: true });

  const startMs = Date.now();
  const gotoPromise = page
    .goto(url, { waitUntil: 'load', timeout: 45000 })
    .catch((err) => ({ __gotoError: err.message }));

  const frames = [];
  for (let i = 0; i < FILMSTRIP_FRAMES; i += 1) {
    const target = startMs + i * FILMSTRIP_INTERVAL_MS;
    const wait = target - Date.now();
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait));
    }

    const frameFile = path.join(filmstripDir, `frame-${String(i).padStart(2, '0')}.jpg`);
    const tsMs = Date.now() - startMs;
    try {
      await page.screenshot({
        path: frameFile,
        type: 'jpeg',
        quality: FILMSTRIP_QUALITY,
        animations: 'allow',
        timeout: 12000,
      });
      frames.push({
        index: i,
        tsMs,
        path: frameFile,
        relativePath: path.relative(outDir, frameFile).replace(/\\/g, '/'),
      });
    } catch (err) {
      frames.push({
        index: i,
        tsMs,
        path: null,
        error: err.message,
      });
    }
  }

  const gotoResult = await gotoPromise;
  // Wait a tiny bit more for any final buffered observer entries
  await page.waitForTimeout(500);

  const perfData = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      audit: window.__audit || { layoutShifts: [], lcp: null, lcpEntries: [], longTasks: [], paints: [] },
      navigation: nav
        ? {
            ttfb: nav.responseStart,
            domContentLoaded: nav.domContentLoadedEventEnd,
            loadEventEnd: nav.loadEventEnd,
            transferSize: nav.transferSize,
          }
        : null,
    };
  });

  const contactSheetPath = path.join(filmstripDir, 'contact-sheet.jpg');
  const builtSheet = await buildContactSheet(frames, contactSheetPath, profile);

  await context.close();

  const layoutShifts = perfData.audit.layoutShifts || [];
  const clsShifts = layoutShifts.filter((s) => !s.hadRecentInput);
  const clsTotal = clsShifts.reduce((sum, s) => sum + (s.value || 0), 0);

  const longTasks = perfData.audit.longTasks || [];
  const tbt = longTasks.reduce((sum, t) => sum + Math.max(0, (t.duration || 0) - 50), 0);

  const requests = Array.from(reqMap.values());
  const bytesByType = {
    script: 0,
    stylesheet: 0,
    image: 0,
    font: 0,
    media: 0,
    other: 0,
  };
  let totalBytes = 0;

  for (const r of requests) {
    const b = r.encodedBytes || 0;
    const key = bytesByType[r.type] !== undefined ? r.type : 'other';
    bytesByType[key] += b;
    totalBytes += b;
  }

  const topByBytes = [...requests]
    .sort((a, b) => (b.encodedBytes || 0) - (a.encodedBytes || 0))
    .slice(0, 15);
  const topByStart = [...requests]
    .sort((a, b) => (a.startMs || 0) - (b.startMs || 0))
    .slice(0, 15);

  const fcpEntry = (perfData.audit.paints || []).find((p) => p.name === 'first-contentful-paint');
  const fpEntry = (perfData.audit.paints || []).find((p) => p.name === 'first-paint');

  return {
    profile,
    viewport,
    throttling: isMobile
      ? { network: 'Slow 4G (1.6 Mbps down / 750 Kbps up / 150ms RTT)', cpu: '4x' }
      : { network: 'none', cpu: '1x' },
    gotoError: gotoResult?.__gotoError || null,
    navigation: perfData.navigation,
    fp: fpEntry?.startTime ?? null,
    fcp: fcpEntry?.startTime ?? null,
    lcp: perfData.audit.lcp,
    lcpEntries: perfData.audit.lcpEntries || [],
    cls: {
      total: clsTotal,
      shiftCount: clsShifts.length,
      allEntryCount: layoutShifts.length,
      shifts: layoutShifts,
    },
    tbt,
    longTasks,
    bytesByType,
    totalBytes,
    requestCount: requests.length,
    topByBytes,
    topByStart,
    consoleErrors,
    consoleWarnings,
    pageErrors,
    filmstrip: {
      frameCount: frames.filter((f) => f.path).length,
      requestedFrames: FILMSTRIP_FRAMES,
      intervalMs: FILMSTRIP_INTERVAL_MS,
      contactSheet: builtSheet ? path.relative(outDir, builtSheet).replace(/\\/g, '/') : null,
    },
  };
}

async function runLighthouse(url, chromePath) {
  let lighthouse;
  let chromeLauncher;
  try {
    lighthouse = (await import('lighthouse')).default;
    chromeLauncher = await import('chrome-launcher');
  } catch (err) {
    return {
      ok: false,
      error: `Failed to import lighthouse/chrome-launcher: ${err.message}`,
    };
  }

  const results = {};
  for (const formFactor of ['mobile', 'desktop']) {
    let chrome = null;
    try {
      chrome = await chromeLauncher.launch({
        chromePath,
        chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
      });
      const opts = {
        logLevel: 'error',
        output: 'json',
        port: chrome.port,
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        formFactor,
        screenEmulation:
          formFactor === 'desktop'
            ? { mobile: false, width: 1440, height: 900, deviceScaleFactor: 1, disabled: false }
            : { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625, disabled: false },
      };
      const runnerResult = await lighthouse(url, opts);
      const lhr = runnerResult?.lhr;
      if (!lhr) {
        results[formFactor] = { ok: false, error: 'No LHR returned' };
      } else {
        results[formFactor] = {
          ok: true,
          scores: {
            performance: Math.round((lhr.categories.performance?.score ?? 0) * 100),
            accessibility: Math.round((lhr.categories.accessibility?.score ?? 0) * 100),
            bestPractices: Math.round((lhr.categories['best-practices']?.score ?? 0) * 100),
            seo: Math.round((lhr.categories.seo?.score ?? 0) * 100),
          },
          metrics: {
            fcp: lhr.audits['first-contentful-paint']?.numericValue ?? null,
            lcp: lhr.audits['largest-contentful-paint']?.numericValue ?? null,
            tbt: lhr.audits['total-blocking-time']?.numericValue ?? null,
            cls: lhr.audits['cumulative-layout-shift']?.numericValue ?? null,
            si: lhr.audits['speed-index']?.numericValue ?? null,
          },
        };
      }
    } catch (err) {
      results[formFactor] = {
        ok: false,
        error: err.message || String(err),
      };
    } finally {
      if (chrome) {
        try {
          await chrome.kill();
        } catch {
          // ignore
        }
      }
    }
  }

  return results;
}

function renderMarkdown(report) {
  const lines = [];
  lines.push(`# Site Audit Report (${path.basename(report.outDir)})`);
  lines.push('');
  lines.push(`- **URL:** \`${report.url}\``);
  lines.push(`- **Timestamp:** ${report.timestamp}`);
  lines.push(`- **Git HEAD:** \`${report.git.head}\`${report.git.dirty ? ` (**dirty working tree** — ${report.git.changedCount} changed/untracked paths; measures current working tree, NOT HEAD)` : ' (clean)'}`);
  lines.push(`- **Chromium executable:** \`${report.chromiumPath || 'playwright default'}\``);
  lines.push('');

  lines.push('## Summary (Playwright)');
  lines.push('');
  lines.push('| Profile | Viewport | CLS | Shifts | LCP | FCP | TBT | Long Tasks | Total Bytes | Requests | Console Err / Warn | Page Errors |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');

  for (const p of [report.profiles.desktop, report.profiles.mobile]) {
    const vp = `${p.viewport.width}x${p.viewport.height}`;
    lines.push(
      `| ${p.profile} | ${vp} | ${p.cls.total.toFixed(4)} | ${p.cls.shiftCount} | ${formatMs(p.lcp?.startTime)} | ${formatMs(p.fcp)} | ${formatMs(p.tbt)} | ${p.longTasks.length} | ${formatBytes(p.totalBytes)} | ${p.requestCount} | ${p.consoleErrors.length} / ${p.consoleWarnings.length} | ${p.pageErrors.length} |`
    );
  }
  lines.push('');

  if (report.lighthouse) {
    lines.push('## Lighthouse');
    lines.push('');
    if (report.lighthouse.ok === false && report.lighthouse.error) {
      lines.push(`> Lighthouse skipped/failed: ${report.lighthouse.error}`);
      lines.push('');
    } else {
      lines.push('| Profile | Status | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |');
      lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
      for (const ff of ['desktop', 'mobile']) {
        const lh = report.lighthouse[ff];
        if (!lh || !lh.ok) {
          lines.push(`| ${ff} | failed: ${escapeMd(lh?.error || 'unknown')} | - | - | - | - | - | - | - | - |`);
        } else {
          lines.push(
            `| ${ff} | ok | ${lh.scores.performance} | ${lh.scores.accessibility} | ${lh.scores.bestPractices} | ${lh.scores.seo} | ${formatMs(lh.metrics.fcp)} | ${formatMs(lh.metrics.lcp)} | ${formatMs(lh.metrics.tbt)} | ${Number(lh.metrics.cls ?? 0).toFixed(4)} |`
          );
        }
      }
      lines.push('');
    }
  }

  for (const p of [report.profiles.desktop, report.profiles.mobile]) {
    lines.push(`## ${p.profile[0].toUpperCase() + p.profile.slice(1)} Details`);
    lines.push('');
    lines.push(`- **Throttling:** Network: ${p.throttling.network} | CPU: ${p.throttling.cpu}`);
    lines.push(`- **Filmstrip:** ${p.filmstrip.frameCount}/${p.filmstrip.requestedFrames} frames @ ${p.filmstrip.intervalMs}ms${p.filmstrip.contactSheet ? ` (\`${p.filmstrip.contactSheet}\`)` : ''}`);
    if (p.gotoError) lines.push(`- **Navigation warning:** \`${escapeMd(p.gotoError)}\``);
    lines.push(`- **LCP Element:** \`${p.lcp?.selector || 'none'}\` (${p.lcp?.tagName || 'n/a'}, size=${p.lcp?.size ?? 'n/a'}, startTime=${formatMs(p.lcp?.startTime)})`);
    lines.push('');

    lines.push('### Bytes by Resource Type');
    lines.push('');
    lines.push('| Type | Bytes | Share |');
    lines.push('| --- | ---: | ---: |');
    for (const [k, v] of Object.entries(p.bytesByType)) {
      const share = p.totalBytes > 0 ? `${((v / p.totalBytes) * 100).toFixed(1)}%` : '0.0%';
      lines.push(`| ${k} | ${formatBytes(v)} | ${share} |`);
    }
    lines.push('');

    lines.push('### Layout Shifts');
    lines.push('');
    if (p.cls.shifts.length === 0) {
      lines.push('_No layout-shift entries recorded._');
    } else {
      lines.push('| # | Start | Value | Recent Input | Sources |');
      lines.push('| ---: | ---: | ---: | --- | --- |');
      p.cls.shifts.forEach((s, idx) => {
        const src = (s.sources || [])
          .map((x) => `${x.selector} (${x.previousRect?.x},${x.previousRect?.y},${x.previousRect?.width}x${x.previousRect?.height} -> ${x.currentRect?.x},${x.currentRect?.y},${x.currentRect?.width}x${x.currentRect?.height})`)
          .join('; ');
        lines.push(`| ${idx + 1} | ${formatMs(s.startTime)} | ${s.value.toFixed(5)} | ${s.hadRecentInput ? 'yes' : 'no'} | ${escapeMd(src || '(none)')} |`);
      });
    }
    lines.push('');

    lines.push('### Long Tasks');
    lines.push('');
    if (p.longTasks.length === 0) {
      lines.push('_No long tasks (>50ms) recorded._');
    } else {
      lines.push('| # | Start | Duration | Blocking (>50ms) |');
      lines.push('| ---: | ---: | ---: | ---: |');
      p.longTasks.forEach((t, idx) => {
        lines.push(`| ${idx + 1} | ${formatMs(t.startTime)} | ${formatMs(t.duration)} | ${formatMs(Math.max(0, t.duration - 50))} |`);
      });
    }
    lines.push('');

    lines.push('### Top 15 Requests by Bytes');
    lines.push('');
    lines.push('| # | Type | Status | Bytes | Start | URL |');
    lines.push('| ---: | --- | ---: | ---: | ---: | --- |');
    p.topByBytes.forEach((r, idx) => {
      lines.push(`| ${idx + 1} | ${r.type} | ${r.status ?? '-'} | ${formatBytes(r.encodedBytes)} | ${formatMs(r.startMs)} | \`${escapeMd(r.url.replace(report.url, ''))}\` |`);
    });
    lines.push('');

    lines.push('### Top 15 Requests by Start Time');
    lines.push('');
    lines.push('| # | Type | Status | Start | Bytes | URL |');
    lines.push('| ---: | --- | ---: | ---: | ---: | --- |');
    p.topByStart.forEach((r, idx) => {
      lines.push(`| ${idx + 1} | ${r.type} | ${r.status ?? '-'} | ${formatMs(r.startMs)} | ${formatBytes(r.encodedBytes)} | \`${escapeMd(r.url.replace(report.url, ''))}\` |`);
    });
    lines.push('');

    lines.push('### Console Errors, Warnings & Page Errors');
    lines.push('');
    if (p.consoleErrors.length === 0 && p.consoleWarnings.length === 0 && p.pageErrors.length === 0) {
      lines.push('_None._');
    } else {
      for (const e of p.consoleErrors) lines.push(`- **ERROR:** ${escapeMd(e.text)}`);
      for (const w of p.consoleWarnings) lines.push(`- **WARN:** ${escapeMd(w.text)}`);
      for (const pe of p.pageErrors) lines.push(`- **PAGEERROR:** ${escapeMd(`${pe.name}: ${pe.message}`)}`);
    }
    lines.push('');
  }

  return lines.join('\n') + '\n';
}

async function main() {
  const { url, out, skipLighthouse } = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(process.cwd(), out);
  await fs.mkdir(outDir, { recursive: true });

  const useExistingChromium = await fileExists(EXISTING_CHROMIUM);
  const chromiumPath = useExistingChromium ? EXISTING_CHROMIUM : undefined;
  const git = getGitInfo();

  console.log(`[audit] URL: ${url}`);
  console.log(`[audit] Out: ${outDir}`);
  console.log(`[audit] Chromium: ${chromiumPath || 'playwright default'}`);
  console.log(`[audit] Git: ${git.head}${git.dirty ? ` (dirty: ${git.changedCount} paths)` : ''}`);

  const browser = await chromium.launch({
    headless: true,
    executablePath: chromiumPath,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  let desktop;
  let mobile;
  try {
    console.log('[audit] Running desktop profile (1440x900)...');
    desktop = await runProfile({ browser, url, outDir, profile: 'desktop' });
    console.log(
      `[audit] Desktop done: CLS=${desktop.cls.total.toFixed(4)} LCP=${formatMs(desktop.lcp?.startTime)} TBT=${formatMs(desktop.tbt)} Bytes=${formatBytes(desktop.totalBytes)}`
    );

    console.log('[audit] Running mobile profile (412x823, Slow 4G, 4x CPU)...');
    mobile = await runProfile({ browser, url, outDir, profile: 'mobile' });
    console.log(
      `[audit] Mobile done: CLS=${mobile.cls.total.toFixed(4)} LCP=${formatMs(mobile.lcp?.startTime)} TBT=${formatMs(mobile.tbt)} Bytes=${formatBytes(mobile.totalBytes)}`
    );
  } finally {
    await browser.close();
  }

  let lighthouseResult = null;
  if (!skipLighthouse) {
    console.log('[audit] Running Lighthouse (desktop & mobile)...');
    lighthouseResult = await runLighthouse(url, chromiumPath);
    console.log('[audit] Lighthouse finished:', JSON.stringify(lighthouseResult));
  }

  const report = {
    url,
    outDir: out,
    timestamp: new Date().toISOString(),
    git,
    chromiumPath: chromiumPath || null,
    profiles: { desktop, mobile },
    lighthouse: lighthouseResult,
  };

  const jsonPath = path.join(outDir, 'report.json');
  const mdPath = path.join(outDir, 'report.md');
  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), 'utf8');
  await fs.writeFile(mdPath, renderMarkdown(report), 'utf8');

  console.log(`[audit] Wrote ${jsonPath}`);
  console.log(`[audit] Wrote ${mdPath}`);
}

main().catch((err) => {
  console.error('[audit] Fatal error:', err);
  process.exit(1);
});
