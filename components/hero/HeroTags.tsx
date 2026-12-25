"use client";

import { useEffect, useRef, type RefObject } from "react";
import { detectHeroTagsCapabilities } from "@/lib/hero-tags/capabilities";
import {
  getSizeScale,
  GRAVITY,
  LAYER,
  LIFE_MS,
  MASK_MARGIN_PX,
  MASK_REBUILD_DEBOUNCE_MS,
  MASK_SCALE,
  PHASES,
  PRELOADER_DONE_EVENT_NAME,
  SPAWN_DIST,
} from "@/lib/hero-tags/config";
import { createFreeSpaceMask } from "@/lib/hero-tags/freeSpaceMask";
import { createParticleSystem } from "@/lib/hero-tags/particles";
import { createPointerSpawner } from "@/lib/hero-tags/pointerSpawner";
import {
  getInitialQuality,
  getQualityPreset,
  QualityGovernor,
} from "@/lib/hero-tags/quality";
import { createSpriteSet } from "@/lib/hero-tags/sprites";
import type {
  DebugParticleSnapshot,
  HeroTagsOverrides,
} from "@/lib/hero-tags/types";

declare global {
  interface Window {
    __heroTagsDebug?: {
      snapshot(): DebugParticleSnapshot[];
      tagBoxSize(): { w: number; h: number };
      fontSizePx(): number;
      sizeScale(): number;
    };
  }
}

export interface HeroTagsProps {
  heroRef: RefObject<HTMLElement | null>;
  layer?: "behind" | "front";
  debugMask?: boolean;
  overrides?: HeroTagsOverrides;
  skipIntro?: boolean;
  burstTrigger?: number;
  onStats?: (stats: { fps: number; alive: number }) => void;
}

