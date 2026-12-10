"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import TownBuildings from "@/components/TownBuildings";
import {
  DEFAULT_TIME_OF_DAY,
  isSeededWindowLit,
  type BuildingGlowState,
  type TimeOfDay,
} from "@/lib/timeOfDay";
import {
  getReducedMotionVariants,
  townContainerVariants,
  WORK_VIEWPORT,
} from "@/lib/workMotion";
import type { Project } from "@/types/work";

export interface TownMidProps {
  projects: Project[];
  timeOfDay?: TimeOfDay;
  buildingStates?: Record<string, BuildingGlowState>;
  litProjectId?: string | null;
  reducedMotion?: boolean;
}

const BASELINE_Y = 520;
const WINDOW_STAGGER_MS = 40;
const WINDOW_TRANSITION =
  "fill 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)";
const WINDOW_OFF_TRANSITION =
  "fill 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)";

interface ClockTowerLandmarkProps {
  timeOfDay: TimeOfDay;
}

function ClockTowerLandmark({ timeOfDay }: ClockTowerLandmarkProps) {
  const isEvening = timeOfDay === "evening";

  return (
    <g data-landmark="clock-tower">
      <rect x={411} y={170} width={4} height={24} fill="var(--town-ink)" />
      <polygon
        points="386,238 413,190 440,238"
        fill="var(--town-terracotta)"
      />
      <polygon
        points="413,190 440,238 413,238"
        fill="var(--town-terracotta-shadow)"
      />

      <rect x={386} y={238} width={54} height={68} fill="var(--town-cream)" />
      <rect
        x={422}
        y={238}
        width={18}
        height={68}
        fill="var(--town-gray-light)"
      />
      <rect x={382} y={304} width={62} height={8} fill="var(--town-ink)" />

      {/* Soft outer clock glow in evening */}
      <circle
        cx={413}
        cy={272}
        r={23}
        fill="var(--town-window-lit)"
        style={{ opacity: isEvening ? 0.24 : 0 }}
      />
      <circle cx={413} cy={272} r={19} fill="var(--town-ink)" />
      <circle
        cx={413}
        cy={272}
        r={15}
        fill={isEvening ? "var(--town-window-lit)" : "var(--town-cream)"}
      />
      <circle
        cx={413}
        cy={272}
        r={11.5}
        fill="var(--town-window-core)"
        style={{ opacity: isEvening ? 0.85 : 0 }}
      />
      <rect x={412} y={261} width={2.5} height={11} fill="var(--town-ink)" />
      <rect x={413} y={271} width={9} height={2.5} fill="var(--town-ink)" />
      <circle cx={413} cy={272} r={2.5} fill="var(--town-accent)" />

      <rect
        x={384}
        y={312}
        width={58}
        height={BASELINE_Y - 312}
        fill="var(--town-blush)"
      />
      <rect
        x={420}
        y={312}
        width={22}
        height={BASELINE_Y - 312}
        fill="var(--town-blush-shadow)"
      />
      <rect
        x={405}
        y={334}
        width={16}
        height={42}
        rx={8}
        fill="var(--town-ink)"
        opacity={0.7}
      />
      <rect
        x={405}
        y={396}
        width={16}
        height={42}
        rx={8}
        fill="var(--town-ink)"
        opacity={0.7}
      />
      <path
        d={`M397,${BASELINE_Y} L397,474 A16,16 0 0,1 429,474 L429,${BASELINE_Y} Z`}
        fill="var(--town-ink)"
      />
    </g>
  );
}

interface FillerBuildingSpec {
  x: number;
  width: number;
  topY: number;
  bodyFill: string;
  shadowFill: string;
  trimFill: string;
  awningFill?: string;
  windowCols: number;
  windowRows: number;
  roof: "flat" | "gable" | "shed" | "stepped";
  rooftopProp?: "tank" | "laundry" | "solar" | "planters";
}

