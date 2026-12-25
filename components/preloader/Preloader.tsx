"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  detectPreloaderCapabilities,
  type PreloaderPath,
} from "@/lib/preloader/capabilities";
import {
  FALLBACK_STILL_HOLD_MS,
  PRELOADER_ASSETS,
  REDUCED_MOTION_FADE_MS,
  RIPPLE_AMPLITUDE,
  RIPPLE_CENTER,
  RIPPLE_DECAY,
  RIPPLE_EDGE_WOBBLE,
  RIPPLE_FREQ,
  RIPPLE_GLOW,
  RIPPLE_MS,
  RIPPLE_START_BEFORE_END_MS,
  RIPPLE_WIDTH,
  TOTAL_CAP_MS,
  VIDEO_MAX_MS,
} from "@/lib/preloader/config";
import {
  completePreloaderCleanup,
  lockPageScroll,
  setBackgroundInert,
  waitForHeroReady,
} from "@/lib/preloader/exit";
import { isPreloaderActive } from "@/lib/preloader/handoff";
import type { WaterTransition } from "@/lib/preloader/water/WaterTransition";

const subscribeNoop = () => () => {};
// Render the overlay + poster + <video> in initial SSR HTML so first visits
// paint immediately without post-FCP DOM injection. Repeat visits, hash links,
// and non-root routes are hidden synchronously before first paint by the
// inline <head> gate script setting html[data-preloader="off"] (display: none).
const getServerSnapshot = () => true;

interface RevealController {
  finishNow(): void;
}

interface PreloaderVideoStats {
  presentedFrames: number;
  droppedFrames: number;
  totalFrames: number;
  dropRate: number;
  durationMs: number;
}

type VideoWithRVFC = HTMLVideoElement & {
  requestVideoFrameCallback?: (
    cb: (now: DOMHighResTimeStamp, meta: { presentedFrames: number }) => void,
  ) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
  getVideoPlaybackQuality?: () => {
    totalVideoFrames: number;
    droppedVideoFrames: number;
  };
};

declare global {
  interface Window {
    __preloaderStats?: PreloaderVideoStats;
  }
}

const WATER_PREFETCH_BEFORE_END_MS = 600;

