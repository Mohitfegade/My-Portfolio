"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Pause, Play, RotateCcw } from "lucide-react";
import { Magnetic } from "@/components/ui/Magnetic";
import { siteData } from "@/data/site";
import { gsap } from "@/lib/gsap/core";
import { canUseMagnetic, MEDIA_QUERIES, prefersReducedMotion } from "@/lib/gsap/media";
import {
  HERO_SHADER_MAX_DPR,
  HERO_SHADER_MODE,
  HERO_SHADER_SCALE_BY_QUALITY,
} from "@/lib/hero-shader/config";
import { createHeroRenderer } from "@/lib/hero-shader/createHeroRenderer";
import { readHeroPalette, type HeroPalette } from "@/lib/hero-shader/palette";
import type {
  HeroRenderer,
  HeroShaderMode,
  Quality,
} from "@/lib/hero-shader/types";

type ContextStatus = "initializing" | "active" | "lost" | "restored" | "unavailable";

const QUALITY_OPTIONS: readonly { value: Quality; label: string }[] = [
  { value: 0, label: "0 Low" },
  { value: 1, label: "1 Med" },
  { value: 2, label: "2 High" },
] as const;

const MODE_OPTIONS: readonly { value: HeroShaderMode; label: string }[] = [
  { value: "background", label: "background" },
  { value: "portrait", label: "portrait" },
] as const;