const FILLER_BUILDINGS: readonly FillerBuildingSpec[] = [
  {
    x: 22,
    width: 98,
    topY: 336,
    bodyFill: "var(--town-blush)",
    shadowFill: "var(--town-blush-shadow)",
    trimFill: "var(--town-roof-ink)",
    awningFill: "var(--town-dusty-blue)",
    windowCols: 2,
    windowRows: 3,
    roof: "stepped",
    rooftopProp: "planters",
  },
  {
    x: 326,
    width: 58,
    topY: 368,
    bodyFill: "var(--town-cream)",
    shadowFill: "var(--town-gray-mid)",
    trimFill: "var(--town-gray-dark)",
    awningFill: "var(--town-sage)",
    windowCols: 1,
    windowRows: 2,
    roof: "shed",
  },
  {
    x: 712,
    width: 82,
    topY: 328,
    bodyFill: "var(--town-mustard)",
    shadowFill: "var(--town-mustard-shadow)",
    trimFill: "var(--town-roof-ink)",
    awningFill: "var(--town-terracotta)",
    windowCols: 2,
    windowRows: 3,
    roof: "gable",
  },
  {
    x: 794,
    width: 82,
    topY: 366,
    bodyFill: "var(--town-gray-light)",
    shadowFill: "var(--town-gray-mid)",
    trimFill: "var(--town-roof-ink)",
    windowCols: 2,
    windowRows: 2,
    roof: "flat",
    rooftopProp: "laundry",
  },
  {
    x: 1090,
    width: 128,
    topY: 348,
    bodyFill: "var(--town-dusty-blue)",
    shadowFill: "var(--town-dusty-blue-shadow)",
    trimFill: "var(--town-roof-ink)",
    awningFill: "var(--town-blush)",
    windowCols: 3,
    windowRows: 2,
    roof: "flat",
    rooftopProp: "tank",
  },
  {
    x: 1478,
    width: 102,
    topY: 344,
    bodyFill: "var(--town-blush)",
    shadowFill: "var(--town-blush-shadow)",
    trimFill: "var(--town-roof-ink)",
    awningFill: "var(--town-sage)",
    windowCols: 2,
    windowRows: 3,
    roof: "flat",
    rooftopProp: "solar",
  },
];

interface FillerUpperWindowMeta {
  key: string;
  x: number;
  y: number;
  hasCurtain: boolean;
  seededLit: boolean;
  isTv: boolean;
  litOrder: number;
}

interface FillerShopWindowMeta {
  x: number;
  y: number;
  width: number;
  height: number;
  seededLit: boolean;
  litOrder: number;
}

interface ResolvedFillerBuilding extends FillerBuildingSpec {
  upperWindows: FillerUpperWindowMeta[];
  shopWindow: FillerShopWindowMeta | null;
}

const RESOLVED_FILLER_BUILDINGS: readonly ResolvedFillerBuilding[] = (() => {
  const litUpperKeys: string[] = [];

  FILLER_BUILDINGS.forEach((b, bIdx) => {
    for (let rIdx = 0; rIdx < b.windowRows; rIdx += 1) {
      for (let cIdx = 0; cIdx < b.windowCols; cIdx += 1) {
        const key = `filler-${bIdx}-${rIdx}-${cIdx}`;
        if (isSeededWindowLit(key, 0.7)) {
          litUpperKeys.push(key);
        }
      }
    }
  });

  const tvKeys = new Set<string>();
  if (litUpperKeys.length >= 2) {
    tvKeys.add(litUpperKeys[Math.floor(litUpperKeys.length * 0.25)]);
    tvKeys.add(litUpperKeys[Math.floor(litUpperKeys.length * 0.75)]);
  } else if (litUpperKeys.length === 1) {
    tvKeys.add(litUpperKeys[0]);
  }

  let nextLitOrder = 0;

  return FILLER_BUILDINGS.map((b, bIdx) => {
    const colSpacing = b.width / (b.windowCols + 1);
    const upperWindows: FillerUpperWindowMeta[] = [];

    for (let rIdx = 0; rIdx < b.windowRows; rIdx += 1) {
      for (let cIdx = 0; cIdx < b.windowCols; cIdx += 1) {
        const key = `filler-${bIdx}-${rIdx}-${cIdx}`;
        const seededLit = isSeededWindowLit(key, 0.7);
        const litOrder = seededLit ? nextLitOrder++ : 0;
        upperWindows.push({
          key,
          x: b.x + colSpacing * (cIdx + 1) - 8,
          y: b.topY + 18 + rIdx * 35,
          hasCurtain: (rIdx + cIdx) % 2 === 0,
          seededLit,
          isTv: seededLit && tvKeys.has(key),
          litOrder,
        });
      }
    }

    let shopWindow: FillerShopWindowMeta | null = null;
    if (b.awningFill) {
      const shopSeed = `filler-shop-${bIdx}`;
      const seededLit = isSeededWindowLit(shopSeed, 0.7);
      shopWindow = {
        x: b.x + 12,
        y: BASELINE_Y - 40,
        width: b.width - 24,
        height: 28,
        seededLit,
        litOrder: seededLit ? nextLitOrder++ : 0,
      };
    }

    return {
      ...b,
      upperWindows,
      shopWindow,
    };
  });
})();

