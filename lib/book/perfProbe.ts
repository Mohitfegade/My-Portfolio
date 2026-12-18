export type TurnPerfSummary = {
  samples: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  droppedFrames: number;
  over24MsRatio: number;
  longTasks: number;
  maxJsMs: number;
  meanJsMs: number;
  startLatencyMs: number;
  domNodesBefore: number;
  domNodesAfter: number;
};

declare global {
  interface Window {
    __BOOK_PERF_LAST__?: TurnPerfSummary | null;
    __BOOK_PERF_HISTORY__?: TurnPerfSummary[];
  }
}

const HISTORY_CAP = 200;
const FRAME_BUDGET_MS = 1000 / 60;

let probing = false;
let activeTriggerTs = 0;
let firstFrameRecorded = false;
let startLatencyMs = 0;
let domNodesBefore = 0;
let frameDeltas: number[] = [];
let jsSamples: number[] = [];
let activeLongTasks = 0;
let lastSummary: TurnPerfSummary | null = null;
const history: TurnPerfSummary[] = [];

let longTaskObserver: PerformanceObserver | null = null;
let longTaskObserverInitAttempted = false;

function countDomNodes(): number {
  if (typeof document === "undefined") return 0;
  return document.getElementsByTagName("*").length;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function percentile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(q * sorted.length) - 1),
  );
  return sorted[idx];
}

function ensureLongTaskObserver(): void {
  if (longTaskObserverInitAttempted || typeof PerformanceObserver === "undefined") {
    return;
  }
  longTaskObserverInitAttempted = true;
  try {
    const supported = PerformanceObserver.supportedEntryTypes;
    if (Array.isArray(supported) && !supported.includes("longtask")) {
      return;
    }
    const observer = new PerformanceObserver((list) => {
      if (!probing) return;
      activeLongTasks += list.getEntries().length;
    });
    observer.observe({ entryTypes: ["longtask"] });
    longTaskObserver = observer;
  } catch {
    longTaskObserver = null;
  }
}

function drainLongTasks(countIntoActive: boolean): void {
  if (!longTaskObserver || typeof longTaskObserver.takeRecords !== "function") {
    return;
  }
  try {
    const entries = longTaskObserver.takeRecords();
    if (countIntoActive && entries.length > 0) {
      activeLongTasks += entries.length;
    }
  } catch {
    // Ignore unsupported takeRecords implementations.
  }
}

function publishToWindow(summary: TurnPerfSummary): void {
  if (typeof window === "undefined") return;
  const isDevContext =
    process.env.NODE_ENV !== "production" ||
    window.location?.pathname?.startsWith("/dev");
  if (!isDevContext) return;
  window.__BOOK_PERF_LAST__ = summary;
  window.__BOOK_PERF_HISTORY__ = history.slice();
}

export function beginTurnProbe(triggerTs?: number): void {
  ensureLongTaskObserver();
  drainLongTasks(false);

  const now = typeof performance !== "undefined" ? performance.now() : 0;
  probing = true;
  activeTriggerTs =
    typeof triggerTs === "number" && Number.isFinite(triggerTs) ? triggerTs : now;
  firstFrameRecorded = false;
  startLatencyMs = 0;
  domNodesBefore = countDomNodes();
  frameDeltas = [];
  jsSamples = [];
  activeLongTasks = 0;
}

export function recordFrameSample(frameDeltaMs: number, jsMs: number): void {
  if (!probing) return;

  if (!firstFrameRecorded) {
    firstFrameRecorded = true;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    startLatencyMs = Math.max(0, now - activeTriggerTs);
  }

  frameDeltas.push(
    Number.isFinite(frameDeltaMs) && frameDeltaMs >= 0 ? frameDeltaMs : 0,
  );
  jsSamples.push(Number.isFinite(jsMs) && jsMs >= 0 ? jsMs : 0);
}

export function endTurnProbe(): TurnPerfSummary {
  drainLongTasks(true);
  probing = false;

  const domNodesAfter = countDomNodes();
  const samples = frameDeltas.length;
  const sorted = frameDeltas.slice().sort((a, b) => a - b);

  let droppedFrames = 0;
  let over24Count = 0;
  for (let i = 0; i < samples; i++) {
    const d = frameDeltas[i];
    if (d > 24) over24Count += 1;
    const missed = Math.round(d / FRAME_BUDGET_MS) - 1;
    if (missed > 0) droppedFrames += missed;
  }

  let maxJsMs = 0;
  let sumJsMs = 0;
  for (let i = 0; i < jsSamples.length; i++) {
    const js = jsSamples[i];
    if (js > maxJsMs) maxJsMs = js;
    sumJsMs += js;
  }

  const summary: TurnPerfSummary = {
    samples,
    p50Ms: round2(percentile(sorted, 0.5)),
    p95Ms: round2(percentile(sorted, 0.95)),
    maxMs: round2(samples > 0 ? sorted[samples - 1] : 0),
    droppedFrames,
    over24MsRatio: round4(samples > 0 ? over24Count / samples : 0),
    longTasks: activeLongTasks,
    maxJsMs: round2(maxJsMs),
    meanJsMs: round2(jsSamples.length > 0 ? sumJsMs / jsSamples.length : 0),
    startLatencyMs: round2(startLatencyMs),
    domNodesBefore,
    domNodesAfter,
  };

  lastSummary = summary;
  history.push(summary);
  if (history.length > HISTORY_CAP) {
    history.shift();
  }
  publishToWindow(summary);

  return summary;
}

export function getLastTurnPerf(): TurnPerfSummary | null {
  return lastSummary;
}
