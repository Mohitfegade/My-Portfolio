"use client";

import { useEffect, useRef, useState } from "react";
import {
  PRELOADER_ASSETS,
  RIPPLE_AMPLITUDE,
  RIPPLE_CENTER,
  RIPPLE_DECAY,
  RIPPLE_EDGE_WOBBLE,
  RIPPLE_FREQ,
  RIPPLE_GLOW,
  RIPPLE_MS,
  RIPPLE_WIDTH,
} from "@/lib/preloader/config";
import {
  createWaterScrubController,
  type WaterScrubController,
} from "@/lib/preloader/water/WaterTransition";

const VIEW_PRESETS = [
  { label: "1920×1080", w: 1920, h: 1080 },
  { label: "1440×900", w: 1440, h: 900 },
  { label: "1366×768", w: 1366, h: 768 },
  { label: "1024×768", w: 1024, h: 768 },
  { label: "390×844", w: 390, h: 844 },
] as const;

export default function PreloaderLabClient() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const ctrlRef = useRef<WaterScrubController | null>(null);

  const [uT, setUT] = useState(0.32);
  const [center, setCenter] = useState<[number, number]>([
    RIPPLE_CENTER[0],
    RIPPLE_CENTER[1],
  ]);
  const [amplitude, setAmplitude] = useState(RIPPLE_AMPLITUDE);
  const [freq, setFreq] = useState(RIPPLE_FREQ);
  const [width, setWidth] = useState(RIPPLE_WIDTH);
  const [decay, setDecay] = useState(RIPPLE_DECAY);
  const [glow, setGlow] = useState(RIPPLE_GLOW);
  const [wobble, setWobble] = useState(RIPPLE_EDGE_WOBBLE);
  const [alignMode, setAlignMode] = useState(false);
  const [presetIdx, setPresetIdx] = useState(1);
  const [fps, setFps] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fallbackMode, setFallbackMode] = useState<"water" | "css" | "fade">("water");

  useEffect(() => {
    const img = new Image();
    img.src = PRELOADER_ASSETS.lastStill;
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;
      ctrlRef.current?.dispose();
      const ctrl = createWaterScrubController(canvas, img, {
        center,
        amplitude,
        freq,
        width,
        decay,
        glow,
        wobble,
        durationMs: RIPPLE_MS,
        quality: 2,
      });
      ctrlRef.current = ctrl;
      ctrl?.render(uT);
    };
    return () => {
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    ctrlRef.current?.render(uT, {
      center,
      amplitude,
      freq,
      width,
      decay,
      glow,
      wobble,
    });
  }, [uT, center, amplitude, freq, width, decay, glow, wobble, presetIdx]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let frames = 0;
    let lastFpsAt = performance.now();
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / RIPPLE_MS);
      setUT(t);
      frames += 1;
      if (now - lastFpsAt >= 300) {
        setFps(Math.round((frames * 1000) / (now - lastFpsAt)));
        frames = 0;
        lastFpsAt = now;
      }
      if (t >= 1) {
        setPlaying(false);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [playing]);

  const preset = VIEW_PRESETS[presetIdx];

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setCenter([Number(x.toFixed(3)), Number(y.toFixed(3))]);
  };

  const resetSessionFlag = () => {
    try {
      window.sessionStorage.removeItem("msf_preloader_seen_v1");
    } catch {
      // Ignore storage errors
    }
    window.location.href = "/";
  };

  const cssMask =
    fallbackMode === "css"
      ? `radial-gradient(circle at ${(center[0] * 100).toFixed(1)}% ${(center[1] * 100).toFixed(1)}%, transparent ${Math.max(0, uT * 155 - 18).toFixed(1)}%, #000 ${(uT * 155).toFixed(1)}%)`
      : undefined;

  return (
    <div className="min-h-screen bg-[#14110F] p-6 text-[#FAF7F2]">
      <div className="mx-auto max-w-[1400px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#FF6A13]">
              DEV LAB
            </p>
            <h1 className="font-display text-3xl tracking-tight">
              Preloader Water-Ripple Lab
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded bg-white/10 px-3 py-1.5">FPS: {fps}</span>
            <button
              type="button"
              onClick={() => {
                setUT(0);
                setPlaying(true);
              }}
              className="rounded bg-[#FF6A13] px-3 py-1.5 text-[#14110F]"
            >
              Play Ripple
            </button>
            <button
              type="button"
              onClick={() => setAlignMode((v) => !v)}
              className={`rounded px-3 py-1.5 ${
                alignMode ? "bg-[#3DDC84] text-[#14110F]" : "bg-white/10"
              }`}
            >
              Alignment 50% Blend
            </button>
            <button
              type="button"
              onClick={resetSessionFlag}
              className="rounded border border-white/20 px-3 py-1.5 hover:bg-white/10"
            >
              Replay Live Preloader on /
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-3 flex flex-wrap gap-2 font-mono text-xs">
              {VIEW_PRESETS.map((p, i) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setPresetIdx(i)}
                  className={`rounded px-2.5 py-1 ${
                    presetIdx === i
                      ? "bg-[#FAF7F2] text-[#14110F]"
                      : "bg-white/10 text-white/80"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div
              onClick={handleStageClick}
              title="Click to move ripple center"
              className="relative mx-auto cursor-crosshair overflow-hidden rounded-xl border border-white/15 bg-[#FAF7F2]"
              style={{
                aspectRatio: `${preset.w} / ${preset.h}`,
                maxHeight: "68vh",
                width: "100%",
              }}
            >
              {/* Simulated live hero underneath */}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF7F2] text-[#14110F]">
                <p className="font-mono text-xs uppercase tracking-widest text-[#FF6A13]">
                  Live Hero Underneath
                </p>
                <p className="font-display text-6xl leading-none">
                  BUILD YOUR
                </p>
                <p className="font-display text-6xl leading-none text-[#FF6A13]">
                  LEGACY
                </p>
              </div>

              {/* Alignment overlay */}
              {alignMode ? (
                <img
                  src={PRELOADER_ASSETS.lastStill}
                  alt="Last frame alignment overlay"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
                />
              ) : null}

              {/* WebGL water canvas */}
              <canvas
                ref={canvasRef}
                className={`pointer-events-none absolute inset-0 h-full w-full ${
                  fallbackMode === "water" ? "block" : "hidden"
                }`}
              />

              {/* Fallback previews */}
              {fallbackMode === "css" ? (
                <img
                  src={PRELOADER_ASSETS.lastStill}
                  alt="CSS radial reveal preview"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                  style={{
                    WebkitMaskImage: cssMask,
                    maskImage: cssMask,
                  }}
                />
              ) : null}

              {fallbackMode === "fade" ? (
                <img
                  src={PRELOADER_ASSETS.lastStill}
                  alt="Reduced motion fade preview"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                  style={{ opacity: Math.max(0, 1 - uT) }}
                />
              ) : null}

              {/* Center dot indicator */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#FF6A13] shadow"
                style={{
                  left: `${center[0] * 100}%`,
                  top: `${center[1] * 100}%`,
                }}
              />
            </div>
          </div>

          <aside className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-5 font-mono text-xs lg:col-span-4">
            <div className="flex gap-2">
              {(["water", "css", "fade"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFallbackMode(m)}
                  className={`flex-1 rounded py-1.5 uppercase ${
                    fallbackMode === m
                      ? "bg-[#FF6A13] text-[#14110F]"
                      : "bg-white/10"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <span>uT: {uT.toFixed(3)}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.005}
                value={uT}
                onChange={(e) => {
                  setPlaying(false);
                  setUT(Number(e.target.value));
                }}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Amplitude: {amplitude.toFixed(4)}</span>
              <input
                type="range"
                min={0}
                max={0.05}
                step={0.001}
                value={amplitude}
                onChange={(e) => setAmplitude(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Frequency: {freq}</span>
              <input
                type="range"
                min={10}
                max={120}
                step={1}
                value={freq}
                onChange={(e) => setFreq(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Width: {width.toFixed(3)}</span>
              <input
                type="range"
                min={0.04}
                max={0.35}
                step={0.01}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Decay: {decay.toFixed(1)}</span>
              <input
                type="range"
                min={2}
                max={16}
                step={0.5}
                value={decay}
                onChange={(e) => setDecay(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Glow: {glow.toFixed(2)}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={glow}
                onChange={(e) => setGlow(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Wobble: {wobble.toFixed(3)}</span>
              <input
                type="range"
                min={0}
                max={0.04}
                step={0.001}
                value={wobble}
                onChange={(e) => setWobble(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <p className="pt-2 text-white/60">
              Center UV: [{center[0]}, {center[1]}] (click stage to reposition)
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
