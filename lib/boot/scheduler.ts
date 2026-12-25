/**
 * Priority-based, slice-budgeted boot scheduler.
 *
 * Coordinates non-critical client initialization after the preloader exits
 * (or after idle/LCP when the preloader is inactive) so startup work runs in
 * small slices (`<= 8ms`) and yields back to the browser between slices.
 *
 * SSR-safe: never touches `window` or `document` at module import time.
 */

export interface BootTask {
  id: string;
  /** Lower numbers run first (e.g. 10 = hero entrance, 80 = projects ring). */
  priority: number;
  run: () => void | Promise<void>;
}

export interface BootSchedulerOptions {
  /**
   * When true (default), waits for `preloader:done` if
   * `document.documentElement.dataset.preloader === "on"` (capped at 6500ms),
   * or waits for idle when the preloader is inactive.
   * When false, starts draining immediately (useful for tests or urgent calls).
   */
  waitForPreloader?: boolean;
}

export interface BootLogEntry {
  id: string;
  priority: number;
  startMs: number;
  durationMs: number;
  status: "ok" | "error";
  error?: string;
}

interface QueuedTask {
  task: BootTask;
  seq: number;
}

const SLICE_BUDGET_MS = 8;
const PRELOADER_DONE_EVENT = "preloader:done";
const PRELOADER_SAFETY_TIMEOUT_MS = 6500;
const IDLE_FALLBACK_TIMEOUT_MS = 1500;

let queue: QueuedTask[] = [];
const knownIds = new Set<string>();
const bootLog: BootLogEntry[] = [];
let nextSeq = 0;
let started = false;
let draining = false;
let waitPromise: Promise<void> | null = null;
let cancelWait: (() => void) | null = null;
let runGeneration = 0;

function isDev(): boolean {
  return (
    typeof process !== "undefined" &&
    process.env !== undefined &&
    process.env.NODE_ENV !== "production"
  );
}

function nowMs(): number {
  if (
    typeof performance !== "undefined" &&
    typeof performance.now === "function"
  ) {
    return performance.now();
  }
  return Date.now();
}

function recordLog(entry: BootLogEntry): void {
  if (!isDev()) return;
  bootLog.push(entry);
  if (typeof window !== "undefined") {
    const win = window as Window & { __bootLog?: BootLogEntry[] };
    win.__bootLog = bootLog.slice();
  }
}

function insertSorted(item: QueuedTask): void {
  let idx = queue.length;
  for (let i = 0; i < queue.length; i += 1) {
    const existing = queue[i];
    if (
      item.task.priority < existing.task.priority ||
      (item.task.priority === existing.task.priority && item.seq < existing.seq)
    ) {
      idx = i;
      break;
    }
  }
  queue.splice(idx, 0, item);
}

/**
 * Yields control back to the event loop using `scheduler.yield()` when
 * available, falling back to `MessageChannel` or `setTimeout(0)`.
 */
export function yieldToMain(): Promise<void> {
  const g = globalThis as typeof globalThis & {
    scheduler?: { yield?: () => Promise<void> };
  };

  if (g.scheduler && typeof g.scheduler.yield === "function") {
    return g.scheduler.yield();
  }

  if (typeof MessageChannel !== "undefined") {
    return new Promise<void>((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        channel.port2.close();
        resolve();
      };
      channel.port2.postMessage(undefined);
    });
  }

  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

function waitForPreloaderDone(capMs: number): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve();
  }

  if (document.documentElement?.dataset?.preloader !== "on") {
    return waitForIdleOrLcp();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      window.removeEventListener(PRELOADER_DONE_EVENT, onDone);
      if (cancelWait === finish) {
        cancelWait = null;
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const onDone = () => finish();

    cancelWait = finish;
    window.addEventListener(PRELOADER_DONE_EVENT, onDone, { once: true });
    timer = setTimeout(finish, capMs);
  });
}

function waitForIdleOrLcp(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const win = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        options?: { timeout?: number },
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const cleanup = () => {
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      if (cancelWait === finish) {
        cancelWait = null;
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    cancelWait = finish;

    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(finish, {
        timeout: IDLE_FALLBACK_TIMEOUT_MS,
      });
    } else {
      timerId = setTimeout(finish, 0);
    }
  });
}

async function drainQueue(generation: number): Promise<void> {
  if (draining || generation !== runGeneration) return;
  draining = true;

  try {
    let sliceStart = nowMs();

    while (queue.length > 0 && generation === runGeneration) {
      const next = queue.shift();
      if (!next) break;

      const taskStart = nowMs();
      let isAsync = false;

      try {
        const result = next.task.run();
        if (result !== undefined && typeof (result as PromiseLike<void>).then === "function") {
          isAsync = true;
          await result;
        }
        recordLog({
          id: next.task.id,
          priority: next.task.priority,
          startMs: taskStart,
          durationMs: nowMs() - taskStart,
          status: "ok",
        });
      } catch (err) {
        recordLog({
          id: next.task.id,
          priority: next.task.priority,
          startMs: taskStart,
          durationMs: nowMs() - taskStart,
          status: "error",
          error: err instanceof Error ? err.message : String(err),
        });
      }

      if (generation !== runGeneration) break;

      if (queue.length > 0 && (isAsync || nowMs() - sliceStart >= SLICE_BUDGET_MS)) {
        await yieldToMain();
        sliceStart = nowMs();
      }
    }
  } finally {
    if (generation === runGeneration) {
      draining = false;
    }
  }
}

/**
 * Enqueues a boot task ordered by ascending `priority` (FIFO on ties).
 * Duplicate `id`s are ignored once enqueued or executed.
 */
export function enqueueBootTask(task: BootTask): boolean {
  if (!task || !task.id || knownIds.has(task.id)) {
    return false;
  }

  knownIds.add(task.id);
  insertSorted({ task, seq: nextSeq++ });

  if (started && !draining && !waitPromise) {
    void drainQueue(runGeneration);
  }

  return true;
}

/**
 * Starts draining the boot queue. Safe to call multiple times; returns a
 * promise that resolves once the current drain cycle completes.
 */
export async function startBootScheduler(
  options: BootSchedulerOptions = {},
): Promise<void> {
  const { waitForPreloader = true } = options;
  const generation = runGeneration;
  started = true;

  if (waitForPreloader && !waitPromise) {
    const p = waitForPreloaderDone(PRELOADER_SAFETY_TIMEOUT_MS);
    waitPromise = p;
    await p;
    if (generation !== runGeneration) return;
    waitPromise = null;
  } else if (waitPromise) {
    await waitPromise;
    if (generation !== runGeneration) return;
  }

  await drainQueue(generation);
}

/**
 * Clears queue, deduplication state, active waiters, and dev boot log.
 * Intended for unit tests.
 */
export function resetBootScheduler(): void {
  runGeneration += 1;
  queue = [];
  knownIds.clear();
  bootLog.length = 0;
  nextSeq = 0;
  started = false;
  draining = false;
  const cancel = cancelWait;
  cancelWait = null;
  waitPromise = null;
  cancel?.();
}

/**
 * Returns a snapshot of executed boot task timings in development.
 * Always returns an empty array in production.
 */
export function getBootLog(): BootLogEntry[] {
  if (!isDev()) return [];
  return bootLog.slice();
}