function getExistingWebGLContext(
  canvas: HTMLCanvasElement
): WebGL2RenderingContext | WebGLRenderingContext | null {
  return (
    (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
    (canvas.getContext("webgl") as WebGLRenderingContext | null) ??
    (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null)
  );
}

function formatPx(val: number): string {
  const rounded = Math.abs(val) < 0.005 ? 0 : val;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(2)}px`;
}

function subscribeMediaQuery(query: string, onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia(query);
  mq.addEventListener?.("change", onStoreChange);
  return () => mq.removeEventListener?.("change", onStoreChange);
}

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  return subscribeMediaQuery(MEDIA_QUERIES.REDUCED_MOTION, onStoreChange);
}

function subscribeMagneticActive(onStoreChange: () => void): () => void {
  return subscribeMediaQuery(MEDIA_QUERIES.MAGNETIC_ACTIVE, onStoreChange);
}

export default function HeroShaderLabClient() {
  const reducedMotionActive = useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    () => false
  );
  const magneticEligible = useSyncExternalStore(
    subscribeMagneticActive,
    canUseMagnetic,
    () => true
  );

  // Shader state
  const [mode, setMode] = useState<HeroShaderMode>(HERO_SHADER_MODE);
  const [progress, setProgress] = useState<number>(0);
  const [velocity, setVelocity] = useState<number>(0);
  const [freezeTimeOverride, setFreezeTimeOverride] = useState<boolean | null>(
    null
  );
  const freezeTime = freezeTimeOverride ?? reducedMotionActive;
  const [quality, setQuality] = useState<Quality>(2);
  const [palette, setPalette] = useState<HeroPalette | null>(null);
  const [contextStatus, setContextStatus] =
    useState<ContextStatus>("initializing");
  const [contextEvents, setContextEvents] = useState<number>(0);
  const [portraitLoaded, setPortraitLoaded] = useState<boolean>(false);

  // Magnetic sandbox state
  const [magneticDisabled, setMagneticDisabled] = useState<boolean>(false);
  const [showZoneOutline, setShowZoneOutline] = useState<boolean>(true);

  // Refs for WebGL stage
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitImgRef = useRef<HTMLImageElement | null>(null);
  const rendererRef = useRef<HeroRenderer | null>(null);
  const loseExtRef = useRef<WEBGL_lose_context | null>(null);
  const portraitRectRef = useRef<{ x: number; y: number; w: number; h: number }>({
    x: 0.25,
    y: 0,
    w: 0.5,
    h: 1,
  });

  // Live uniform refs (read inside rAF without recreating WebGL context)
  const progressRef = useRef<number>(progress);
  const velocityRef = useRef<number>(velocity);
  const freezeTimeRef = useRef<boolean>(freezeTime);
  const qualityRef = useRef<Quality>(quality);
  const timeSecRef = useRef<number>(0);
  const fpsNodeRef = useRef<HTMLSpanElement | null>(null);
  const timeNodeRef = useRef<HTMLSpanElement | null>(null);

  // Refs for Magnetic sandbox telemetry
  const magButtonElRef = useRef<HTMLElement | null>(null);
  const magInnerElRef = useRef<HTMLElement | null>(null);
  const magBtnXRef = useRef<HTMLSpanElement | null>(null);
  const magBtnYRef = useRef<HTMLSpanElement | null>(null);
  const magInnerXRef = useRef<HTMLSpanElement | null>(null);
  const magInnerYRef = useRef<HTMLSpanElement | null>(null);
  const magRafRef = useRef<number>(0);
  const magHoldUntilRef = useRef<number>(0);

  useEffect(() => {
    progressRef.current = progress;
    rendererRef.current?.setProgress(progress);
  }, [progress]);

  useEffect(() => {
    velocityRef.current = velocity;
    rendererRef.current?.setVelocity(velocity);
  }, [velocity]);

  useEffect(() => {
    freezeTimeRef.current = freezeTime;
  }, [freezeTime]);

  useEffect(() => {
    qualityRef.current = quality;
    rendererRef.current?.setQuality(quality);
  }, [quality]);

  // Initial client palette sync (SSR-safe, non-synchronous in effect)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setPalette(readHeroPalette());
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const updatePortraitRect = useCallback(() => {
    const stage = stageRef.current;
    const img = portraitImgRef.current;
    if (!stage) return;

    const stageW = stage.clientWidth || 1;
    const stageH = stage.clientHeight || 1;
    const imgAspect =
      img && img.naturalWidth > 0 && img.naturalHeight > 0
        ? img.naturalWidth / img.naturalHeight
        : 4 / 5;

    const targetH = Math.min(stageH * 0.92, stageH);
    const targetW = Math.min(stageW * 0.9, targetH * imgAspect);
    const finalH = targetW / imgAspect;

    const wNorm = Math.min(1, Math.max(0.05, targetW / stageW));
    const hNorm = Math.min(1, Math.max(0.05, finalH / stageH));

    portraitRectRef.current.x = (1 - wNorm) * 0.5;
    portraitRectRef.current.y = 0;
    portraitRectRef.current.w = wNorm;
    portraitRectRef.current.h = hNorm;
  }, []);

  // Create and drive WebGL HeroRenderer when mode or palette changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const resolvedPalette = palette ?? readHeroPalette();
    let portraitImg: HTMLImageElement | undefined;

    if (mode === "portrait") {
      portraitImg = portraitImgRef.current ?? undefined;
      updatePortraitRect();
    }

    const renderer = createHeroRenderer(canvas, {
      mode,
      palette: resolvedPalette,
      portrait:
        mode === "portrait" && portraitImg
          ? { img: portraitImg, rect: portraitRectRef.current }
          : undefined,
      onFirstFrame: () => {
        setContextStatus((prev) => (prev === "lost" ? prev : "active"));
      },
      onContextLost: () => {
        setContextStatus("lost");
        setContextEvents((n) => n + 1);
      },
      onContextRestored: () => {
        setContextStatus("restored");
        setContextEvents((n) => n + 1);
        const activeRenderer = rendererRef.current;
        if (activeRenderer) {
          activeRenderer.setProgress(progressRef.current);
          activeRenderer.setVelocity(velocityRef.current);
          activeRenderer.setQuality(qualityRef.current);
          activeRenderer.resize(
            stage.clientWidth || 1,
            stage.clientHeight || 1,
            window.devicePixelRatio || 1
          );
        }
      },
    });

    if (!renderer) {
      const raf = requestAnimationFrame(() => setContextStatus("unavailable"));
      return () => cancelAnimationFrame(raf);
    }

    rendererRef.current = renderer;
    loseExtRef.current = null;

    const gl = getExistingWebGLContext(canvas);
    if (gl) {
      loseExtRef.current = gl.getExtension("WEBGL_lose_context");
    }

    renderer.setProgress(progressRef.current);
    renderer.setVelocity(velocityRef.current);
    renderer.setQuality(qualityRef.current);
    renderer.resize(
      stage.clientWidth || 1,
      stage.clientHeight || 1,
      window.devicePixelRatio || 1
    );

    const resizeObserver = new ResizeObserver(() => {
      if (mode === "portrait") {
        updatePortraitRect();
      }
      renderer.resize(
        stage.clientWidth || 1,
        stage.clientHeight || 1,
        window.devicePixelRatio || 1
      );
    });
    resizeObserver.observe(stage);

    let rafId = 0;
    let lastNow = performance.now();
    let fpsFrames = 0;
    let fpsWindowStart = lastNow;

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (!freezeTimeRef.current) {
        timeSecRef.current += dtSec;
      }

      renderer.render(timeSecRef.current);

      if (timeNodeRef.current) {
        timeNodeRef.current.textContent = `${timeSecRef.current.toFixed(2)}s`;
      }

      fpsFrames += 1;
      const elapsedFps = now - fpsWindowStart;
      if (elapsedFps >= 400) {
        const fps = Math.round((fpsFrames * 1000) / elapsedFps);
        if (fpsNodeRef.current) {
          fpsNodeRef.current.textContent = `${fps} FPS`;
        }
        fpsFrames = 0;
        fpsWindowStart = now;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.dispose();
      if (rendererRef.current === renderer) {
        rendererRef.current = null;
      }
      loseExtRef.current = null;
    };
  }, [mode, palette, updatePortraitRect]);

  // Magnetic live telemetry sampler (only runs while active / settling)
  const stopMagneticProbe = useCallback(() => {
    if (magRafRef.current) {
      cancelAnimationFrame(magRafRef.current);
      magRafRef.current = 0;
    }
  }, []);

  const updateMagneticReadout = useCallback(() => {
    const btn = magButtonElRef.current;
    const inner = magInnerElRef.current;

    const bx = btn ? Number(gsap.getProperty(btn, "x")) || 0 : 0;
    const by = btn ? Number(gsap.getProperty(btn, "y")) || 0 : 0;
    const ix = inner ? Number(gsap.getProperty(inner, "x")) || 0 : 0;
    const iy = inner ? Number(gsap.getProperty(inner, "y")) || 0 : 0;

    if (magBtnXRef.current) magBtnXRef.current.textContent = formatPx(bx);
    if (magBtnYRef.current) magBtnYRef.current.textContent = formatPx(by);
    if (magInnerXRef.current) magInnerXRef.current.textContent = formatPx(ix);
    if (magInnerYRef.current) magInnerYRef.current.textContent = formatPx(iy);

    return (
      Math.abs(bx) > 0.01 ||
      Math.abs(by) > 0.01 ||
      Math.abs(ix) > 0.01 ||
      Math.abs(iy) > 0.01
    );
  }, []);

  const startMagneticProbe = useCallback(
    (holdMs = 400) => {
      magHoldUntilRef.current = performance.now() + holdMs;
      if (magRafRef.current) return;

      const sample = () => {
        const moving = updateMagneticReadout();
        if (moving || performance.now() < magHoldUntilRef.current) {
          magRafRef.current = requestAnimationFrame(sample);
        } else {
          magRafRef.current = 0;
        }
      };

      magRafRef.current = requestAnimationFrame(sample);
    },
    [updateMagneticReadout]
  );

  useEffect(() => {
    return () => {
      stopMagneticProbe();
    };
  }, [stopMagneticProbe]);

  const handleToggleContextLoss = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ext = loseExtRef.current;
    if (!ext) {
      const gl = getExistingWebGLContext(canvas);
      ext = gl?.getExtension("WEBGL_lose_context") ?? null;
      loseExtRef.current = ext;
    }

    if (!ext) {
      setContextStatus("unavailable");
      return;
    }

    if (contextStatus === "lost") {
      ext.restoreContext();
    } else {
      ext.loseContext();
    }
  };

  const handleResetShader = () => {
    setProgress(0);
    setVelocity(0);
    setQuality(2);
    timeSecRef.current = 0;
  };

  const dprScale = HERO_SHADER_SCALE_BY_QUALITY[quality];

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-8 text-[#14110F] sm:px-6">
      <div className="mx-auto max-w-[1200px] space-y-8">
        {/* Top Lab Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#14110F]/15 bg-[#14110F] px-5 py-4 text-[#FAF7F2]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF6A13]">
              DEV LAB · HERO WEBGL &amp; GSAP MAGNETIC
            </p>
            <h1 className="font-display text-3xl uppercase tracking-tight">
              Hero Shader &amp; Magnetic Sandbox
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span
              ref={fpsNodeRef}
              className="rounded-full border border-white/20 px-3 py-1 tabular-nums"
            >
              -- FPS
            </span>
            <span className="rounded-full border border-white/20 px-3 py-1 tabular-nums">
              uTime:{" "}
              <span ref={timeNodeRef} className="text-[#FF6A13]">
                0.00s
              </span>
            </span>
            <span
              className={`rounded-full border px-3 py-1 uppercase ${
                contextStatus === "lost"
                  ? "border-[#FF6A13] bg-[#FF6A13]/20 text-[#FF6A13]"
                  : contextStatus === "unavailable"
                    ? "border-red-400/50 text-red-300"
                    : "border-emerald-400/40 text-emerald-300"
              }`}
            >
              GL: {contextStatus}
              {contextEvents > 0 ? ` (${contextEvents})` : ""}
            </span>
          </div>
        </header>

        {/* Section 1: Interactive Hero Shader Canvas & Controls */}
        <section
          aria-label="Hero Shader Lab"
          className="space-y-4 rounded-2xl border border-[#14110F]/15 bg-white/80 p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl uppercase tracking-tight">
                1. Hero Shader Stage
              </h2>
              <p className="font-mono text-xs text-[#14110F]/65">
                mode: <strong>{mode}</strong> · quality:{" "}
                <strong>{quality}</strong> (scale {dprScale}×, maxDPR{" "}
                {HERO_SHADER_MAX_DPR})
                {reducedMotionActive ? " · prefers-reduced-motion: reduce" : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => setFreezeTimeOverride(!freezeTime)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-semibold uppercase transition-colors ${
                  freezeTime
                    ? "border-[#FF6A13] bg-[#FF6A13] text-[#14110F]"
                    : "border-[#14110F]/25 bg-[#FAF7F2] text-[#14110F] hover:border-[#14110F]"
                }`}
              >
                {freezeTime ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {freezeTime ? "uTime: Paused" : "uTime: Flowing"}
              </button>

              <button
                type="button"
                onClick={handleToggleContextLoss}
                disabled={contextStatus === "unavailable"}
                className="cursor-pointer rounded-full border border-[#14110F]/25 bg-[#14110F] px-3.5 py-1.5 font-semibold uppercase text-[#FAF7F2] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {contextStatus === "lost"
                  ? "Restore WebGL Context"
                  : "Trigger WebGL Context Loss"}
              </button>

              <button
                type="button"
                onClick={handleResetShader}
                aria-label="Reset shader uniforms"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#14110F]/20 px-3 py-1.5 uppercase text-[#14110F]/80 hover:border-[#14110F]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {/* Controls Grid */}
          <div className="grid gap-4 rounded-xl border border-[#14110F]/10 bg-[#FAF7F2] p-4 font-mono text-xs md:grid-cols-2 lg:grid-cols-4">
            {/* Progress Slider */}
            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="uppercase text-[#14110F]/70">uProgress</span>
                <span className="font-semibold tabular-nums">
                  {progress.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={progress}
                onChange={(e) => setProgress(parseFloat(e.target.value))}
                className="w-full accent-[#FF6A13]"
              />
              <div className="flex gap-1.5">
                {[0, 0.45, 0.85, 1].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setProgress(v)}
                    className="flex-1 cursor-pointer rounded border border-[#14110F]/15 bg-white px-1.5 py-0.5 text-[10px] hover:border-[#FF6A13]"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </label>

            {/* Velocity Slider */}
            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="uppercase text-[#14110F]/70">
                  uVelocity{" "}
                  {Math.abs(velocity) > 0.6 ? (
                    <span className="text-[#FF6A13]">(HALFTONE)</span>
                  ) : null}
                </span>
                <span className="font-semibold tabular-nums">
                  {velocity >= 0 ? "+" : ""}
                  {velocity.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.01}
                value={velocity}
                onChange={(e) => setVelocity(parseFloat(e.target.value))}
                className="w-full accent-[#FF6A13]"
              />
              <div className="flex gap-1.5">
                {[-0.85, 0, 0.65, 0.95].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVelocity(v)}
                    className="flex-1 cursor-pointer rounded border border-[#14110F]/15 bg-white px-1.5 py-0.5 text-[10px] hover:border-[#FF6A13]"
                  >
                    {v > 0 ? `+${v}` : v}
                  </button>
                ))}
              </div>
            </label>

            {/* Mode Toggle */}
            <div className="flex flex-col gap-2">
              <span className="uppercase text-[#14110F]/70">Shader Mode</span>
              <div className="grid grid-cols-2 gap-1.5">
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMode(opt.value)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-2 text-[11px] font-semibold uppercase transition-colors ${
                        active
                          ? "border-[#14110F] bg-[#14110F] text-[#FAF7F2]"
                          : "border-[#14110F]/20 bg-white text-[#14110F] hover:border-[#14110F]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[10px] text-[#14110F]/60">
                {mode === "portrait"
                  ? portraitLoaded
                    ? `Texture ready (${siteData.portrait.src})`
                    : `Loading ${siteData.portrait.src}…`
                  : "±6% luminance lock around --bg"}
              </span>
            </div>

            {/* Quality Toggle */}
            <div className="flex flex-col gap-2">
              <span className="uppercase text-[#14110F]/70">
                Quality Preset
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {QUALITY_OPTIONS.map((opt) => {
                  const active = quality === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setQuality(opt.value)}
                      className={`cursor-pointer rounded-lg border px-2 py-2 text-[11px] font-semibold uppercase transition-colors ${
                        active
                          ? "border-[#FF6A13] bg-[#FF6A13] text-[#14110F]"
                          : "border-[#14110F]/20 bg-white text-[#14110F] hover:border-[#14110F]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[10px] text-[#14110F]/60">
                Octaves: {quality === 2 ? "3" : quality === 1 ? "2" : "1"} ·
                Scale: {dprScale}×
              </span>
            </div>
          </div>

          {/* Live WebGL Stage Preview */}
          <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
            <div
              ref={stageRef}
              className="relative h-[420px] w-full overflow-hidden rounded-xl border border-[#14110F]/15 bg-[#FAF7F2]"
            >
              <canvas
                ref={canvasRef}
                data-hero-shader-canvas="lab"
                className="pointer-events-none absolute inset-0 h-full w-full"
              />

              {/* Sample hero headline layer to inspect >12:1 contrast & portrait depth */}
              {mode === "background" ? (
                <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FF6A13]">
                    CONTRAST CHECK · BACKGROUND SHADER
                  </span>
                  <p className="mt-2 font-display text-6xl uppercase leading-[0.9] tracking-tight text-[#14110F] sm:text-7xl">
                    {siteData.name}
                  </p>
                  <p className="mt-3 max-w-md font-sans text-sm text-[#14110F]/80">
                    {siteData.role} · {siteData.location}. Background shader
                    stays within ±6% of{" "}
                    <code className="font-mono">--bg</code> so ink text remains
                    crisp.
                  </p>
                </div>
              ) : (
                <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg bg-[#14110F]/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#FAF7F2]">
                  Portrait Shader · Wave + RGB Split + |v| &gt; 0.6 Halftone
                </div>
              )}

              {contextStatus === "lost" ? (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#14110F]/75 backdrop-blur-xs">
                  <div className="rounded-xl border border-[#FF6A13] bg-[#14110F] px-5 py-4 text-center font-mono text-xs text-[#FAF7F2]">
                    <p className="font-bold uppercase text-[#FF6A13]">
                      WebGL Context Lost
                    </p>
                    <p className="mt-1 text-white/75">
                      Click &ldquo;Restore WebGL Context&rdquo; to test program
                      &amp; texture recovery.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Palette & Portrait <img> Source Card */}
            <aside className="flex flex-col justify-between gap-4 rounded-xl border border-[#14110F]/10 bg-[#FAF7F2] p-4 font-mono text-xs">
              <div className="space-y-3">
                <p className="font-bold uppercase tracking-wider text-[#14110F]/70">
                  Runtime Palette
                </p>
                {(
                  [
                    ["--bg", palette?.bg ?? "#faf7f2"],
                    ["--ink", palette?.ink ?? "#14110f"],
                    ["--accent", palette?.accent ?? "#ff6a13"],
                  ] as const
                ).map(([token, hex]) => (
                  <div key={token} className="flex items-center justify-between">
                    <span className="text-[#14110F]/70">{token}</span>
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <span
                        className="inline-block h-3.5 w-3.5 rounded-full border border-[#14110F]/20"
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                      {hex}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#14110F]/10 pt-3">
                <p className="font-bold uppercase tracking-wider text-[#14110F]/70">
                  Portrait Source &lt;img&gt;
                </p>
                <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-[#14110F]/15 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={(node) => {
                      portraitImgRef.current = node;
                      if (node?.complete && node.naturalWidth > 0 && !portraitLoaded) {
                        requestAnimationFrame(() => {
                          setPortraitLoaded(true);
                          updatePortraitRect();
                        });
                      }
                    }}
                    src={siteData.portrait.src}
                    alt={siteData.portrait.alt}
                    onLoad={() => {
                      setPortraitLoaded(true);
                      updatePortraitRect();
                    }}
                    className="h-full w-auto object-contain"
                  />
                </div>
                <p className="text-[10px] text-[#14110F]/60">
                  {siteData.portrait.src} ·{" "}
                  {portraitLoaded ? "loaded" : "loading"}
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* Section 2: Magnetic Button Sandbox */}
        <section
          aria-label="Magnetic Button Sandbox"
          className="space-y-4 rounded-2xl border border-[#14110F]/15 bg-white/80 p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl uppercase tracking-tight">
                2. Magnetic Button Sandbox
              </h2>
              <p className="font-mono text-xs text-[#14110F]/65">
                Isolated <code>&lt;Magnetic&gt;</code> Resume pill · strength{" "}
                <strong>0.35</strong> · clamp <strong>±12px / ±8px</strong> ·
                inner <strong>0.5×</strong> · <code>overwrite: &quot;auto&quot;</code>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => setShowZoneOutline((v) => !v)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 uppercase ${
                  showZoneOutline
                    ? "border-[#FF6A13] bg-[#FF6A13]/15 text-[#14110F]"
                    : "border-[#14110F]/20 text-[#14110F]/70"
                }`}
              >
                Boundary Outline: {showZoneOutline ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={() => setMagneticDisabled((v) => !v)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 uppercase ${
                  magneticDisabled
                    ? "border-[#14110F] bg-[#14110F] text-[#FAF7F2]"
                    : "border-[#14110F]/20 text-[#14110F]/80"
                }`}
              >
                {magneticDisabled ? "Magnetic: Disabled" : "Magnetic: Enabled"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_340px]">
            {/* Isolated Hover Stage */}
            <div
              onPointerEnter={() => startMagneticProbe(500)}
              onPointerMove={() => startMagneticProbe(500)}
              onPointerLeave={() => startMagneticProbe(1200)}
              className="relative flex min-h-[220px] items-center justify-center rounded-xl border border-[#14110F]/15 bg-[#FAF7F2] p-8"
            >
              <span className="pointer-events-none absolute top-3 left-3 font-mono text-[10px] uppercase tracking-wider text-[#14110F]/55">
                Hover inside dashed 20px hit-zone padding
              </span>

              <div className="relative inline-flex items-center justify-center">
                {showZoneOutline ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#14110F]/35"
                  />
                ) : null}

                <Magnetic
                  disabled={magneticDisabled}
                  className={
                    showZoneOutline
                      ? "rounded-2xl border-2 border-dashed border-[#FF6A13]/75 bg-[#FF6A13]/5"
                      : undefined
                  }
                >
                  {({ buttonRef, innerRef }) => (
                    <a
                      ref={(node) => {
                        buttonRef(node);
                        magButtonElRef.current = node;
                      }}
                      href={siteData.resume.path}
                      onClick={(e) => e.preventDefault()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6A13] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#14110F] shadow-sm"
                    >
                      <span
                        ref={(node) => {
                          innerRef(node);
                          magInnerElRef.current = node;
                        }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span>Resume</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </span>
                    </a>
                  )}
                </Magnetic>
              </div>
            </div>

            {/* Live Magnetic Telemetry Readout */}
            <aside className="flex flex-col justify-between gap-3 rounded-xl border border-[#14110F]/10 bg-[#FAF7F2] p-4 font-mono text-xs">
              <div className="space-y-2.5">
                <p className="font-bold uppercase tracking-wider text-[#14110F]/70">
                  Live Transform Readout
                </p>

                <div className="rounded-lg border border-[#14110F]/10 bg-white p-3">
                  <p className="text-[10px] uppercase text-[#14110F]/55">
                    Button Pill (1.0× target)
                  </p>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-sm font-semibold tabular-nums">
                    <div>
                      x:{" "}
                      <span ref={magBtnXRef} className="text-[#FF6A13]">
                        0.00px
                      </span>
                    </div>
                    <div>
                      y:{" "}
                      <span ref={magBtnYRef} className="text-[#FF6A13]">
                        0.00px
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#14110F]/10 bg-white p-3">
                  <p className="text-[10px] uppercase text-[#14110F]/55">
                    Inner Label + Icon (0.5× parallax)
                  </p>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-sm font-semibold tabular-nums">
                    <div>
                      x:{" "}
                      <span ref={magInnerXRef} className="text-[#14110F]">
                        0.00px
                      </span>
                    </div>
                    <div>
                      y:{" "}
                      <span ref={magInnerYRef} className="text-[#14110F]">
                        0.00px
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <dl className="space-y-1 border-t border-[#14110F]/10 pt-3 text-[11px]">
                <div className="flex justify-between">
                  <dt className="text-[#14110F]/65">Media Query Active</dt>
                  <dd className="font-semibold">
                    {magneticEligible ? "true (fine + hover)" : "false"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#14110F]/65">Tween Overwrite</dt>
                  <dd className="font-semibold">&quot;auto&quot;</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#14110F]/65">Reset Ease</dt>
                  <dd className="font-semibold">elastic.out(1, 0.35)</dd>
                </div>
              </dl>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
