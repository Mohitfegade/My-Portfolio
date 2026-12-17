"use client";

import { useEffect, useRef, useState } from "react";
import BookLighting from "@/components/book/BookLighting";
import PaperPage from "@/components/book/PaperPage";
import TurningLeaf, { type TurningLeafHandle } from "@/components/book/TurningLeaf";
import { TURN, easeTurnProgress, type Dir } from "@/lib/book/turnMath";

export default function FlipLabClient() {
  const [p, setP] = useState<number>(0.25);
  const [dir, setDir] = useState<Dir>(1);
  const [density, setDensity] = useState<"soft" | "hard">("soft");
  const [showOutlines, setShowOutlines] = useState<boolean>(false);
  const [slowMo, setSlowMo] = useState<boolean>(false);
  const [playing, setPlaying] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(60);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const frontSourceRef = useRef<HTMLDivElement | null>(null);
  const backSourceRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<TurningLeafHandle | null>(null);

  const pageW = 443;
  const pageH = 620;
  const mountedRef = useRef<boolean>(false);

  // Mount TurningLeaf clones ONLY when structural options change (not every p frame)
  useEffect(() => {
    const leaf = leafRef.current;
    const frontEl = frontSourceRef.current;
    const backEl = backSourceRef.current;
    if (!leaf || !frontEl || !backEl) return;

    let cancelled = false;
    (async () => {
      await leaf.mountClones(frontEl, backEl, pageW, pageH, density, {
        showOutlines,
      });
      if (cancelled) return;
      mountedRef.current = true;
      const metrics = leaf.applyFrame(p, dir, pageW, pageH, density);
      const st = stageRef.current;
      if (st) {
        st.style.setProperty("--edge-x", `${metrics.edgeX.toFixed(1)}px`);
        st.style.setProperty("--shadow-w", `${metrics.shadowW.toFixed(1)}px`);
        st.style.setProperty("--shadow-o", `${metrics.shadowO.toFixed(3)}`);
        st.style.setProperty("--crease-o", `${metrics.creaseO.toFixed(3)}`);
      }
    })();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [density, showOutlines]);

  // Apply p/dir changes directly via ref without destroying/re-cloning DOM nodes
  useEffect(() => {
    if (!mountedRef.current) return;
    const leaf = leafRef.current;
    if (!leaf) return;
    const metrics = leaf.applyFrame(p, dir, pageW, pageH, density);
    const st = stageRef.current;
    if (st) {
      st.style.setProperty("--edge-x", `${metrics.edgeX.toFixed(1)}px`);
      st.style.setProperty("--shadow-w", `${metrics.shadowW.toFixed(1)}px`);
      st.style.setProperty("--shadow-o", `${metrics.shadowO.toFixed(3)}`);
      st.style.setProperty("--crease-o", `${metrics.creaseO.toFixed(3)}`);
    }
  }, [p, dir, density]);

  // Continuous play animation when Play button is active
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const duration = slowMo ? TURN.DURATION_MS * 4 : TURN.DURATION_MS;
    const start = performance.now();

    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / duration);
      const eased = easeTurnProgress(raw);
      setP(eased);
      if (raw < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, slowMo]);

  // Live FPS meter
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frames += 1;
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main className="min-h-screen bg-[#4E9262] px-6 py-8 text-[#FFFDF8]">
      <div className="mx-auto max-w-[1280px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/20 bg-[#14110F]/80 px-5 py-3 backdrop-blur-sm">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF6A13]">
              DEV TUNING LAB · TURN MATH
            </p>
            <h1 className="font-display text-2xl uppercase tracking-tight">
              3D Page-Bend &amp; Lighting Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-full border border-white/20 px-3 py-1 tabular-nums">
              {fps} FPS
            </span>
            <span className="rounded-full border border-white/20 px-3 py-1 tabular-nums">
              p = {p.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() => {
                setP(0);
                setPlaying(true);
              }}
              className="cursor-pointer rounded-full bg-[#FF6A13] px-3.5 py-1.5 font-bold uppercase text-[#14110F]"
            >
              {playing ? "Turning…" : "Play Turn"}
            </button>
          </div>
        </header>

        {/* Controls Strip */}
        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/20 bg-[#14110F]/75 p-4 font-mono text-xs">
          <label className="flex min-w-[240px] flex-1 items-center gap-3">
            <span>Scrub p</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={p}
              onChange={(e) => {
                setPlaying(false);
                setP(parseFloat(e.target.value));
              }}
              className="w-full accent-[#FF6A13]"
            />
          </label>

          {[0.25, 0.5, 0.8].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setPlaying(false);
                setP(preset);
              }}
              className={`cursor-pointer rounded-full border px-3 py-1 ${
                Math.abs(p - preset) < 0.01
                  ? "border-[#FF6A13] bg-[#FF6A13] text-[#14110F]"
                  : "border-white/25 hover:border-white"
              }`}
            >
              Freeze p={preset.toFixed(2)}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setDir((d) => (d === 1 ? -1 : 1))}
            className="cursor-pointer rounded-full border border-white/25 px-3 py-1"
          >
            Dir: {dir === 1 ? "Forward (+1)" : "Backward (-1)"}
          </button>

          <button
            type="button"
            onClick={() => setDensity((d) => (d === "soft" ? "hard" : "soft"))}
            className="cursor-pointer rounded-full border border-white/25 px-3 py-1"
          >
            Density: {density.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={() => setShowOutlines((v) => !v)}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              showOutlines ? "border-[#FF6A13] text-[#FF6A13]" : "border-white/25"
            }`}
          >
            Slices: {showOutlines ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={() => setSlowMo((v) => !v)}
            className={`cursor-pointer rounded-full border px-3 py-1 ${
              slowMo ? "border-[#FF6A13] text-[#FF6A13]" : "border-white/25"
            }`}
          >
            Slow-Mo x4: {slowMo ? "ON" : "OFF"}
          </button>
        </section>

        {/* Live Book Turning Stage matching 1:1 spread geometry */}
        <section className="flex min-h-[700px] items-center justify-center overflow-visible py-10">
          <div
            ref={stageRef}
            className="relative overflow-visible"
            style={
              {
                width: `${pageW * 2}px`,
                height: `${pageH}px`,
                "--c": `${pageH / 10}px`,
              } as React.CSSProperties
            }
          >
            <BookLighting
              isSingleCover={false}
              leftStackRatio={0.35}
              rightStackRatio={0.65}
              isTurnActive
            />

            {/* Static Left Base (Cream ID Fixture) */}
            <div
              className="absolute inset-y-0 left-0 z-[10]"
              style={{ width: `${pageW}px` }}
            >
              <PaperPage side="left" theme="paper" coverBoardRim pageNumber={1} totalPages={6}>
                <div className="flex h-full flex-col justify-between p-6 text-[#14110F]">
                  <span className="font-mono text-xs uppercase tracking-widest opacity-65">
                    STATIC LEFT · FIXTURE
                  </span>
                  <h2 className="font-display text-6xl uppercase text-[#275CB5]">
                    BASE LEFT
                  </h2>
                  <p className="font-serif text-lg italic opacity-75">
                    Remains steady as the turning leaf sweeps leftward.
                  </p>
                </div>
              </PaperPage>
            </div>

            {/* Static Right Under-Page (Blue Fixture) */}
            <div
              className="absolute inset-y-0 right-0 z-[10]"
              style={{ width: `${pageW}px` }}
            >
              <PaperPage side="right" theme="blue" pageNumber={4} totalPages={6}>
                <div className="flex h-full flex-col justify-between p-6 text-[#FFFDF8]">
                  <span className="font-mono text-xs uppercase tracking-widest opacity-75">
                    STATIC RIGHT · REVEALED
                  </span>
                  <h2 className="font-display text-7xl uppercase text-[#F4CA3A]">
                    NEXT.
                  </h2>
                  <p className="font-serif text-lg italic opacity-85">
                    Cast shadow tracks the projected free edge smoothly.
                  </p>
                </div>
              </PaperPage>
            </div>

            {/* Active 28-slice TurningLeaf */}
            <TurningLeaf ref={leafRef} />

            {/* Off-stage clean source nodes cloned into TurningLeaf slices */}
            <div className="pointer-events-none invisible fixed -top-[9999px] left-0" aria-hidden="true">
              <div ref={frontSourceRef} style={{ width: `${pageW}px`, height: `${pageH}px` }}>
                <PaperPage side="right" theme="paper" pageNumber={2} totalPages={6}>
                  <div className="flex h-full flex-col justify-between p-6 text-[#14110F]">
                    <span className="font-mono text-xs uppercase tracking-widest opacity-70">
                      FRONT FACE · RIGHT PAGE
                    </span>
                    <div>
                      <h2 className="font-display text-5xl uppercase leading-[0.9]">
                        FRONT FACE, STAMPED.
                      </h2>
                      <p className="mt-2 font-serif text-base italic opacity-75">
                        Rounded outer 30px corners + light normal shading.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div
                          key={n}
                          className="flex aspect-square items-center justify-center rounded-full border-2 border-[#275CB5] font-mono text-xs font-bold text-[#275CB5]"
                        >
                          S-0{n}
                        </div>
                      ))}
                    </div>
                  </div>
                </PaperPage>
              </div>

              <div ref={backSourceRef} style={{ width: `${pageW}px`, height: `${pageH}px` }}>
                <PaperPage side="left" theme="coral" pageNumber={3} totalPages={6}>
                  <div className="flex h-full flex-col justify-between p-6 text-[#14110F]">
                    <span className="font-mono text-xs uppercase tracking-widest opacity-80">
                      BACK FACE · CORAL FIXTURE
                    </span>
                    <div>
                      <p className="font-display text-[130px] leading-[0.82]">09</p>
                      <p className="mt-2 font-serif text-2xl italic">
                        not mirrored, properly oriented.
                      </p>
                    </div>
                    <span className="inline-block w-fit rounded-full bg-[#14110F] px-4 py-1.5 font-mono text-xs uppercase text-[#FFFDF8]">
                      Coral Back Face
                    </span>
                  </div>
                </PaperPage>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