export function HeroTags({
  heroRef,
  layer = LAYER,
  debugMask = false,
  overrides,
  skipIntro = false,
  burstTrigger = 0,
  onStats,
}: HeroTagsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const debugCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overridesRef = useRef<HeroTagsOverrides | undefined>(overrides);
  const burstRef = useRef<((count?: number) => void) | null>(null);

  useEffect(() => {
    overridesRef.current = overrides;
  }, [overrides]);

  useEffect(() => {
    if (burstTrigger > 0) {
      burstRef.current?.(4);
    }
  }, [burstTrigger]);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;

    const caps = detectHeroTagsCapabilities();
    if (!caps.allowed) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const initialQ = getInitialQuality(caps);
    const governor = new QualityGovernor(initialQ);
    let preset = getQualityPreset(initialQ);

    let cachedRect = hero.getBoundingClientRect();
    let cssW = Math.max(1, cachedRect.width);
    let cssH = Math.max(1, cachedRect.height);
    let currentDpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
    let currentScale =
      overridesRef.current?.sizeScale ?? getSizeScale(window.innerWidth || cssW);
    let isInView = true;

    const sprites = createSpriteSet(currentDpr, currentScale);
    const mask = createFreeSpaceMask(hero, {
      scale: MASK_SCALE,
      margin: overridesRef.current?.marginPx ?? MASK_MARGIN_PX,
    });

    const particles = createParticleSystem(sprites, {
      maxTags: overridesRef.current?.maxTags ?? preset.maxTags,
      maxConfetti: preset.maxConfetti,
      getBounds: () => ({ w: cssW, h: cssH }),
      getGravity: () => overridesRef.current?.gravity ?? GRAVITY,
      getReadHoldMs: () =>
        overridesRef.current?.readHoldMs ?? PHASES.READ_HOLD_MS,
      getLifeRangeMs: () => {
        const min = overridesRef.current?.lifeMinMs ?? LIFE_MS[0];
        const max = overridesRef.current?.lifeMaxMs ?? LIFE_MS[1];
        return [min, Math.max(min, max)] as const;
      },
    });

    // Dev-only debug snapshot hook for scripts/measure-hero-tags.mjs
    if (process.env.NODE_ENV !== "production") {
      window.__heroTagsDebug = {
        snapshot: () => particles.getDebugSnapshot(),
        tagBoxSize: () => ({ ...sprites.tagBoxSize }),
        fontSizePx: () => sprites.fontSizePx,
        sizeScale: () => sprites.sizeScale,
      };
    }

    const paintDebugMask = () => {
      const dbg = debugCanvasRef.current;
      if (!debugMask || !dbg) return;
      const src = mask.debugCanvas();
      dbg.width = src.width;
      dbg.height = src.height;
      const dctx = dbg.getContext("2d");
      if (dctx) {
        dctx.clearRect(0, 0, dbg.width, dbg.height);
        dctx.drawImage(src, 0, 0);
      }
    };

    const resizeCanvas = () => {
      cachedRect = hero.getBoundingClientRect();
      cssW = Math.max(1, cachedRect.width);
      cssH = Math.max(1, cachedRect.height);
      const nextDpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
      const pxW = Math.max(1, Math.round(cssW * nextDpr));
      const pxH = Math.max(1, Math.round(cssH * nextDpr));
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      ctx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);

      const nextScale =
        overridesRef.current?.sizeScale ?? getSizeScale(window.innerWidth || cssW);
      const scaleChanged =
        Math.abs(nextScale - currentScale) / Math.max(0.01, currentScale) >= 0.1;

      if (nextDpr !== currentDpr || scaleChanged) {
        currentDpr = nextDpr;
        currentScale = nextScale;
        sprites.rebuild(currentDpr, currentScale);
      }
    };

    let rebuildTimer: number | null = null;
    const scheduleRebuild = () => {
      if (rebuildTimer !== null) window.clearTimeout(rebuildTimer);
      rebuildTimer = window.setTimeout(() => {
        rebuildTimer = null;
        resizeCanvas();
        mask.rebuild();
        paintDebugMask();
      }, MASK_REBUILD_DEBOUNCE_MS);
    };

    resizeCanvas();
    mask.rebuild();
    paintDebugMask();

    let rafId: number | null = null;
    let lastTime = 0;
    let fpsFrames = 0;
    let fpsTimer = 0;

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    };

    const tick = (now: number) => {
      if (document.hidden || !isInView) {
        stopLoop();
        return;
      }
      if (lastTime === 0) lastTime = now;
      const dtMs = now - lastTime;
      lastTime = now;

      particles.step(dtMs / 1000);
      ctx.clearRect(0, 0, cssW, cssH);
      particles.draw(ctx);

      const nextQ = governor.recordFrame(dtMs);
      if (nextQ !== null) {
        preset = getQualityPreset(nextQ);
        resizeCanvas();
      }

      if (onStats) {
        fpsFrames += 1;
        fpsTimer += dtMs;
        if (fpsTimer >= 250) {
          onStats({
            fps: Math.round((fpsFrames * 1000) / Math.max(1, fpsTimer)),
            alive: particles.alive,
          });
          fpsFrames = 0;
          fpsTimer = 0;
        }
      }

      if (particles.alive > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        stopLoop();
        if (onStats) onStats({ fps: 0, alive: 0 });
      }
    };

    const ensureLoop = () => {
      if (rafId !== null || document.hidden || !isInView) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const spawner = createPointerSpawner({
      hero,
      mask,
      particles,
      onSpawn: ensureLoop,
      getTagBoxSize: () => sprites.tagBoxSize,
      getSpawnDist: () => overridesRef.current?.spawnDist ?? SPAWN_DIST,
      getRect: () => cachedRect,
      isActive: () => isInView && !document.hidden,
      skipIntro,
    });
    burstRef.current = (count?: number) => {
      spawner.triggerBurstNow(count);
    };

    const ro = new ResizeObserver(scheduleRebuild);
    ro.observe(hero);

    const io = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
        if (!isInView) {
          stopLoop();
        } else {
          cachedRect = hero.getBoundingClientRect();
          if (particles.alive > 0) ensureLoop();
        }
      },
      { threshold: 0 },
    );
    io.observe(hero);

    const handleScroll = () => {
      cachedRect = hero.getBoundingClientRect();
    };
    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else if (particles.alive > 0 && isInView) {
        ensureLoop();
      }
    };
    const handlePreloaderDone = () => {
      scheduleRebuild();
    };

    window.addEventListener("resize", scheduleRebuild, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener(PRELOADER_DONE_EVENT_NAME, handlePreloaderDone);

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        sprites.rebuild(currentDpr, currentScale);
        mask.rebuild();
        paintDebugMask();
      });
    }

    const heroImg = hero.querySelector<HTMLImageElement>("img");
    if (heroImg && !heroImg.complete) {
      heroImg.addEventListener("load", scheduleRebuild, { once: true });
    }

    return () => {
      stopLoop();
      if (rebuildTimer !== null) window.clearTimeout(rebuildTimer);
      spawner.dispose();
      burstRef.current = null;
      mask.dispose();
      particles.clear();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("resize", scheduleRebuild);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener(PRELOADER_DONE_EVENT_NAME, handlePreloaderDone);
      if (process.env.NODE_ENV !== "production") {
        delete window.__heroTagsDebug;
      }
    };
  }, [heroRef, debugMask, skipIntro, onStats]);

  const zClass = layer === "front" ? "z-[35]" : "z-[5]";

  return (
    <>
      <canvas
        ref={canvasRef}
        data-hero-tags-canvas="true"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${zClass}`}
      />
      {debugMask ? (
        <canvas
          ref={debugCanvasRef}
          data-hero-tags-canvas="true"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[40] h-full w-full opacity-70"
        />
      ) : null}
    </>
  );
}

export default HeroTags;