export function Preloader() {
  const gateActive = useSyncExternalStore(
    subscribeNoop,
    isPreloaderActive,
    getServerSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);
  const [showCanvas, setShowCanvas] = useState(false);
  const [showMedia, setShowMedia] = useState(true);
  const [showStill, setShowStill] = useState(false);
  const [phase, setPhase] = useState<"idle" | "video" | "ripple" | "done">("idle");

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const mediaLayerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stillRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);

  const startedExitRef = useRef(false);
  const finishedRef = useRef(false);
  const waterRef = useRef<WaterTransition | null>(null);
  const revealRef = useRef<RevealController | null>(null);
  const activePathRef = useRef<PreloaderPath>("video-water");
  const qualityRef = useRef<0 | 1 | 2>(2);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const prefetchedWaterRef = useRef(false);
  const rvfcHandleRef = useRef<number | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const cleanupNow = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();

    waterRef.current?.dispose();
    waterRef.current = null;
    revealRef.current = null;

    // Removal order per spec: canvas -> video -> overlay -> data-preloader="off"
    setShowCanvas(false);
    setShowMedia(false);
    setPhase("done");
    setDismissed(true);

    completePreloaderCleanup();

    // Return keyboard focus cleanly to the document start
    try {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      const skipTarget =
        document.querySelector<HTMLElement>("main") ?? document.body;
      if (skipTarget && !skipTarget.hasAttribute("tabindex")) {
        skipTarget.setAttribute("tabindex", "-1");
      }
      skipTarget?.focus({ preventScroll: true });
    } catch {
      // Ignore focus errors in restricted environments
    }
  };

  const skipImmediately = () => {
    if (finishedRef.current) return;
    if (waterRef.current) {
      waterRef.current.finishNow();
    }
    if (revealRef.current) {
      revealRef.current.finishNow();
    }
    cleanupNow();
  };

  useEffect(() => {
    if (!isPreloaderActive()) return;

    const caps = detectPreloaderCapabilities();
    activePathRef.current = caps.path;
    qualityRef.current = caps.quality;

    lockPageScroll(true);
    setBackgroundInert(true);

    // Focus Skip button once mounted for keyboard accessibility
    window.requestAnimationFrame(() => {
      if (caps.path === "video-water" || caps.path === "video-css") {
        setPhase("video");
      } else {
        setPhase("ripple");
      }
      skipBtnRef.current?.focus({ preventScroll: true });
    });

    const addTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
      return id;
    };

    // Absolute hard cap across video + ripple so the overlay can never get stuck
    addTimer(() => {
      skipImmediately();
    }, TOTAL_CAP_MS);

    const runExit = async (useStillSource: boolean) => {
      if (startedExitRef.current || finishedRef.current) return;
      startedExitRef.current = true;
      setPhase("ripple");

      if (progressRef.current) {
        progressRef.current.style.transform = "scaleX(1)";
      }

      const video = videoRef.current;
      if (video && !useStillSource) {
        try {
          video.pause();
          if (video.duration && Number.isFinite(video.duration)) {
            video.currentTime = Math.max(0, video.duration - 0.02);
          }
        } catch {
          // Ignore seek errors
        }
      }

      await waitForHeroReady();
      if (finishedRef.current) return;

      const mediaLayer = mediaLayerRef.current;
      const path = activePathRef.current;

      // 1. Reduced motion: simple 300ms cross-fade
      if (path === "reduced-motion") {
        if (!mediaLayer) {
          cleanupNow();
          return;
        }
        const { runReducedMotionFade } = await import(
          "@/lib/preloader/fallbackReveal"
        );
        if (finishedRef.current) return;
        const handle = runReducedMotionFade(mediaLayer, REDUCED_MOTION_FADE_MS);
        revealRef.current = handle;
        await handle.promise;
        cleanupNow();
        return;
      }

      // 2. WebGL water ripple (lazy-loaded)
      const wantsWater = path === "video-water" || path === "still-water";
      const sourceEl = useStillSource ? stillRef.current : videoRef.current;

      if (wantsWater && sourceEl) {
        setShowCanvas(true);
        // Wait one frame for the canvas ref to mount
        await new Promise<void>((r) => window.requestAnimationFrame(() => r()));
        if (finishedRef.current) return;

        const canvas = canvasRef.current;
        if (canvas) {
          const { createWaterTransition } = await import(
            "@/lib/preloader/water/WaterTransition"
          );
          if (finishedRef.current) return;

          const water = createWaterTransition(canvas, sourceEl, {
            center: [RIPPLE_CENTER[0], RIPPLE_CENTER[1]],
            amplitude: RIPPLE_AMPLITUDE,
            freq: RIPPLE_FREQ,
            width: RIPPLE_WIDTH,
            decay: RIPPLE_DECAY,
            glow: RIPPLE_GLOW,
            wobble: RIPPLE_EDGE_WOBBLE,
            durationMs: RIPPLE_MS,
            quality: qualityRef.current,
          });

          if (water) {
            waterRef.current = water;
            // Canvas is now on top at uT=0; hide underlying media layer cleanly so live hero shows inside the ripple
            setShowMedia(false);
            await water.start();
            cleanupNow();
            return;
          }
          setShowCanvas(false);
        }
      }

      // 3. CSS radial mask reveal fallback (no WebGL)
      if (!mediaLayer) {
        cleanupNow();
        return;
      }
      const { runCssRadialReveal } = await import(
        "@/lib/preloader/fallbackReveal"
      );
      if (finishedRef.current) return;
      const handle = runCssRadialReveal(mediaLayer, RIPPLE_MS, RIPPLE_CENTER);
      revealRef.current = handle;
      await handle.promise;
      cleanupNow();
    };

    const startStillFallback = () => {
      if (startedExitRef.current || finishedRef.current) return;
      setShowStill(true);
      if (progressRef.current) {
        progressRef.current.style.transform = "scaleX(1)";
      }
      addTimer(() => {
        void runExit(true);
      }, FALLBACK_STILL_HOLD_MS);
    };

    // Keyboard shortcuts: Esc or Enter skips immediately during video or ripple
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        skipImmediately();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Handle tab becoming hidden mid-ripple so it resolves cleanly
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && startedExitRef.current) {
        skipImmediately();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Kick off either still fallback or trimmed video playback
    let detachVideoListeners: (() => void) | null = null;
    if (
      caps.path === "still-water" ||
      caps.path === "still-css" ||
      caps.path === "reduced-motion"
    ) {
      startStillFallback();
    } else {
      const videoMaxTimer = addTimer(() => {
        void runExit(false);
      }, VIDEO_MAX_MS);

      rafRef.current = window.requestAnimationFrame(() => {
        const video = videoRef.current as VideoWithRVFC | null;
        if (!video || finishedRef.current) return;

        // Dev-only requestVideoFrameCallback dropped-frame tracking (zero prod overhead)
        const devStartMs =
          process.env.NODE_ENV !== "production" ? performance.now() : 0;
        let devPresented = 0;
        let devDropped = 0;
        let devLastPresented = -1;
        let devStatsReported = false;

        const stopDevFrameTracking = () => {
          if (process.env.NODE_ENV !== "production") {
            if (
              rvfcHandleRef.current !== null &&
              typeof video.cancelVideoFrameCallback === "function"
            ) {
              video.cancelVideoFrameCallback(rvfcHandleRef.current);
              rvfcHandleRef.current = null;
            }
            if (devStatsReported) return;
            devStatsReported = true;
            const quality = video.getVideoPlaybackQuality?.();
            const total = quality?.totalVideoFrames ?? devPresented + devDropped;
            const dropped = quality?.droppedVideoFrames ?? devDropped;
            const presented = Math.max(0, devPresented || total - dropped);
            const dropRate = total > 0 ? dropped / total : 0;
            const stats: PreloaderVideoStats = {
              presentedFrames: presented,
              droppedFrames: dropped,
              totalFrames: total,
              dropRate,
              durationMs: Math.round(performance.now() - devStartMs),
            };
            window.__preloaderStats = stats;
            console.info(
              `[preloader] frames: ${presented}/${total} presented, ${dropped} dropped (${(dropRate * 100).toFixed(1)}%) in ${stats.durationMs}ms`,
            );
          }
        };

        if (
          process.env.NODE_ENV !== "production" &&
          typeof video.requestVideoFrameCallback === "function"
        ) {
          const onVideoFrame = (
            _now: DOMHighResTimeStamp,
            meta: { presentedFrames: number },
          ) => {
            if (startedExitRef.current || finishedRef.current) return;
            devPresented = meta.presentedFrames;
            if (devLastPresented >= 0 && meta.presentedFrames > devLastPresented + 1) {
              devDropped += meta.presentedFrames - devLastPresented - 1;
            }
            devLastPresented = meta.presentedFrames;
            rvfcHandleRef.current =
              video.requestVideoFrameCallback?.(onVideoFrame) ?? null;
          };
          rvfcHandleRef.current = video.requestVideoFrameCallback(onVideoFrame);
        }

        const maybePrefetchWaterChunk = (remainingMs: number) => {
          if (
            prefetchedWaterRef.current ||
            activePathRef.current !== "video-water" ||
            remainingMs > WATER_PREFETCH_BEFORE_END_MS
          ) {
            return;
          }
          prefetchedWaterRef.current = true;
          const prefetch = () => {
            if (!finishedRef.current) {
              void import("@/lib/preloader/water/WaterTransition");
            }
          };
          const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
          };
          if (typeof win.requestIdleCallback === "function") {
            win.requestIdleCallback(prefetch, { timeout: 300 });
          } else {
            addTimer(prefetch, 0);
          }
        };

        const onTimeUpdate = () => {
          if (startedExitRef.current || finishedRef.current) return;
          const dur = video.duration;
          if (!dur || !Number.isFinite(dur)) return;

          const pct = Math.min(1, video.currentTime / dur);
          if (progressRef.current) {
            progressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
          }

          const remainingMs = (dur - video.currentTime) * 1000;
          maybePrefetchWaterChunk(remainingMs);
          if (remainingMs <= RIPPLE_START_BEFORE_END_MS) {
            window.clearTimeout(videoMaxTimer);
            stopDevFrameTracking();
            void runExit(false);
          }
        };

        const onEnded = () => {
          window.clearTimeout(videoMaxTimer);
          stopDevFrameTracking();
          void runExit(false);
        };

        const onError = () => {
          window.clearTimeout(videoMaxTimer);
          stopDevFrameTracking();
          startStillFallback();
        };

        video.addEventListener("timeupdate", onTimeUpdate);
        video.addEventListener("ended", onEnded);
        video.addEventListener("error", onError);

        detachVideoListeners = () => {
          stopDevFrameTracking();
          video.removeEventListener("timeupdate", onTimeUpdate);
          video.removeEventListener("ended", onEnded);
          video.removeEventListener("error", onError);
        };

        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            window.clearTimeout(videoMaxTimer);
            startStillFallback();
          });
        }

        // Smooth progress bar update independent of low-frequency timeupdate events
        const tickProgress = () => {
          if (startedExitRef.current || finishedRef.current) return;
          const dur = video.duration;
          if (dur && Number.isFinite(dur) && progressRef.current) {
            const pct = Math.min(1, video.currentTime / dur);
            progressRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
          }
          rafRef.current = window.requestAnimationFrame(tickProgress);
        };
        rafRef.current = window.requestAnimationFrame(tickProgress);
      });
    }

    return () => {
      detachVideoListeners?.();
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearTimers();
      waterRef.current?.dispose();
      waterRef.current = null;
      if (!finishedRef.current) {
        lockPageScroll(false);
        setBackgroundInert(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!gateActive || dismissed || phase === "done") return null;

  return (
    <div
      ref={overlayRef}
      data-preloader-overlay="true"
      data-intentional-motion="true"
      aria-label="Loading portfolio"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] overflow-hidden select-none"
      style={{
        backgroundColor: showMedia ? "var(--preloader-bg, #ebe8e1)" : "transparent",
      }}
    >
      {/* Underlying video / still media layer */}
      {showMedia ? (
        <div
          ref={mediaLayerRef}
          className="absolute inset-0 h-full w-full"
          style={{
            backgroundColor: "var(--preloader-bg, #ebe8e1)",
            backgroundImage: `url(${PRELOADER_ASSETS.firstStill})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {!showStill ? (
            <video
              ref={videoRef}
              muted
              playsInline
              preload="metadata"
              poster={PRELOADER_ASSETS.firstStill}
              aria-hidden="true"
              className="h-full w-full object-cover object-center"
            >
              <source src={PRELOADER_ASSETS.webm} type="video/webm" />
              <source src={PRELOADER_ASSETS.mp4} type="video/mp4" />
            </video>
          ) : null}

          <img
            ref={stillRef}
            src={PRELOADER_ASSETS.lastStill}
            alt=""
            aria-hidden="true"
            decoding="sync"
            className={`absolute inset-0 h-full w-full object-cover object-center ${
              showStill ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />
        </div>
      ) : null}

      {/* Water-ripple WebGL canvas drawn on top only during the exit ripple */}
      {showCanvas ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      ) : null}

      {/* Thin progress line (covers the video phase only) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#14110F]/10 transition-opacity duration-200 ${
          phase === "ripple" ? "opacity-0" : "opacity-100"
        }`}
      >
        <div
          ref={progressRef}
          className="h-full w-full origin-left bg-[#FF6A13]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Accessible Skip control */}
      <button
        ref={skipBtnRef}
        type="button"
        onClick={skipImmediately}
        className="absolute right-5 bottom-5 z-10 rounded-full border border-[#14110F]/15 bg-[#FAF7F2]/90 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#14110F] shadow-sm backdrop-blur-sm transition-colors hover:bg-[#14110F] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
      >
        Skip
      </button>
    </div>
  );
}

export default Preloader;
