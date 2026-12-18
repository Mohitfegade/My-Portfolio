import { gsap, ScrollTrigger } from "@/lib/gsap/register";
import {
  HERO_SHADER_IDLE_FPS,
  HERO_SHADER_MAX_DPR,
  HERO_SHADER_MODE,
} from "@/lib/hero-shader/config";
import { createHeroRenderer } from "@/lib/hero-shader/createHeroRenderer";
import { createShaderGovernor } from "@/lib/hero-shader/governor";
import { readHeroPalette, type HeroPalette } from "@/lib/hero-shader/palette";
import type {
  HeroRendererOpts,
  HeroShaderMode,
  Quality,
} from "@/lib/hero-shader/types";

const VELOCITY_SCALE_PX_PER_SEC = 2500;
const TARGET_VELOCITY_DECAY_RATE = 4.5; // ~0.6s exponential decay when scroll stops
const VELOCITY_SMOOTH_RATE = 8;
const PROGRESS_SMOOTH_RATE = 12;
const SCROLL_STOP_GRACE_MS = 32;
const IDLE_VELOCITY_EPSILON = 0.01;
const IDLE_PROGRESS_EPSILON = 0.001;
const IDLE_JITTER_TOLERANCE_MS = 2.5;
const IDLE_FRAME_INTERVAL_MS =
  1000 / HERO_SHADER_IDLE_FPS - IDLE_JITTER_TOLERANCE_MS;
const MAX_SIM_DT_SEC = 0.1;

export interface HeroScrollDriverOptions {
  heroEl: HTMLElement;
  canvas: HTMLCanvasElement;
  mode?: HeroShaderMode;
  quality?: Quality;
  scale?: number;
  palette?: HeroPalette;
  portrait?: HeroRendererOpts["portrait"];
  onFirstFrame?: () => void;
  onUnavailable?: () => void;
}

export interface HeroScrollDriver {
  isActive: () => boolean;
  setQuality: (quality: Quality) => void;
  dispose: () => void;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return value <= min ? min : value >= max ? max : value;
}

function readCappedDpr(): number {
  if (typeof window === "undefined") return 1;
  return Math.min(Math.max(window.devicePixelRatio || 1, 0.5), HERO_SHADER_MAX_DPR);
}

function createNoopDriver(): HeroScrollDriver {
  return {
    isActive: () => false,
    setQuality: () => {},
    dispose: () => {},
  };
}

/**
 * Coordinates the hero WebGL renderer with a single ScrollTrigger and GSAP ticker loop.
 * Performs zero DOM layout reads inside the tick callback, pauses cleanly off-screen or
 * when the document is hidden, throttles to 30fps while idle, and delegates quality
 * step-downs to `createShaderGovernor`.
 */
