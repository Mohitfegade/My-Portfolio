import {
  beginTurnProbe,
  endTurnProbe,
  recordFrameSample,
  type TurnPerfSummary,
} from "@/lib/book/perfProbe";
import { easeTurnProgress, stepSpring } from "@/lib/book/turnMath";

export type FrameLoopMode = "auto" | "spring" | "drag";

export interface FrameLoopState {
  mode: FrameLoopMode;
  p: number;
  v: number;
  fromP: number;
  targetP: 0 | 1;
  startTime: number;
  durationMs: number;
}

export interface BookFrameLoopCallbacks<
  TState extends FrameLoopState = FrameLoopState,
> {
  /** Single batched DOM write callback executed at most once per rAF when p changed or dirty. */
  applyFrame: (state: TState) => void;
  /** Called after an auto/spring turn settles and rAF + perfProbe have stopped. */
  onSettle?: (state: TState, summary: TurnPerfSummary) => void;
  /** Called if the loop is explicitly cancelled before settling. */
  onCancel?: (state: TState, summary: TurnPerfSummary) => void;
  /** Optional scheduler overrides (primarily for headless tests). */
  scheduler?: {
    requestAnimationFrame?: (cb: FrameRequestCallback) => number;
    cancelAnimationFrame?: (id: number) => void;
    now?: () => number;
  };
}

export interface BookFrameLoop<
  TState extends FrameLoopState = FrameLoopState,
> {
  start: (initialState: TState, triggerTs?: number) => void;
  updateDrag: (p: number, patch?: Partial<TState>) => void;
  transitionTo: (next: Partial<TState> & { mode: FrameLoopMode }) => void;
  markDirty: () => void;
  stop: (reason?: "cancel" | "settle") => TurnPerfSummary | null;
  isActive: () => boolean;
  getState: () => TState | null;
}

const PROGRESS_EPSILON = 0.0005;
const SPRING_MAX_DT_MS = 32;

/**
 * Single dedicated rAF manager for auto, spring, and drag book turns.
 * - Zero idle loops: started only on turn/drag start, stopped immediately on settle/cancel.
 * - Zero DOM reads and zero React state updates inside the frame callback.
 * - Skips redundant DOM writes during stationary drag holds (`|p - lastRenderedP| < 0.0005 && !dirty`).
 */
export function createBookFrameLoop<
  TState extends FrameLoopState = FrameLoopState,
>(callbacks: BookFrameLoopCallbacks<TState>): BookFrameLoop<TState> {
  let active = false;
  let rafId: number | null = null;
  let stateRef: TState | null = null;
  let lastFrameTs = 0;
  let lastRenderedP = Number.NaN;
  let dirty = false;

  const getNow = (): number => {
    if (callbacks.scheduler?.now) return callbacks.scheduler.now();
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  };

  const scheduleRaf = (cb: FrameRequestCallback): number => {
    if (callbacks.scheduler?.requestAnimationFrame) {
      return callbacks.scheduler.requestAnimationFrame(cb);
    }
    return globalThis.requestAnimationFrame(cb);
  };

  const cancelScheduledRaf = (id: number): void => {
    if (callbacks.scheduler?.cancelAnimationFrame) {
      callbacks.scheduler.cancelAnimationFrame(id);
      return;
    }
    globalThis.cancelAnimationFrame(id);
  };

  const cancelRafOnly = (): void => {
    if (rafId !== null) {
      cancelScheduledRaf(rafId);
      rafId = null;
    }
  };

  const tick = (rafTs: number): void => {
    rafId = null;
    if (!active || !stateRef) return;

    const state = stateRef;
    const now =
      typeof rafTs === "number" && Number.isFinite(rafTs) ? rafTs : getNow();
    const jsStart = getNow();
    const frameDeltaMs = Math.max(0, now - lastFrameTs);
    lastFrameTs = now;

    let settled = false;

    if (state.mode === "auto") {
      const duration = Math.max(1, state.durationMs);
      const rawT = Math.min(1, Math.max(0, (now - state.startTime) / duration));
      const eased = easeTurnProgress(rawT);
      state.p = state.fromP + (state.targetP - state.fromP) * eased;
      settled = rawT >= 1;
    } else if (state.mode === "spring") {
      // Clamp timestep to <= 32ms so a main-thread hitch never jumps the leaf across the spread.
      const dtMs = Math.min(SPRING_MAX_DT_MS, frameDeltaMs);
      const res = stepSpring({ p: state.p, v: state.v }, state.targetP, dtMs);
      state.p = res.p;
      state.v = res.v;
      settled = res.done;
    }

    const pDelta = Number.isFinite(lastRenderedP)
      ? Math.abs(state.p - lastRenderedP)
      : Number.POSITIVE_INFINITY;
    const shouldApply =
      dirty ||
      pDelta >= PROGRESS_EPSILON ||
      (settled && state.p !== lastRenderedP);

    if (shouldApply) {
      callbacks.applyFrame(state);
      lastRenderedP = state.p;
      dirty = false;
    }

    // Re-entrant stop/cancel inside applyFrame must halt immediately without scheduling another frame.
    if (!active) return;

    const jsMs = Math.max(0, getNow() - jsStart);
    recordFrameSample(frameDeltaMs, jsMs);

    if (settled) {
      active = false;
      const settledState = state;
      stateRef = null;
      const summary = endTurnProbe();
      callbacks.onSettle?.(settledState, summary);
      return;
    }

    rafId = scheduleRaf(tick);
  };

  const stop = (
    reason: "cancel" | "settle" = "cancel",
  ): TurnPerfSummary | null => {
    cancelRafOnly();
    if (!active || !stateRef) {
      active = false;
      stateRef = null;
      return null;
    }

    const prevState = stateRef;
    active = false;
    stateRef = null;
    dirty = false;
    lastRenderedP = Number.NaN;

    const summary = endTurnProbe();
    if (reason === "settle") {
      callbacks.onSettle?.(prevState, summary);
    } else {
      callbacks.onCancel?.(prevState, summary);
    }
    return summary;
  };

  const start = (initialState: TState, triggerTs?: number): void => {
    if (active) {
      stop("cancel");
    } else {
      cancelRafOnly();
    }

    stateRef = initialState;
    active = true;
    lastRenderedP = Number.NaN;
    dirty = true;
    lastFrameTs = getNow();

    beginTurnProbe(triggerTs);
    rafId = scheduleRaf(tick);
  };

  const updateDrag = (p: number, patch?: Partial<TState>): void => {
    if (!active || !stateRef) return;
    stateRef.p = p;
    if (patch) {
      Object.assign(stateRef, patch);
      dirty = true;
    }
  };

  const transitionTo = (
    next: Partial<TState> & { mode: FrameLoopMode },
  ): void => {
    if (!active || !stateRef) return;
    Object.assign(stateRef, next);
    dirty = true;
    if (rafId === null) {
      lastFrameTs = getNow();
      rafId = scheduleRaf(tick);
    }
  };

  const markDirty = (): void => {
    if (!active) return;
    dirty = true;
  };

  return {
    start,
    updateDrag,
    transitionTo,
    markDirty,
    stop,
    isActive: () => active,
    getState: () => stateRef,
  };
}