interface FillerBuildingsProps {
  timeOfDay: TimeOfDay;
  windowsEngaged: boolean;
  reducedMotion: boolean;
}

function FillerBuildings({
  timeOfDay,
  windowsEngaged,
  reducedMotion,
}: FillerBuildingsProps) {
  const isEvening = timeOfDay === "evening";
  const baseTransition = reducedMotion
    ? "none"
    : isEvening
      ? WINDOW_TRANSITION
      : WINDOW_OFF_TRANSITION;

  return (
    <g data-layer="filler-buildings">
      {RESOLVED_FILLER_BUILDINGS.map((b, bIdx) => {
        const shadowW = Math.round(b.width * 0.24);
        const shopWin = b.shopWindow;
        const isShopLit =
          Boolean(shopWin?.seededLit) && isEvening && windowsEngaged;
        const shopDelay =
          !reducedMotion && isEvening && shopWin?.seededLit
            ? `${shopWin.litOrder * WINDOW_STAGGER_MS}ms`
            : "0ms";

        return (
          <g key={bIdx}>
            {/* Roof shape */}
            {b.roof === "gable" && (
              <>
                <polygon
                  points={`${b.x - 3},${b.topY} ${b.x + b.width / 2},${b.topY - 24} ${b.x + b.width + 3},${b.topY}`}
                  fill={b.trimFill}
                />
                <polygon
                  points={`${b.x + b.width / 2},${b.topY - 24} ${b.x + b.width + 3},${b.topY} ${b.x + b.width / 2},${b.topY}`}
                  fill="var(--town-terracotta-shadow)"
                  opacity={0.4}
                />
              </>
            )}
            {b.roof === "shed" && (
              <polygon
                points={`${b.x - 2},${b.topY} ${b.x + b.width + 2},${b.topY - 14} ${b.x + b.width + 2},${b.topY}`}
                fill={b.trimFill}
              />
            )}
            {b.roof === "stepped" && (
              <>
                <rect
                  x={b.x + b.width * 0.16}
                  y={b.topY - 14}
                  width={b.width * 0.68}
                  height={14}
                  fill={b.trimFill}
                />
                <rect
                  x={b.x - 3}
                  y={b.topY - 5}
                  width={b.width + 6}
                  height={5}
                  fill={b.trimFill}
                />
              </>
            )}
            {b.roof === "flat" && (
              <rect
                x={b.x - 3}
                y={b.topY - 7}
                width={b.width + 6}
                height={7}
                fill={b.trimFill}
              />
            )}

            {/* Rooftop props */}
            {b.rooftopProp === "tank" && (
              <g>
                <rect
                  x={b.x + 22}
                  y={b.topY - 20}
                  width={3}
                  height={13}
                  fill="var(--town-ink)"
                />
                <rect
                  x={b.x + 40}
                  y={b.topY - 20}
                  width={3}
                  height={13}
                  fill="var(--town-ink)"
                />
                <rect
                  x={b.x + 18}
                  y={b.topY - 38}
                  width={28}
                  height={19}
                  rx={2}
                  fill="var(--town-cream)"
                />
                <rect
                  x={b.x + 34}
                  y={b.topY - 38}
                  width={12}
                  height={19}
                  rx={2}
                  fill="var(--town-gray-mid)"
                />
              </g>
            )}
            {b.rooftopProp === "laundry" && (
              <g>
                <rect
                  x={b.x + 10}
                  y={b.topY - 26}
                  width={2.5}
                  height={19}
                  fill="var(--town-ink)"
                />
                <rect
                  x={b.x + b.width - 14}
                  y={b.topY - 26}
                  width={2.5}
                  height={19}
                  fill="var(--town-ink)"
                />
                <path
                  d={`M ${b.x + 12} ${b.topY - 23} Q ${b.x + b.width / 2} ${b.topY - 16} ${b.x + b.width - 12} ${b.topY - 23}`}
                  stroke="var(--town-ink)"
                  strokeWidth={1.5}
                  fill="none"
                />
                <rect
                  x={b.x + 22}
                  y={b.topY - 21}
                  width={9}
                  height={11}
                  rx={1}
                  fill="var(--town-cream)"
                />
                <rect
                  x={b.x + 36}
                  y={b.topY - 20}
                  width={10}
                  height={12}
                  rx={1}
                  fill="var(--town-terracotta)"
                />
                <rect
                  x={b.x + 52}
                  y={b.topY - 21}
                  width={8}
                  height={10}
                  rx={1}
                  fill="var(--town-mustard)"
                />
              </g>
            )}
            {b.rooftopProp === "solar" && (
              <g>
                <polygon
                  points={`${b.x + 18},${b.topY - 18} ${b.x + 48},${b.topY - 7} ${b.x + 16},${b.topY - 7}`}
                  fill="var(--town-dusty-blue-shadow)"
                />
                <polygon
                  points={`${b.x + 54},${b.topY - 18} ${b.x + 84},${b.topY - 7} ${b.x + 52},${b.topY - 7}`}
                  fill="var(--town-dusty-blue-shadow)"
                />
              </g>
            )}
            {b.rooftopProp === "planters" && (
              <g>
                <rect
                  x={b.x + 58}
                  y={b.topY - 13}
                  width={24}
                  height={8}
                  fill="var(--town-terracotta)"
                />
                <circle
                  cx={b.x + 65}
                  cy={b.topY - 16}
                  r={5}
                  fill="var(--town-sage)"
                />
                <circle
                  cx={b.x + 74}
                  cy={b.topY - 17}
                  r={6}
                  fill="var(--town-deep-sage)"
                />
              </g>
            )}

            {/* Main body + two-tone right shadow */}
            <rect
              x={b.x}
              y={b.topY}
              width={b.width}
              height={BASELINE_Y - b.topY}
              fill={b.bodyFill}
            />
            <rect
              x={b.x + b.width - shadowW}
              y={b.topY}
              width={shadowW}
              height={BASELINE_Y - b.topY}
              fill={b.shadowFill}
            />

            {/* Windows with evening lighting, inner bright core / TV glow & curtains */}
            {b.upperWindows.map((win) => {
              const isLit = win.seededLit && isEvening && windowsEngaged;
              const delay =
                !reducedMotion && isEvening && win.seededLit
                  ? `${win.litOrder * WINDOW_STAGGER_MS}ms`
                  : "0ms";

              return (
                <g key={win.key}>
                  <rect
                    data-fast-fade="true"
                    x={win.x}
                    y={win.y}
                    width={16}
                    height={22}
                    rx={1}
                    fill={
                      isLit
                        ? win.isTv
                          ? "var(--town-window-tv)"
                          : "var(--town-window-lit)"
                        : "var(--town-window-unlit)"
                    }
                    style={{
                      opacity: isLit ? (win.isTv ? 0.88 : 1) : 0.86,
                      transition: baseTransition,
                      transitionDelay: delay,
                    }}
                  />
                  {!win.isTv && (
                    <rect
                      data-fast-fade="true"
                      x={win.x + 2.5}
                      y={win.y + 3}
                      width={11}
                      height={16}
                      rx={0.5}
                      fill="var(--town-window-core)"
                      style={{
                        opacity: isLit ? 0.85 : 0,
                        transition: baseTransition,
                        transitionDelay: delay,
                      }}
                    />
                  )}
                  {win.hasCurtain && (
                    <polygon
                      data-fast-fade="true"
                      points={`${win.x},${win.y} ${win.x + 6},${win.y} ${win.x},${win.y + 15}`}
                      fill="var(--town-cream)"
                      style={{
                        opacity: isLit ? 0.45 : 0.7,
                        transition: baseTransition,
                        transitionDelay: delay,
                      }}
                    />
                  )}
                  <rect
                    x={win.x - 2}
                    y={win.y + 22}
                    width={20}
                    height={3}
                    fill={b.shadowFill}
                  />
                </g>
              );
            })}

            {/* Blank ground-floor shop awning + window on selected fillers */}
            {b.awningFill && shopWin && (
              <g>
                <rect
                  x={b.x + 6}
                  y={BASELINE_Y - 56}
                  width={b.width - 12}
                  height={56}
                  fill="var(--town-cream)"
                />
                <rect
                  data-fast-fade="true"
                  x={shopWin.x}
                  y={shopWin.y}
                  width={shopWin.width}
                  height={shopWin.height}
                  rx={1}
                  fill={
                    isShopLit
                      ? "var(--town-window-lit)"
                      : "var(--town-window-unlit)"
                  }
                  style={{
                    opacity: isShopLit ? 1 : 0.82,
                    transition: baseTransition,
                    transitionDelay: shopDelay,
                  }}
                />
                <rect
                  data-fast-fade="true"
                  x={shopWin.x + 4}
                  y={shopWin.y + 4}
                  width={Math.max(0, shopWin.width - 8)}
                  height={Math.max(0, shopWin.height - 8)}
                  rx={0.5}
                  fill="var(--town-window-core)"
                  style={{
                    opacity: isShopLit ? 0.82 : 0,
                    transition: baseTransition,
                    transitionDelay: shopDelay,
                  }}
                />
                <rect
                  x={b.x + 4}
                  y={BASELINE_Y - 52}
                  width={b.width - 8}
                  height={5}
                  fill="var(--town-gray-dark)"
                  opacity={0.45}
                />
                <polygon
                  points={`${b.x + 4},${BASELINE_Y - 62} ${b.x + b.width - 4},${BASELINE_Y - 62} ${b.x + b.width},${BASELINE_Y - 52} ${b.x},${BASELINE_Y - 52}`}
                  fill={b.awningFill}
                />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

function OverheadWiresAndBunting() {
  const pennantsBetweenShopAndClock = Array.from({ length: 6 }, (_, i) => {
    const x1 = 330 + i * 10;
    const sag = Math.sin(((i + 0.5) / 6) * Math.PI) * 14;
    const colors = [
      "var(--town-accent)",
      "var(--town-mustard)",
      "var(--town-dusty-blue)",
      "var(--town-terracotta)",
    ];
    return {
      x: x1,
      y: 288 + sag,
      fill: colors[i % colors.length],
    };
  });

  const pennantsBetweenOfficeAndCafe = Array.from({ length: 9 }, (_, i) => {
    const x1 = 716 + i * 17;
    const sag = Math.sin(((i + 0.5) / 9) * Math.PI) * 18;
    const colors = [
      "var(--town-terracotta)",
      "var(--town-mustard)",
      "var(--town-sage)",
      "var(--town-accent)",
    ];
    return {
      x: x1,
      y: 266 + sag,
      fill: colors[i % colors.length],
    };
  });

  return (
    <g data-layer="wires-and-bunting">
      {/* Overhead utility lines */}
      <path
        d="M 118 338 Q 130 344 134 294 M 442 316 Q 468 334 496 294 M 1078 294 Q 1155 320 1232 298 M 1468 298 Q 1500 322 1530 344"
        stroke="var(--town-ink)"
        strokeWidth={1.3}
        opacity={0.35}
        fill="none"
      />

      {/* Festive bunting strand 1: GrabIt -> Clock Tower */}
      <path
        d="M 326 286 Q 358 306 386 286"
        stroke="var(--town-ink)"
        strokeWidth={1.2}
        opacity={0.45}
        fill="none"
      />
      {pennantsBetweenShopAndClock.map((p, idx) => (
        <polygon
          key={`b1-${idx}`}
          points={`${p.x},${p.y} ${p.x + 8},${p.y} ${p.x + 4},${p.y + 9}`}
          fill={p.fill}
        />
      ))}

      {/* Festive bunting strand 2: GST -> Uplog */}
      <path
        d="M 704 264 Q 793 292 882 264"
        stroke="var(--town-ink)"
        strokeWidth={1.2}
        opacity={0.45}
        fill="none"
      />
      {pennantsBetweenOfficeAndCafe.map((p, idx) => (
        <polygon
          key={`b2-${idx}`}
          points={`${p.x},${p.y} ${p.x + 11},${p.y} ${p.x + 5.5},${p.y + 11}`}
          fill={p.fill}
        />
      ))}
    </g>
  );
}

interface TreeSpec {
  x: number;
  scale: number;
  variant: "round" | "layered" | "cypress";
}

const TREES: readonly TreeSpec[] = [
  { x: 112, scale: 0.95, variant: "round" },
  { x: 356, scale: 0.85, variant: "layered" },
  { x: 468, scale: 0.92, variant: "cypress" },
  { x: 742, scale: 1.0, variant: "layered" },
  { x: 856, scale: 0.84, variant: "round" },
  { x: 1154, scale: 1.04, variant: "round" },
  { x: 1206, scale: 0.92, variant: "cypress" },
  { x: 1496, scale: 0.92, variant: "layered" },
];

function StylizedTrees() {
  return (
    <g data-layer="stylized-trees">
      {TREES.map((tree, idx) => (
        <g
          key={idx}
          transform={`translate(${tree.x}, ${BASELINE_Y}) scale(${tree.scale})`}
        >
          <rect x={-3} y={-54} width={6} height={54} fill="var(--town-ink)" />
          {tree.variant === "round" && (
            <>
              <circle
                cx={4}
                cy={-74}
                r={24}
                fill="var(--town-tree-back)"
              />
              <circle
                cx={-3}
                cy={-76}
                r={22}
                fill="var(--town-tree-front)"
              />
              <circle
                cx={10}
                cy={-66}
                r={14}
                fill="var(--town-tree-shadow)"
                opacity={0.85}
              />
              <path
                d="M -3 -98 A 22 22 0 0 0 -15.65 -58 A 24 24 0 0 1 -3 -98 Z"
                fill="var(--town-tree-rim)"
                style={{ opacity: "var(--town-tree-rim-opacity)" }}
              />
            </>
          )}
          {tree.variant === "layered" && (
            <>
              <rect
                x={-18}
                y={-96}
                width={36}
                height={56}
                rx={18}
                fill="var(--town-tree-back)"
              />
              <rect
                x={6}
                y={-88}
                width={10}
                height={42}
                rx={5}
                fill="var(--town-tree-shadow)"
                opacity={0.55}
              />
              <rect
                x={-18}
                y={-96}
                width={24}
                height={54}
                rx={14}
                fill="var(--town-tree-front)"
              />
              <path
                d="M -6 -96 A 12 12 0 0 0 -18 -84 L -18 -54 Q -18 -49 -14.5 -46 Q -15.5 -50 -15.2 -54 L -15.2 -84 Q -15.2 -94.5 -6 -96 Z"
                fill="var(--town-tree-rim)"
                style={{ opacity: "var(--town-tree-rim-opacity)" }}
              />
            </>
          )}
          {tree.variant === "cypress" && (
            <>
              <polygon
                points="0,-122 18,-44 -18,-44"
                fill="var(--town-tree-back)"
              />
              <polygon
                points="0,-122 18,-44 7,-44"
                fill="var(--town-tree-shadow)"
                opacity={0.55}
              />
              <polygon
                points="0,-122 2,-44 -18,-44"
                fill="var(--town-tree-front)"
              />
              <polygon
                points="0,-122 -14.5,-44 -18,-44"
                fill="var(--town-tree-rim)"
                style={{ opacity: "var(--town-tree-rim-opacity)" }}
              />
            </>
          )}
        </g>
      ))}
    </g>
  );
}

export function TownMid({
  projects,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  buildingStates,
  litProjectId = null,
  reducedMotion = false,
}: TownMidProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.1 });
  const [hasEnteredView, setHasEnteredView] = useState(false);

  useEffect(() => {
    if (reducedMotion || hasEnteredView || !isInView) return;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setHasEnteredView(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [hasEnteredView, isInView, reducedMotion]);

  const windowsEngaged = reducedMotion || hasEnteredView;
  const containerVariants = getReducedMotionVariants(
    townContainerVariants,
    reducedMotion,
  );

  return (
    <div
      ref={containerRef}
      data-layer="town-mid"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
    >
      <motion.div
        className="h-full w-full"
        style={
          reducedMotion
            ? undefined
            : {
                transform:
                  "translate3d(var(--scene-mid-x, 0px), var(--scene-mid-y, 0px), 0)",
              }
        }
        initial={reducedMotion ? "visible" : "hidden"}
        whileInView="visible"
        viewport={WORK_VIEWPORT}
        variants={containerVariants}
      >
        <svg
          viewBox="0 0 1600 700"
          className="h-full w-full"
          preserveAspectRatio="xMidYMax slice"
        >
          {/* Background filler buildings & clock tower landmark */}
          <FillerBuildings
            timeOfDay={timeOfDay}
            windowsEngaged={windowsEngaged}
            reducedMotion={reducedMotion}
          />
          <ClockTowerLandmark timeOfDay={timeOfDay} />

          {/* Overhead wires & colorful street bunting */}
          <OverheadWiresAndBunting />

          {/* 4 Main project buildings */}
          <TownBuildings
            projects={projects}
            timeOfDay={timeOfDay}
            buildingStates={buildingStates}
            litProjectId={litProjectId}
            reducedMotion={reducedMotion}
          />

          {/* Stylized trees with deeper evening foliage & warm left-edge rim highlight */}
          <StylizedTrees />
        </svg>
      </motion.div>
    </div>
  );
}

export default TownMid;