export function createHeroScrollDriver({
  heroEl,
  canvas,
  mode = HERO_SHADER_MODE,
  quality,
  scale,
  palette,
  portrait,
  onFirstFrame,
  onUnavailable,
}: HeroScrollDriverOptions): HeroScrollDriver {
  if (typeof window === "undefined" || typeof document === "undefined" || !heroEl || !canvas) {
    onUnavailable?.();
    return createNoopDriver();
  }

  let disposed = false;
  let tickerAttached = false;
  let triggerActive = false;
  let contextLost = false;
  let hasRenderedFirstFrame = false;
  let didDrawLastTick = false;

  const initialQuality: Quality = quality ?? 2;
  const governor = createShaderGovernor(initialQuality);

  let targetProgress = 0;
  let progress = 0;
  let targetVelocity = 0;
  let velocity = 0;
  let lastScrollTs = 0;
  let prevTickTs = 0;
  let lastDrawTs = 0;
  let timeSec = 0;

  let cachedCssW = Math.max(1, Math.round(canvas.clientWidth || heroEl.clientWidth || 1));
  let cachedCssH = Math.max(1, Math.round(canvas.clientHeight || heroEl.clientHeight || 1));
  let cachedDpr = readCappedDpr();

  let rendererRef: ReturnType<typeof createHeroRenderer> = null;
  let triggerRef: globalThis.ScrollTrigger | null = null;
  let resizeObserver: ResizeObserver | null = null;

  function syncCanvasSize(cssW?: number, cssH?: number): void {
    if (disposed || !rendererRef) return;
    const nextW = Math.max(
      1,
      Math.round(cssW && cssW > 0 ? cssW : canvas.clientWidth || heroEl.clientWidth || cachedCssW)
    );
    const nextH = Math.max(
      1,
      Math.round(cssH && cssH > 0 ? cssH : canvas.clientHeight || heroEl.clientHeight || cachedCssH)
    );
    const nextDpr = readCappedDpr();

    if (nextW !== cachedCssW || nextH !== cachedCssH || nextDpr !== cachedDpr) {
      cachedCssW = nextW;
      cachedCssH = nextH;
      cachedDpr = nextDpr;
      rendererRef.resize(cachedCssW, cachedCssH, cachedDpr);
    }
  }

  function stopTicker(): void {
    if (!tickerAttached) return;
    tickerAttached = false;
    gsap.ticker.remove(onTick);
    prevTickTs = 0;
    didDrawLastTick = false;
  }

  function startTicker(): void {
    if (disposed || tickerAttached || !triggerActive || contextLost || document.hidden) {
      return;
    }
    tickerAttached = true;
    prevTickTs = 0;
    didDrawLastTick = false;
    gsap.ticker.add(onTick);
  }

  function onTick(): void {
    if (disposed || contextLost || document.hidden || !triggerActive || !rendererRef) {
      stopTicker();
      return;
    }

    const now = performance.now();
    const rawDtMs = prevTickTs > 0 ? now - prevTickTs : 1000 / 60;
    prevTickTs = now;

    if (didDrawLastTick) {
      didDrawLastTick = false;
      const steppedQuality = governor.recordFrame(rawDtMs);
      if (steppedQuality !== null) {
        rendererRef.setQuality(steppedQuality);
        rendererRef.resize(cachedCssW, cachedCssH, cachedDpr);
      }
    }

    const dt = Math.min(Math.max(rawDtMs / 1000, 0), MAX_SIM_DT_SEC);
    timeSec += dt;

    if (targetVelocity !== 0 && now - lastScrollTs > SCROLL_STOP_GRACE_MS) {
      targetVelocity *= Math.exp(-dt * TARGET_VELOCITY_DECAY_RATE);
      if (Math.abs(targetVelocity) < 0.0005) {
        targetVelocity = 0;
      }
    }

    const velAlpha = 1 - Math.exp(-dt * VELOCITY_SMOOTH_RATE);
    const progAlpha = 1 - Math.exp(-dt * PROGRESS_SMOOTH_RATE);

    velocity += (targetVelocity - velocity) * velAlpha;
    progress += (targetProgress - progress) * progAlpha;

    if (targetVelocity === 0 && Math.abs(velocity) < 0.0005) {
      velocity = 0;
    }
    if (Math.abs(targetProgress - progress) < 0.0001) {
      progress = targetProgress;
    }

    const isIdle =
      Math.abs(velocity) < IDLE_VELOCITY_EPSILON &&
      Math.abs(progress - targetProgress) < IDLE_PROGRESS_EPSILON;

    if (isIdle && hasRenderedFirstFrame && now - lastDrawTs < IDLE_FRAME_INTERVAL_MS) {
      return;
    }

    rendererRef.setProgress(progress);
    rendererRef.setVelocity(velocity);
    rendererRef.render(timeSec);

    lastDrawTs = now;
    hasRenderedFirstFrame = true;
    didDrawLastTick = true;
  }

  const resolvedPalette = palette ?? readHeroPalette();

  rendererRef = createHeroRenderer(canvas, {
    mode,
    palette: resolvedPalette,
    portrait,
    scale,
    onFirstFrame: () => {
      if (!disposed) {
        onFirstFrame?.();
      }
    },
    onContextLost: () => {
      if (disposed) return;
      contextLost = true;
      stopTicker();
    },
    onContextRestored: () => {
      if (disposed || !rendererRef) return;
      contextLost = false;
      rendererRef.setQuality(governor.getQuality());
      rendererRef.resize(cachedCssW, cachedCssH, cachedDpr);
      if (triggerActive && !document.hidden) {
        startTicker();
      }
    },
  });

  if (!rendererRef) {
    onUnavailable?.();
    return createNoopDriver();
  }

  rendererRef.setQuality(initialQuality);
  rendererRef.resize(cachedCssW, cachedCssH, cachedDpr);

  const onVisibilityChange = () => {
    if (disposed) return;
    if (document.hidden) {
      stopTicker();
    } else if (triggerActive && !contextLost) {
      startTicker();
    }
  };

  const onWindowResize = () => {
    syncCanvasSize();
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("resize", onWindowResize, { passive: true });

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        if (entry.target === canvas && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          syncCanvasSize(entry.contentRect.width, entry.contentRect.height);
          return;
        }
      }
      syncCanvasSize();
    });
    resizeObserver.observe(heroEl);
    if (canvas !== heroEl) {
      resizeObserver.observe(canvas);
    }
  }

  const isHeroTriggerActive = (st: ScrollTrigger): boolean => {
    if (st.isActive) return true;
    if (typeof window === "undefined") return false;
    const y = window.scrollY;
    return y >= 0 && y <= st.start + 1 && y < st.end;
  };

  triggerRef = ScrollTrigger.create({
    trigger: heroEl,
    start: "top top",
    end: "bottom top",
    onUpdate: (self) => {
      if (disposed) return;
      targetProgress = clamp(self.progress, 0, 1);
      targetVelocity = clamp(self.getVelocity() / VELOCITY_SCALE_PX_PER_SEC, -1, 1);
      lastScrollTs = performance.now();
    },
    onToggle: (self) => {
      if (disposed) return;
      triggerActive = isHeroTriggerActive(self);
      if (triggerActive) {
        startTicker();
      } else {
        stopTicker();
      }
    },
    onRefresh: (self) => {
      if (disposed) return;
      targetProgress = clamp(self.progress, 0, 1);
      triggerActive = isHeroTriggerActive(self);
      if (triggerActive) {
        startTicker();
      } else {
        stopTicker();
      }
    },
  });

  targetProgress = clamp(triggerRef.progress, 0, 1);
  progress = targetProgress;
  triggerActive = isHeroTriggerActive(triggerRef);

  if (triggerActive && !document.hidden) {
    startTicker();
  }

  return {
    isActive: () => !disposed && triggerActive,
    setQuality: (nextQuality: Quality) => {
      if (disposed || !rendererRef) return;
      rendererRef.setQuality(nextQuality);
      rendererRef.resize(cachedCssW, cachedCssH, cachedDpr);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      stopTicker();
      triggerRef?.kill();
      triggerRef = null;
      resizeObserver?.disconnect();
      resizeObserver = null;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onWindowResize);
      rendererRef?.dispose();
      rendererRef = null;
    },
  };
}
