"use client";

import { memo, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import BookLighting from "@/components/book/BookLighting";
import PaperPage from "@/components/book/PaperPage";
import TurningLeaf, { type TurningLeafHandle } from "@/components/book/TurningLeaf";
import {
  beginTurnProbe,
  endTurnProbe,
  getLastTurnPerf,
  recordFrameSample,
  type TurnPerfSummary,
} from "@/lib/book/perfProbe";
import {
  getQualityConfig,
  getQualityLevel,
  onTurnPerfSample,
  setManualQualityLevel,
  type QualityLevel,
} from "@/lib/book/quality";
import { TURN, easeTurnProgress, type Dir } from "@/lib/book/turnMath";

interface FlipLabStageProps {
  pageW: number;
  pageH: number;
  stageRef: RefObject<HTMLDivElement | null>;
  lightingRef: RefObject<HTMLDivElement | null>;
  quality: QualityLevel;
  frontSourceRef: RefObject<HTMLDivElement | null>;
  backSourceRef: RefObject<HTMLDivElement | null>;
  leafRef: RefObject<TurningLeafHandle | null>;
}

const FlipLabStage = memo(function FlipLabStage({
  pageW,
  pageH,
  stageRef,
  lightingRef,
  quality,
  frontSourceRef,
  backSourceRef,
  leafRef,
}: FlipLabStageProps) {
  return (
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
          lightingRef={lightingRef}
          quality={quality}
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

        {/* Active Quality-Governed TurningLeaf */}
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
  );
});

export default function FlipLabClient() {
  const [p, setP] = useState<number>(0.25);
  const [dir, setDir] = useState<Dir>(1);
  const [density, setDensity] = useState<"soft" | "hard">("soft");
  const [showOutlines, setShowOutlines] = useState<boolean>(false);
  const [slowMo, setSlowMo] = useState<boolean>(false);
  const [playing, setPlaying] = useState<boolean>(false);
  const [qualityLevel, setQualityLevel] = useState<QualityLevel>("HIGH");
  const [manualOverride, setManualOverride] = useState<QualityLevel | null>(null);
  const [lastPerf, setLastPerf] = useState<TurnPerfSummary | null>(() => getLastTurnPerf());
  const [domNodes, setDomNodes] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const lightingRef = useRef<HTMLDivElement | null>(null);
  const playBtnRef = useRef<HTMLButtonElement | null>(null);
  const frontSourceRef = useRef<HTMLDivElement | null>(null);
  const backSourceRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<TurningLeafHandle | null>(null);
  const fpsTextRef = useRef<HTMLSpanElement | null>(null);
  const hudFpsRef = useRef<HTMLSpanElement | null>(null);
  const pTextRef = useRef<HTMLSpanElement | null>(null);

  const pageW = 443;
  const pageH = 620;
  const mountedRef = useRef<boolean>(false);
  const playingRef = useRef<boolean>(false);
  const rafIdRef = useRef<number>(0);
  const probeActiveRef = useRef<boolean>(false);
  const dirRef = useRef<Dir>(dir);
  const densityRef = useRef<"soft" | "hard">(density);
  const slowMoRef = useRef<boolean>(slowMo);
  const qualityConfigRef = useRef(getQualityConfig(qualityLevel));

  const qualityConfig = getQualityConfig(qualityLevel);

  useEffect(() => {
    dirRef.current = dir;
    densityRef.current = density;
    slowMoRef.current = slowMo;
    qualityConfigRef.current = qualityConfig;
  }, [dir, density, slowMo, qualityConfig]);

  const applyLeafFrameDirect = useCallback(
    (progress: number, turnDir: Dir, turnDensity: "soft" | "hard") => {
      const leaf = leafRef.current;
      if (!leaf) return;
      const cfg = qualityConfigRef.current;
      const metrics = leaf.applyFrame(
        progress,
        turnDir,
        pageW,
        pageH,
        turnDensity,
        undefined,
        {
          perSliceShade: cfg.perSliceShade,
          specularEnabled: cfg.specularEnabled,
          rigidLeaf: cfg.rigidLeaf,
        },
      );
      const lighting = lightingRef.current;
      if (lighting) {
        const totalShadowW = metrics.shadowW + (cfg.softCastShadow ? 48 : 0);
        lighting.style.setProperty("--edge-x", `${metrics.edgeX.toFixed(1)}px`);
        lighting.style.setProperty("--shadow-sx", `${(totalShadowW / 240).toFixed(4)}`);
        lighting.style.setProperty("--shadow-o", `${metrics.shadowO.toFixed(3)}`);
        lighting.style.setProperty("--crease-o", `${metrics.creaseO.toFixed(3)}`);
      }
      if (!playingRef.current && pTextRef.current) {
        pTextRef.current.textContent = `p = ${progress.toFixed(2)}`;
      }
    },
    [pageH, pageW],
  );

  const stopPlayTurn = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    playingRef.current = false;
    if (probeActiveRef.current) {
      probeActiveRef.current = false;
      const summary = endTurnProbe();
      setLastPerf(summary);
      setDomNodes(summary.domNodesAfter);
    }
    if (playBtnRef.current) playBtnRef.current.textContent = "Play Turn";
    setPlaying(false);
  }, []);

  const startPlayTurn = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    if (probeActiveRef.current) {
      probeActiveRef.current = false;
      endTurnProbe();
    }

    const triggerTs = performance.now();
    const duration = slowMoRef.current ? TURN.DURATION_MS * 4 : TURN.DURATION_MS;
    let startTs = 0;
    let prevTs = 0;

    playingRef.current = true;
    if (playBtnRef.current) playBtnRef.current.textContent = "Turning…";
    beginTurnProbe(triggerTs);
    probeActiveRef.current = true;
    applyLeafFrameDirect(0, dirRef.current, densityRef.current);

    const tick = (now: number) => {
      if (!playingRef.current) return;
      if (startTs === 0) {
        startTs = now;
      }
      const frameDelta = prevTs > 0 ? now - prevTs : Math.max(0.01, now - triggerTs);
      prevTs = now;

      const jsStart = performance.now();
      const raw = Math.min(1, (now - startTs) / duration);
      const eased = easeTurnProgress(raw);
      applyLeafFrameDirect(eased, dirRef.current, densityRef.current);
      const jsMs = performance.now() - jsStart;

      recordFrameSample(frameDelta, jsMs);

      if (raw < 1) {
        rafIdRef.current = requestAnimationFrame(tick);
      } else {
        rafIdRef.current = 0;
        playingRef.current = false;
        probeActiveRef.current = false;
        const summary = endTurnProbe();
        const nextLevel = onTurnPerfSample(summary);
        if (playBtnRef.current) playBtnRef.current.textContent = "Play Turn";
        if (pTextRef.current) pTextRef.current.textContent = "p = 1.00";
        setLastPerf(summary);
        setDomNodes(summary.domNodesAfter);
        setQualityLevel(nextLevel);
        setP(1);
        setPlaying(false);
      }
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [applyLeafFrameDirect]);

  // Cleanup any in-flight rAF turn on unmount
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setQualityLevel(getQualityLevel());
      setDomNodes(document.getElementsByTagName("*").length);
    });
    return () => {
      cancelAnimationFrame(raf);
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (probeActiveRef.current) {
        probeActiveRef.current = false;
        endTurnProbe();
      }
    };
  }, []);

  // Mount TurningLeaf clones ONLY when structural options or quality config change
  useEffect(() => {
    const leaf = leafRef.current;
    const frontEl = frontSourceRef.current;
    const backEl = backSourceRef.current;
    if (!leaf || !frontEl || !backEl) return;

    const cfg = getQualityConfig(qualityLevel);
    qualityConfigRef.current = cfg;

    let cancelled = false;
    (async () => {
      await leaf.mountClones(frontEl, backEl, pageW, pageH, density, {
        sliceCount: cfg.sliceCount,
        perSliceShade: cfg.perSliceShade,
        specularEnabled: cfg.specularEnabled,
        rigidLeaf: cfg.rigidLeaf,
        showOutlines,
      });
      if (cancelled) return;
      mountedRef.current = true;
      applyLeafFrameDirect(p, dirRef.current, density);
      setDomNodes(document.getElementsByTagName("*").length);
    })();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [density, showOutlines, qualityLevel]);

  // Apply p/dir changes directly via ref without destroying/re-cloning DOM nodes
  useEffect(() => {
    if (!mountedRef.current || playingRef.current) return;
    applyLeafFrameDirect(p, dir, density);
  }, [p, dir, density, applyLeafFrameDirect]);

  // Live FPS meter updated directly via DOM refs so it never forces React re-renders mid-turn
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frames += 1;
      if (now - last >= 500) {
        const value = Math.round((frames * 1000) / (now - last));
        const label = `${value} FPS`;
        if (fpsTextRef.current) fpsTextRef.current.textContent = label;
        if (hudFpsRef.current) hudFpsRef.current.textContent = String(value);
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleSelectQuality = (level: QualityLevel | null) => {
    setManualQualityLevel(level);
    setManualOverride(level);
    setQualityLevel(getQualityLevel());
  };

  return (
    <main className="min-h-screen bg-[#4E9262] px-6 py-8 text-[#FFFDF8]">
      <div className="mx-auto max-w-[1280px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/20 bg-[#14110F]/95 px-5 py-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF6A13]">
              DEV TUNING LAB · TURN MATH
            </p>
            <h1 className="font-display text-2xl uppercase tracking-tight">
              3D Page-Bend &amp; Lighting Lab
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span
              ref={fpsTextRef}
              className="rounded-full border border-white/20 px-3 py-1 tabular-nums"
            >
              60 FPS
            </span>
            <span
              ref={pTextRef}
              className="rounded-full border border-white/20 px-3 py-1 tabular-nums"
            >
              p = {p.toFixed(2)}
            </span>
            <button
              ref={playBtnRef}
              type="button"
              onClick={startPlayTurn}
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
                if (playingRef.current) stopPlayTurn();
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
                if (playingRef.current) stopPlayTurn();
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
        <FlipLabStage
          pageW={pageW}
          pageH={pageH}
          stageRef={stageRef}
          lightingRef={lightingRef}
          quality={qualityLevel}
          frontSourceRef={frontSourceRef}
          backSourceRef={backSourceRef}
          leafRef={leafRef}
        />
      </div>

      {/* Compact Dev-Only Perf & Quality Governor HUD Overlay */}
      <aside
        aria-label="Turn Performance HUD"
        className="fixed right-4 bottom-4 z-50 w-[300px] rounded-xl border border-white/20 bg-[#14110F]/90 p-3 font-mono text-[11px] text-[#FFFDF8] shadow-xl backdrop-blur-md"
      >
        <div className="mb-2 flex items-center justify-between border-b border-white/15 pb-1.5">
          <span className="font-bold uppercase tracking-wider text-[#FF6A13]">
            PERF HUD
          </span>
          <span className="tabular-nums text-white/80">
            <span ref={hudFpsRef}>60</span> FPS · {qualityLevel}
            {manualOverride === null ? " (Auto)" : " (Force)"}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 tabular-nums text-[11px]">
          <div className="flex justify-between">
            <dt className="text-white/60">p95</dt>
            <dd>{lastPerf ? `${lastPerf.p95Ms.toFixed(1)}ms` : "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">max</dt>
            <dd>{lastPerf ? `${lastPerf.maxMs.toFixed(1)}ms` : "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">jsMax</dt>
            <dd>{lastPerf ? `${lastPerf.maxJsMs.toFixed(2)}ms` : "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">slices</dt>
            <dd>{qualityConfig.sliceCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">DOM (*)</dt>
            <dd>{domNodes}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">drops</dt>
            <dd>{lastPerf ? lastPerf.droppedFrames : "—"}</dd>
          </div>
        </dl>

        <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/15 pt-2">
          {(
            [
              { label: "Auto", value: null, key: "AUTO" },
              { label: "HIGH", value: "HIGH", key: "HIGH" },
              { label: "MED", value: "MED", key: "MED" },
              { label: "LOW", value: "LOW", key: "LOW" },
            ] as const
          ).map((btn) => {
            const active =
              btn.value === null
                ? manualOverride === null
                : manualOverride === btn.value;
            return (
              <button
                key={btn.key}
                type="button"
                data-perf-quality={btn.key}
                onClick={() => handleSelectQuality(btn.value)}
                className={`flex-1 cursor-pointer rounded border px-1.5 py-1 text-[10px] font-bold uppercase transition-colors ${
                  active
                    ? "border-[#FF6A13] bg-[#FF6A13] text-[#14110F]"
                    : "border-white/20 text-white/80 hover:border-white/50"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </aside>
    </main>
  );
}
