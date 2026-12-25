"use client";

import { useRef, useState } from "react";
import HeroTags from "@/components/hero/HeroTags";
import {
  GRAVITY,
  LIFE_MS,
  MASK_MARGIN_PX,
  MAX_TAGS_ALIVE,
  PHASES,
  SPAWN_DIST,
} from "@/lib/hero-tags/config";

const VIEW_PRESETS = [
  { label: "1920×1080", w: 1920, h: 1080 },
  { label: "1440×900", w: 1440, h: 900 },
  { label: "1366×768", w: 1366, h: 768 },
  { label: "1024×768", w: 1024, h: 768 },
  { label: "390×844", w: 390, h: 844 },
] as const;

export default function HeroTagsLabClient() {
  const heroRef = useRef<HTMLElement | null>(null);

  const [showMask, setShowMask] = useState(true);
  const [layer, setLayer] = useState<"behind" | "front">("behind");
  const [sizeScale, setSizeScale] = useState(1);
  const [readHoldMs, setReadHoldMs] = useState<number>(PHASES.READ_HOLD_MS);
  const [gravity, setGravity] = useState(GRAVITY);
  const [lifeMaxMs, setLifeMaxMs] = useState(LIFE_MS[1]);
  const [spawnDist, setSpawnDist] = useState(SPAWN_DIST);
  const [maxTags, setMaxTags] = useState(MAX_TAGS_ALIVE);
  const [marginPx, setMarginPx] = useState(MASK_MARGIN_PX);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [presetIdx, setPresetIdx] = useState(1);
  const [stats, setStats] = useState({ fps: 0, alive: 0 });
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  const preset = VIEW_PRESETS[presetIdx];
  const totalMs = Math.max(2000, lifeMaxMs);
  const popPct = (PHASES.POP_MS / totalMs) * 100;
  const holdPct = (readHoldMs / totalMs) * 100;
  const relPct = (PHASES.RELEASE_MS / totalMs) * 100;
  const fadePct = Math.max(0, ((totalMs - PHASES.FADE_START_MS) / totalMs) * 100);

  return (
    <div className="min-h-screen bg-[#14110F] p-6 text-[#FAF7F2]">
      <div className="mx-auto max-w-[1440px] space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#FF6A13]">
              DEV LAB
            </p>
            <h1 className="font-display text-3xl tracking-tight">
              Hero Free-Space Tags Lab
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded bg-white/10 px-3 py-1.5">
              FPS: {stats.fps} · Alive: {stats.alive}
            </span>
            <span className="rounded bg-white/10 px-3 py-1.5">
              Ptr: {pointer.x}, {pointer.y}
            </span>
            <button
              type="button"
              onClick={() => setShowMask((v) => !v)}
              className={`rounded px-3 py-1.5 ${
                showMask ? "bg-[#3DDC84] text-[#14110F]" : "bg-white/10"
              }`}
            >
              {showMask ? "Mask: ON" : "Mask: OFF"}
            </button>
            <button
              type="button"
              onClick={() => setLayer((l) => (l === "behind" ? "front" : "behind"))}
              className="rounded bg-white/10 px-3 py-1.5 uppercase"
            >
              Layer: {layer}
            </button>
            <button
              type="button"
              onClick={() => setBurstTrigger((n) => n + 1)}
              className="rounded bg-[#FF6A13] px-3 py-1.5 text-[#14110F]"
            >
              Burst Now
            </button>
          </div>
        </header>

        {/* Phase timeline visualizer */}
        <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/5 p-3 font-mono text-[11px]">
          <div className="flex justify-between text-white/70">
            <span>Phase Timeline (0 → {totalMs} ms)</span>
            <span>
              POP {PHASES.POP_MS}ms · HOLD {readHoldMs}ms · RELEASE {PHASES.RELEASE_MS}ms · FADE from {PHASES.FADE_START_MS}ms
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/10">
            <div style={{ width: `${popPct}%` }} className="bg-[#3DDC84]" title="POP" />
            <div style={{ width: `${holdPct}%` }} className="bg-[#FAF7F2]" title="READ_HOLD" />
            <div style={{ width: `${relPct}%` }} className="bg-[#FF6A13]" title="RELEASE" />
            <div style={{ width: `${Math.max(0, 100 - popPct - holdPct - relPct - fadePct)}%` }} className="bg-amber-500/60" title="FALL" />
            <div style={{ width: `${fadePct}%` }} className="bg-rose-500/60" title="FADE" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs">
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="overflow-auto rounded-xl border border-white/15 bg-black/30 p-3 lg:col-span-9">
            <section
              ref={heroRef}
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setPointer({
                  x: Math.round(e.clientX - r.left),
                  y: Math.round(e.clientY - r.top),
                });
              }}
              className="relative mx-auto overflow-hidden bg-[var(--bg)] text-[var(--ink)]"
              style={{
                width: "100%",
                maxWidth: `${preset.w}px`,
                aspectRatio: `${preset.w} / ${preset.h}`,
              }}
            >
              <HeroTags
                key={`${sizeScale}-${maxTags}-${marginPx}`}
                heroRef={heroRef}
                layer={layer}
                debugMask={showMask}
                skipIntro
                burstTrigger={burstTrigger}
                onStats={setStats}
                overrides={{
                  sizeScale,
                  readHoldMs,
                  gravity,
                  lifeMinMs: Math.min(LIFE_MS[0], lifeMaxMs),
                  lifeMaxMs,
                  spawnDist,
                  maxTags,
                  marginPx,
                }}
              />

              <div className="pointer-events-none relative z-[10] flex h-full w-full flex-col items-center justify-center">
                <span className="font-display text-[11vw] uppercase leading-[0.88] text-[var(--ink)] lg:text-[130px]">
                  BUILD YOUR
                </span>
                <span className="font-display text-[11vw] uppercase leading-[0.88] text-[var(--accent)] lg:text-[130px]">
                  LEGACY
                </span>
              </div>
            </section>
          </div>

          <aside className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-5 font-mono text-xs lg:col-span-3">
            <label className="block space-y-1">
              <span>Size Scale: {sizeScale.toFixed(2)}</span>
              <input
                type="range"
                min={0.85}
                max={1.1}
                step={0.01}
                value={sizeScale}
                onChange={(e) => setSizeScale(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Read Hold: {readHoldMs} ms</span>
              <input
                type="range"
                min={300}
                max={2000}
                step={50}
                value={readHoldMs}
                onChange={(e) => setReadHoldMs(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Gravity: {gravity} px/s²</span>
              <input
                type="range"
                min={200}
                max={1200}
                step={20}
                value={gravity}
                onChange={(e) => setGravity(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Max Life: {lifeMaxMs} ms</span>
              <input
                type="range"
                min={1800}
                max={4000}
                step={100}
                value={lifeMaxMs}
                onChange={(e) => setLifeMaxMs(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Spawn Distance: {spawnDist} px</span>
              <input
                type="range"
                min={80}
                max={300}
                step={10}
                value={spawnDist}
                onChange={(e) => setSpawnDist(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Max Tags: {maxTags}</span>
              <input
                type="range"
                min={4}
                max={24}
                step={1}
                value={maxTags}
                onChange={(e) => setMaxTags(Number(e.target.value))}
                className="w-full"
              />
            </label>

            <label className="block space-y-1">
              <span>Mask Margin: {marginPx} px</span>
              <input
                type="range"
                min={0}
                max={60}
                step={2}
                value={marginPx}
                onChange={(e) => setMarginPx(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </aside>
        </div>
      </div>
    </div>
  );
}
