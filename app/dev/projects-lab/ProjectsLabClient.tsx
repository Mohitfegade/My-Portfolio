"use client";

import { useMemo, useState } from "react";
import CylinderRing from "@/components/projects/CylinderRing";
import ProjectOverlay from "@/components/projects/ProjectOverlay";
import {
  CARD_ASPECT,
  solveLayout,
  TABLET_TARGETS,
  WIDE_TARGETS,
  type LayoutOverrideParams,
} from "@/lib/projects/cylinderLayout";
import type { ProjectedRingSnapshot } from "@/lib/projects/cylinderWebGL";
import type { Project, ProjectCoverMeta } from "@/lib/projects/types";

export interface ProjectsLabClientProps {
  projects: Project[];
  coverMetas: Record<string, ProjectCoverMeta>;
}

const PRESETS = [
  { label: "1920×1080", w: 1920, h: 1080 },
  { label: "1440×900", w: 1440, h: 900 },
  { label: "1366×768", w: 1366, h: 768 },
  { label: "1280×720", w: 1280, h: 720 },
  { label: "1024×768", w: 1024, h: 768 },
  { label: "768×1024", w: 768, h: 1024 },
];

export default function ProjectsLabClient({
  projects,
  coverMetas,
}: ProjectsLabClientProps) {
  const [useOverrides, setUseOverrides] = useState(false);
  const [aFactor, setAFactor] = useState(0.618);
  const [rFactor, setRFactor] = useState(0.684);
  const [kappa, setKappa] = useState(1.775);
  const [gap, setGap] = useState(0.063);
  const [cardAspect, setCardAspect] = useState(CARD_ASPECT);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [angle, setAngle] = useState(0);
  const [snapshot, setSnapshot] = useState<ProjectedRingSnapshot | null>(null);
  const [openProject, setOpenProject] = useState<Project | null>(null);

  const overrides = useMemo<LayoutOverrideParams | undefined>(() => {
    if (!useOverrides) return undefined;
    const vw = snapshot?.viewportW ?? 1440;
    return {
      A: aFactor * vw,
      R: rFactor * vw,
      kappa,
      gap,
      cardAspect,
    };
  }, [useOverrides, aFactor, rFactor, kappa, gap, cardAspect, snapshot?.viewportW]);

  const ringOverrides = useMemo(
    () => (overrides ? { ...overrides, reducedMotion } : { reducedMotion }),
    [overrides, reducedMotion],
  );

  const targets =
    snapshot?.mode === "tablet" ? TABLET_TARGETS : WIDE_TARGETS;
  const tol = 0.015;

  const checks = useMemo(() => {
    if (!snapshot?.front || !snapshot?.left || !snapshot?.right) return [];
    const { front, left, right } = snapshot;
    const rows = [
      {
        label: "Front Left",
        actual: front.leftNorm,
        target: targets.frontLeft,
      },
      {
        label: "Front Right",
        actual: front.rightNorm,
        target: targets.frontRight,
      },
      {
        label: "Left Outer",
        actual: left.leftNorm,
        target: targets.leftLeft,
      },
      {
        label: "Left Inner",
        actual: left.rightNorm,
        target: targets.leftRight,
      },
      {
        label: "Right Inner",
        actual: right.leftNorm,
        target: targets.rightLeft,
      },
      {
        label: "Right Outer",
        actual: right.rightNorm,
        target: targets.rightRight,
      },
    ];
    return rows.map((r) => ({
      ...r,
      diff: r.actual - r.target,
      pass: Math.abs(r.actual - r.target) <= tol,
    }));
  }, [snapshot, targets]);

  const presetTable = useMemo(() => {
    return PRESETS.map((p) => {
      const mode = p.w < 1024 ? "tablet" : "wide";
      const lay = solveLayout({ viewportW: p.w, viewportH: p.h, mode });
      return { p, mode, lay };
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-6 text-[#14110F]">
      <div className="mx-auto max-w-[1440px] space-y-6 px-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14110F]/12 pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#FF6A13]">
              DEV LAB
            </p>
            <h1 className="font-display text-3xl tracking-tight">
              3D Projects Cylinder Lab
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded bg-[#14110F]/8 px-3 py-1.5">
              Angle: {angle.toFixed(1)}°
            </span>
            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              className={`rounded px-3 py-1.5 ${
                showGuides ? "bg-[#14110F] text-[#FFFDF8]" : "bg-[#14110F]/10"
              }`}
            >
              Target Guides: {showGuides ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => setUseOverrides((v) => !v)}
              className={`rounded px-3 py-1.5 ${
                useOverrides ? "bg-[#FF6A13] text-[#14110F]" : "bg-[#14110F]/10"
              }`}
            >
              Manual Sliders: {useOverrides ? "ON" : "AUTO"}
            </button>
            <button
              type="button"
              onClick={() => setReducedMotion((v) => !v)}
              className={`rounded px-3 py-1.5 ${
                reducedMotion ? "bg-[#FF6A13] text-[#14110F]" : "bg-[#14110F]/10"
              }`}
            >
              Reduced Motion: {reducedMotion ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => setOpenProject(projects[0] ?? null)}
              className="rounded bg-[#14110F] px-3 py-1.5 text-[#FFFDF8]"
            >
              Open Overlay
            </button>
          </div>
        </header>

        <div className="grid gap-4 rounded-2xl border border-[#14110F]/10 bg-[#FFFDF8] p-4 font-mono text-xs sm:grid-cols-2 lg:grid-cols-5">
          <label className="block space-y-1">
            <span>A/W: {aFactor.toFixed(3)}</span>
            <input
              type="range"
              min={0.45}
              max={0.95}
              step={0.005}
              value={aFactor}
              onChange={(e) => {
                setUseOverrides(true);
                setAFactor(Number(e.target.value));
              }}
              className="w-full"
            />
          </label>
          <label className="block space-y-1">
            <span>R/W: {rFactor.toFixed(3)}</span>
            <input
              type="range"
              min={0.45}
              max={1.2}
              step={0.005}
              value={rFactor}
              onChange={(e) => {
                setUseOverrides(true);
                setRFactor(Number(e.target.value));
              }}
              className="w-full"
            />
          </label>
          <label className="block space-y-1">
            <span>kappa: {kappa.toFixed(3)}</span>
            <input
              type="range"
              min={0.9}
              max={3.5}
              step={0.025}
              value={kappa}
              onChange={(e) => {
                setUseOverrides(true);
                setKappa(Number(e.target.value));
              }}
              className="w-full"
            />
          </label>
          <label className="block space-y-1">
            <span>gap (rad): {gap.toFixed(3)}</span>
            <input
              type="range"
              min={0.02}
              max={0.2}
              step={0.002}
              value={gap}
              onChange={(e) => {
                setUseOverrides(true);
                setGap(Number(e.target.value));
              }}
              className="w-full"
            />
          </label>
          <label className="block space-y-1">
            <span>cardAspect: {cardAspect.toFixed(2)}</span>
            <input
              type="range"
              min={1.8}
              max={2.8}
              step={0.05}
              value={cardAspect}
              onChange={(e) => {
                setUseOverrides(true);
                setCardAspect(Number(e.target.value));
              }}
              className="w-full"
            />
          </label>
        </div>
      </div>

      <div className="relative mt-6 w-full overflow-x-clip">
        {showGuides ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
          >
            {[
              targets.leftLeft,
              targets.leftRight,
              targets.frontLeft,
              targets.frontRight,
              targets.rightLeft,
              targets.rightRight,
            ].map((pos, idx) => (
              <div
                key={idx}
                className="absolute inset-y-0 border-l border-dashed border-[#FF6A13]/65"
                style={{ left: `${pos * 100}%` }}
              />
            ))}
          </div>
        ) : null}

        <CylinderRing
          projects={projects}
          coverMetas={coverMetas}
          onAngleSnapshot={setAngle}
          onLayoutSnapshot={setSnapshot}
          onOpenProject={(p) => setOpenProject(p)}
          overrides={ringOverrides}
        />
      </div>

      <div className="mx-auto mt-8 grid max-w-[1440px] gap-4 px-6 font-mono text-xs lg:grid-cols-2">
        <div className="rounded-2xl border border-[#14110F]/10 bg-[#FFFDF8] p-4">
          <h2 className="mb-3 font-semibold uppercase tracking-wider">
            Live Projected Readout ({snapshot?.viewportW ?? "—"}px,{" "}
            {snapshot?.mode ?? "wide"})
          </h2>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#14110F]/10 text-[#14110F]/60">
                <th className="py-1">Edge</th>
                <th className="py-1">Actual</th>
                <th className="py-1">Target</th>
                <th className="py-1">Diff</th>
                <th className="py-1">Status</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.label} className="border-b border-[#14110F]/6">
                  <td className="py-1">{c.label}</td>
                  <td className="py-1">{c.actual.toFixed(4)}</td>
                  <td className="py-1">{c.target.toFixed(4)}</td>
                  <td className="py-1">
                    {c.diff >= 0 ? "+" : ""}
                    {c.diff.toFixed(4)}
                  </td>
                  <td
                    className={`py-1 font-semibold ${
                      c.pass ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {c.pass ? "PASS" : "FAIL"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-[#14110F]/10 bg-[#FFFDF8] p-4">
          <h2 className="mb-3 font-semibold uppercase tracking-wider">
            Solver Presets (Analytic)
          </h2>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#14110F]/10 text-[#14110F]/60">
                <th className="py-1">Viewport</th>
                <th className="py-1">Mode</th>
                <th className="py-1">Front</th>
                <th className="py-1">Left</th>
                <th className="py-1">Right</th>
              </tr>
            </thead>
            <tbody>
              {presetTable.map(({ p, mode, lay }) => (
                <tr key={p.label} className="border-b border-[#14110F]/6">
                  <td className="py-1">{p.label}</td>
                  <td className="py-1">{mode}</td>
                  <td className="py-1">
                    [{lay.projected.front[0].toFixed(3)},{" "}
                    {lay.projected.front[1].toFixed(3)}]
                  </td>
                  <td className="py-1">
                    [{lay.projected.left[0].toFixed(3)},{" "}
                    {lay.projected.left[1].toFixed(3)}]
                  </td>
                  <td className="py-1">
                    [{lay.projected.right[0].toFixed(3)},{" "}
                    {lay.projected.right[1].toFixed(3)}]
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {openProject ? (
        <ProjectOverlay
          project={openProject}
          sourceRect={null}
          allProjects={projects}
          onClose={() => setOpenProject(null)}
          onSelectProject={(slug) =>
            setOpenProject(projects.find((p) => p.slug === slug) ?? null)
          }
        />
      ) : null}
    </div>
  );
}
