"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import BuildingGlow, { type GlowWindowRect } from "@/components/BuildingGlow";
import {
  buildingIntensity,
  DEFAULT_TIME_OF_DAY,
  isSeededWindowLit,
  type BuildingGlowState,
  type TimeOfDay,
} from "@/lib/timeOfDay";
import {
  WORK_VIEWPORT,
  buildingRiseVariants,
  cafeSteamVariants,
  townContainerVariants,
} from "@/lib/workMotion";
import type { Project } from "@/types/work";

export interface TownBuildingsProps {
  projects: Project[];
  timeOfDay?: TimeOfDay;
  buildingStates?: Record<string, BuildingGlowState>;
  litProjectId?: string | null;
  reducedMotion?: boolean;
}

export interface ProjectBuildingComponentProps {
  project: Project;
  isLit?: boolean;
  state?: BuildingGlowState;
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
}

const BASELINE_Y = 520;
const FAST_FADE_TRANSITION = "opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)";
const WINDOW_FILL_TRANSITION = "fill 280ms cubic-bezier(0.22, 1, 0.36, 1)";

interface WindowLightingResult {
  isLit: boolean;
  glassOpacity: number;
  coreOpacity: number;
}

function getWindowLighting(
  projectId: string,
  windowKey: string,
  state: BuildingGlowState,
  timeOfDay: TimeOfDay,
): WindowLightingResult {
  if (state === "active") {
    return { isLit: true, glassOpacity: 1, coreOpacity: 0.95 };
  }
  if (state === "hover") {
    return { isLit: true, glassOpacity: 0.95, coreOpacity: 0.5 };
  }
  if (timeOfDay === "evening") {
    const seededLit = isSeededWindowLit(`${projectId}-${windowKey}`, 0.7);
    if (state === "dimmed") {
      return {
        isLit: seededLit,
        glassOpacity: seededLit ? 0.75 : 1,
        coreOpacity: 0,
      };
    }
    return {
      isLit: seededLit,
      glassOpacity: seededLit ? 0.88 : 1,
      coreOpacity: 0,
    };
  }

  return { isLit: false, glassOpacity: 1, coreOpacity: 0 };
}

function getDecorLightOpacity(
  state: BuildingGlowState,
  timeOfDay: TimeOfDay,
): number {
  if (state === "active") return 1;
  if (state === "hover") return 0.55;
  if (timeOfDay === "evening") {
    return state === "dimmed" ? 0.1 : 0.25;
  }
  return 0;
}

function getDoorWarmOpacity(
  state: BuildingGlowState,
  timeOfDay: TimeOfDay,
): number {
  if (state === "active") return 0.9;
  if (state === "hover") return 0.55;
  if (timeOfDay === "evening") {
    return state === "dimmed" ? 0.08 : 0.18;
  }
  return 0;
}

function resolveProjectState(
  projectId: string,
  buildingStates?: Record<string, BuildingGlowState>,
  litProjectId?: string | null,
): BuildingGlowState {
  if (buildingStates && projectId in buildingStates) {
    return buildingStates[projectId];
  }
  if (litProjectId) {
    return litProjectId === projectId ? "active" : "dimmed";
  }
  return "idle";
}

export interface LitWindowProps {
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
  isLit: boolean;
  tone?: string;
  glassOpacity?: number;
  coreOpacity?: number;
  reducedMotion?: boolean;
  curtains?: boolean;
}

export function LitWindow({
  x,
  y,
  width,
  height,
  rx = 0,
  isLit,
  tone = "var(--town-window-lit)",
  glassOpacity = 1,
  coreOpacity = 0,
  reducedMotion = false,
  curtains = false,
}: LitWindowProps) {
  const inset = Math.min(4, width * 0.2, height * 0.2);
  const coreWidth = Math.max(0, width - inset * 2);
  const coreHeight = Math.max(0, height - inset * 2);

  return (
    <g>
      <rect
        data-fast-fade="true"
        x={x}
        y={y}
        width={width}
        height={height}
        rx={rx}
        fill={isLit ? tone : "var(--town-window-unlit)"}
        style={{
          opacity: isLit ? glassOpacity : 1,
          transition: reducedMotion
            ? "none"
            : `${WINDOW_FILL_TRANSITION}, ${FAST_FADE_TRANSITION}`,
        }}
      />
      {coreWidth > 0 && coreHeight > 0 && (
        <rect
          data-fast-fade="true"
          x={x + inset}
          y={y + inset}
          width={coreWidth}
          height={coreHeight}
          rx={Math.max(0, rx - 1)}
          fill="var(--town-window-core)"
          style={{
            opacity: isLit ? coreOpacity : 0,
            transition: reducedMotion ? "none" : FAST_FADE_TRANSITION,
          }}
        />
      )}
      {curtains && (
        <>
          <polygon
            data-fast-fade="true"
            points={`${x},${y} ${x + width * 0.34},${y} ${x},${y + height * 0.72}`}
            fill="var(--town-cream)"
            style={{
              opacity: isLit ? 0.45 : 0.78,
              transition: reducedMotion ? "none" : FAST_FADE_TRANSITION,
            }}
          />
          <polygon
            data-fast-fade="true"
            points={`${x + width},${y} ${x + width * 0.66},${y} ${x + width},${y + height * 0.72}`}
            fill="var(--town-blush)"
            style={{
              opacity: isLit ? 0.45 : 0.78,
              transition: reducedMotion ? "none" : FAST_FADE_TRANSITION,
            }}
          />
        </>
      )}
    </g>
  );
}

export interface LitWindowPathProps {
  d: string;
  isLit: boolean;
  tone?: string;
  glassOpacity?: number;
  coreOpacity?: number;
  reducedMotion?: boolean;
}

export function LitWindowPath({
  d,
  isLit,
  tone = "var(--town-window-lit)",
  glassOpacity = 1,
  coreOpacity = 0,
  reducedMotion = false,
}: LitWindowPathProps) {
  return (
    <g>
      <path
        data-fast-fade="true"
        d={d}
        fill={isLit ? tone : "var(--town-window-unlit)"}
        style={{
          opacity: isLit ? glassOpacity : 1,
          transition: reducedMotion
            ? "none"
            : `${WINDOW_FILL_TRANSITION}, ${FAST_FADE_TRANSITION}`,
        }}
      />
      <path
        data-fast-fade="true"
        d={d}
        fill="var(--town-window-core)"
        style={{
          opacity: isLit ? coreOpacity : 0,
          transform: "scale(0.82)",
          transformBox: "fill-box",
          transformOrigin: "center",
          transition: reducedMotion ? "none" : FAST_FADE_TRANSITION,
        }}
      />
    </g>
  );
}

export interface BuildingSignProps {
  x?: number;
  y: number;
  width: number;
  height: number;
  label: string;
  isLit?: boolean;
  state?: BuildingGlowState;
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
  variant?: "dark" | "cream";
}

export function BuildingSign({
  x = 0,
  y,
  width,
  height,
  label,
  isLit = false,
  state,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
  variant = "dark",
}: BuildingSignProps) {
  const resolvedState: BuildingGlowState = state ?? (isLit ? "active" : "idle");
  const isActive = resolvedState === "active";
  const isHover = resolvedState === "hover";
  const isDimmed = resolvedState === "dimmed";
  const isEvening = timeOfDay === "evening";

  const haloOpacity = isActive
    ? 0.34
    : isHover
      ? 0.24
      : isEvening
        ? isDimmed
          ? 0.08
          : 0.14
        : 0;

  const borderOpacity = isActive
    ? 1
    : isHover
      ? 0.85
      : isEvening
        ? isDimmed
          ? 0.25
          : 0.5
        : 0;

  const left = x - width / 2;
  const isDark = variant === "dark";
  const plateFill = isDark ? "var(--town-ink)" : "var(--town-cream)";
  const textFill = isDark ? "var(--town-cream)" : "var(--town-ink)";
  const indicatorLit = isActive || isHover || isEvening;

  const cssTransition = reducedMotion
    ? "none"
    : `${WINDOW_FILL_TRANSITION}, ${FAST_FADE_TRANSITION}`;

  return (
    <g
      data-building-sign="true"
      className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
      style={{
        filter: isActive
          ? "drop-shadow(0 0 6px var(--town-neon-accent, #FF6A13))"
          : undefined,
        transition: reducedMotion
          ? "none"
          : "filter 260ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <rect
        data-fast-fade="true"
        x={left - 6}
        y={y - 6}
        width={width + 12}
        height={height + 12}
        rx={4}
        fill="var(--town-accent)"
        style={{ opacity: haloOpacity, transition: cssTransition }}
      />
      <rect
        data-fast-fade="true"
        x={left - 2.5}
        y={y - 2.5}
        width={width + 5}
        height={height + 5}
        rx={3}
        fill="var(--town-accent)"
        style={{ opacity: borderOpacity, transition: cssTransition }}
      />
      <rect
        x={left}
        y={y}
        width={width}
        height={height}
        rx={2}
        fill={plateFill}
      />
      <rect
        data-fast-fade="true"
        x={left + 5}
        y={y + 5}
        width={4}
        height={height - 10}
        rx={1}
        fill={
          isActive || isHover
            ? "var(--town-window-core)"
            : indicatorLit || !isDark
              ? "var(--town-accent)"
              : "var(--town-gray-dark)"
        }
        style={{ transition: cssTransition }}
      />
      <text
        x={x + 2}
        y={y + height / 2 + 0.5}
        textAnchor="middle"
        dominantBaseline="central"
        fill={textFill}
        fontSize={11}
        fontWeight={700}
        letterSpacing="0.14em"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label.toUpperCase()}
      </text>
    </g>
  );
}

function DoorWarmLight({
  topY,
  width,
  opacity,
  isActive,
  reducedMotion,
}: {
  topY: number;
  width: number;
  opacity: number;
  isActive: boolean;
  reducedMotion: boolean;
}) {
  const half = width / 2;
  const spread = half + 12;
  const transition = reducedMotion ? "none" : FAST_FADE_TRANSITION;

  return (
    <g
      data-prop="door-warm-light"
      className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
      style={{ opacity, transition, pointerEvents: "none" }}
    >
      <polygon
        data-fast-fade="true"
        points={`${-half + 4},${topY} ${half - 4},${topY} ${spread},${BASELINE_Y} ${-spread},${BASELINE_Y}`}
        fill="var(--town-glow-active)"
        opacity={0.28}
      />
      <rect
        data-fast-fade="true"
        x={-half + 6}
        y={topY - 2}
        width={Math.max(8, width - 12)}
        height={3}
        rx={1.5}
        fill="var(--town-window-core)"
      />
    </g>
  );
}

interface BuildingGlowSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  windows: GlowWindowRect[];
}

function getGrabItGlowSpec(doorOffset: number): BuildingGlowSpec {
  return {
    x: -96,
    y: 282,
    w: 192,
    h: BASELINE_Y - 282,
    doorX: doorOffset,
    windows: [
      { x: -68, y: 308, width: 28, height: 34, rx: 1 },
      { x: -14, y: 308, width: 28, height: 34, rx: 1 },
      { x: 40, y: 308, width: 28, height: 34, rx: 1 },
      { x: -84, y: 438, width: 52, height: 48, rx: 1 },
      { x: 32, y: 438, width: 52, height: 48, rx: 1 },
      { x: doorOffset - 14, y: 448, width: 28, height: 44, rx: 1 },
    ],
  };
}

function getGstGlowSpec(doorOffset: number): BuildingGlowSpec {
  const floors = [272, 326, 380];
  const cols = [-84, -40, 12, 56];
  const windows: GlowWindowRect[] = [];
  for (const fy of floors) {
    for (const wx of cols) {
      windows.push({ x: wx, y: fy, width: 28, height: 36, rx: 1 });
    }
  }
  windows.push(
    { x: -82, y: 452, width: 44, height: 50, rx: 1 },
    { x: 38, y: 452, width: 44, height: 50, rx: 1 },
    { x: doorOffset - 20, y: 450, width: 18, height: 64 },
    { x: doorOffset + 2, y: 450, width: 18, height: 64 },
  );

  return {
    x: -104,
    y: 194,
    w: 208,
    h: BASELINE_Y - 194,
    doorX: doorOffset,
    windows,
  };
}

function getUplogGlowSpec(doorOffset: number): BuildingGlowSpec {
  return {
    x: -98,
    y: 244,
    w: 196,
    h: BASELINE_Y - 244,
    doorX: doorOffset,
    windows: [
      { x: -11, y: 263, width: 22, height: 22, rx: 11 },
      { x: -74, y: 306, width: 28, height: 40, rx: 14 },
      { x: 46, y: 306, width: 28, height: 40, rx: 14 },
      { x: -84, y: 434, width: 52, height: 48, rx: 2 },
      { x: 32, y: 434, width: 52, height: 48, rx: 2 },
      { x: doorOffset - 14, y: 442, width: 28, height: 42, rx: 1 },
    ],
  };
}

function getOmniStoreGlowSpec(doorOffset: number): BuildingGlowSpec {
  return {
    x: -118,
    y: 256,
    w: 236,
    h: BASELINE_Y - 256,
    doorX: doorOffset,
    windows: [
      { x: -110, y: 272, width: 18, height: 18 },
      { x: -32, y: 272, width: 18, height: 18 },
      { x: 46, y: 272, width: 18, height: 18 },
      { x: -98, y: 356, width: 40, height: 22, rx: 1 },
      { x: -46, y: 356, width: 40, height: 22, rx: 1 },
      { x: 6, y: 356, width: 40, height: 22, rx: 1 },
      { x: 58, y: 356, width: 40, height: 22, rx: 1 },
      { x: doorOffset - 48, y: 489, width: 96, height: 31 },
    ],
  };
}

export function GrabItShop({
  project,
  isLit = false,
  state,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
}: ProjectBuildingComponentProps) {
  const resolvedState: BuildingGlowState = state ?? (isLit ? "active" : "idle");
  const isActive = resolvedState === "active";
  const isDimmed = resolvedState === "dimmed";
  const intensity = buildingIntensity(resolvedState, timeOfDay);
  const decorOpacity = getDecorLightOpacity(resolvedState, timeOfDay);
  const doorWarmOpacity = getDoorWarmOpacity(resolvedState, timeOfDay);
  const doorOffset =
    (project.building.doorX ?? project.building.x) - project.building.x;
  const glowSpec = getGrabItGlowSpec(doorOffset);
  const transition = reducedMotion ? "none" : FAST_FADE_TRANSITION;

  const awningStripes = Array.from({ length: 8 }, (_, idx) => {
    const startTop = -96 + idx * 24;
    const startBot = -102 + idx * 25.5;
    const isOrange = idx % 2 === 0;
    return (
      <g key={idx}>
        <polygon
          points={`${startTop},386 ${startTop + 24},386 ${startBot + 25.5},412 ${startBot},412`}
          fill={isOrange ? "var(--town-accent)" : "var(--town-cream)"}
        />
        <rect
          x={startBot}
          y={412}
          width={25.5}
          height={9}
          rx={2}
          fill={isOrange ? "var(--town-accent)" : "var(--town-cream)"}
        />
      </g>
    );
  });

  const awningBulbXs = [-90, -67.5, -45, -22.5, 0, 22.5, 45, 67.5, 90];

  const upperLeft = getWindowLighting(project.id, "upper-0", resolvedState, timeOfDay);
  const upperMid = getWindowLighting(project.id, "upper-1", resolvedState, timeOfDay);
  const upperRight = getWindowLighting(project.id, "upper-2", resolvedState, timeOfDay);
  const displayLeft = getWindowLighting(project.id, "display-left", resolvedState, timeOfDay);
  const displayRight = getWindowLighting(project.id, "display-right", resolvedState, timeOfDay);
  const doorGlass = getWindowLighting(project.id, "door", resolvedState, timeOfDay);

  const upperWindowLights = [upperLeft, upperMid, upperRight];

  return (
    <g data-building="grabit">
      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="back"
      />

      {/* Rooftop planter + AC unit */}
      <g data-prop="grabit-rooftop">
        <rect x={-78} y={268} width={28} height={14} rx={2} fill="var(--town-cream)" />
        <rect x={-74} y={272} width={10} height={6} fill="var(--town-ink)" />
        <rect x={44} y={272} width={34} height={10} fill="var(--town-gray-mid)" />
        <circle cx={53} cy={266} r={6} fill="var(--town-sage)" />
        <circle cx={63} cy={264} r={7} fill="var(--town-deep-sage)" />
        <circle cx={72} cy={267} r={5.5} fill="var(--town-sage)" />
      </g>

      {/* Main terracotta facade + cel shadow right side */}
      <rect
        x={-96}
        y={294}
        width={192}
        height={BASELINE_Y - 294}
        fill="var(--town-terracotta)"
      />
      <rect
        x={56}
        y={294}
        width={40}
        height={BASELINE_Y - 294}
        fill="var(--town-terracotta-shadow)"
      />
      {/* Lower cream/warm storefront base */}
      <rect
        x={-96}
        y={422}
        width={192}
        height={BASELINE_Y - 422}
        fill="var(--town-cream)"
      />
      <rect
        x={56}
        y={422}
        width={40}
        height={BASELINE_Y - 422}
        fill="var(--town-gray-light)"
      />

      {/* Parapet and roof trim */}
      <rect x={-100} y={282} width={200} height={12} fill="var(--town-ink)" />
      <rect x={-96} y={294} width={192} height={6} fill="var(--town-terracotta-shadow)" />

      {/* Upper story windows with shutters & sill flower pots */}
      {[-68, -14, 40].map((wx, idx) => {
        const light = upperWindowLights[idx];
        return (
          <g key={wx}>
            <rect x={wx - 6} y={308} width={5} height={34} fill="var(--town-cream)" />
            <rect x={wx + 29} y={308} width={5} height={34} fill="var(--town-cream)" />
            <LitWindow
              x={wx}
              y={308}
              width={28}
              height={34}
              rx={1}
              isLit={light.isLit}
              glassOpacity={light.glassOpacity}
              coreOpacity={light.coreOpacity}
              reducedMotion={reducedMotion}
              curtains={idx !== 1}
            />
            <rect x={wx + 13} y={308} width={2} height={34} fill="var(--town-cream)" />
            <rect x={wx - 4} y={342} width={36} height={4} fill="var(--town-ink)" />
            {idx === 0 && (
              <g>
                <rect x={wx + 4} y={336} width={20} height={6} fill="var(--town-mustard)" />
                <circle cx={wx + 9} cy={334} r={3.5} fill="var(--town-sage)" />
                <circle cx={wx + 15} cy={333} r={4} fill="var(--town-deep-sage)" />
                <circle cx={wx + 20} cy={335} r={3} fill="var(--town-blush)" />
              </g>
            )}
          </g>
        );
      })}

      {/* Shop sign */}
      <BuildingSign
        y={354}
        width={118}
        height={24}
        label={project.name}
        state={resolvedState}
        timeOfDay={timeOfDay}
        reducedMotion={reducedMotion}
      />

      {/* Awning cel shadow strip + striped awning */}
      <rect
        x={-96}
        y={418}
        width={192}
        height={11}
        fill="var(--town-gray-dark)"
        opacity={0.45}
      />
      {awningStripes}

      {/* Warm lit awning bulbs */}
      <g
        data-prop="grabit-awning-bulbs"
        className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
      >
        <line
          x1={-96}
          y1={421}
          x2={96}
          y2={421}
          stroke="var(--town-ink)"
          strokeWidth={1.2}
          opacity={0.6}
        />
        {awningBulbXs.map((bx) => (
          <g key={bx}>
            <circle
              data-fast-fade="true"
              cx={bx}
              cy={422}
              r={5.5}
              fill="var(--town-glow-active)"
              style={{ opacity: decorOpacity * 0.48, transition }}
            />
            <circle
              data-fast-fade="true"
              cx={bx}
              cy={422}
              r={2.5}
              fill={decorOpacity > 0 ? "var(--town-window-core)" : "var(--town-cream)"}
              style={{
                opacity: decorOpacity > 0 ? Math.max(0.55, decorOpacity) : 0.75,
                transition: `${WINDOW_FILL_TRANSITION}, ${transition}`,
              }}
            />
          </g>
        ))}
      </g>

      {/* Flanking display windows */}
      <LitWindow
        x={-84}
        y={438}
        width={52}
        height={48}
        rx={1}
        isLit={displayLeft.isLit}
        glassOpacity={displayLeft.glassOpacity}
        coreOpacity={displayLeft.coreOpacity}
        reducedMotion={reducedMotion}
      />
      <LitWindow
        x={32}
        y={438}
        width={52}
        height={48}
        rx={1}
        isLit={displayRight.isLit}
        glassOpacity={displayRight.glassOpacity}
        coreOpacity={displayRight.coreOpacity}
        reducedMotion={reducedMotion}
      />

      {/* Centered entrance door + warm door light */}
      <g transform={`translate(${doorOffset}, 0)`}>
        <DoorWarmLight
          topY={442}
          width={40}
          opacity={doorWarmOpacity}
          isActive={isActive}
          reducedMotion={reducedMotion}
        />
        <rect x={-20} y={442} width={40} height={BASELINE_Y - 442} fill="var(--town-ink)" />
        <LitWindow
          x={-14}
          y={448}
          width={28}
          height={44}
          rx={1}
          isLit={doorGlass.isLit}
          glassOpacity={doorGlass.glassOpacity}
          coreOpacity={doorGlass.coreOpacity}
          reducedMotion={reducedMotion}
        />
        <rect x={8} y={484} width={3} height={10} rx={1} fill="var(--town-accent)" />
      </g>

      {/* Stacked rental boxes beside entrance (left) */}
      <g data-prop="rental-boxes">
        <rect x={-90} y={496} width={28} height={24} fill="var(--town-mustard)" />
        <rect x={-70} y={496} width={8} height={24} fill="var(--town-mustard-shadow)" />
        <rect x={-84} y={502} width={12} height={6} fill="var(--town-cream)" />
        <rect x={-60} y={500} width={24} height={20} fill="var(--town-cream)" />
        <rect x={-60} y={506} width={24} height={4} fill="var(--town-accent)" />
        <rect x={-82} y={478} width={24} height={18} fill="var(--town-blush)" />
        <rect x={-76} y={483} width={10} height={5} fill="var(--town-accent)" />
      </g>

      {/* Flat bicycle silhouette beside entrance (right) */}
      <g data-prop="rental-bicycle">
        <path
          fillRule="evenodd"
          fill="var(--town-ink)"
          d="M46,492 A14,14 0 1,0 46,520 A14,14 0 1,0 46,492 Z M46,496.5 A9.5,9.5 0 1,1 46,515.5 A9.5,9.5 0 1,1 46,496.5 Z"
        />
        <path
          fillRule="evenodd"
          fill="var(--town-ink)"
          d="M84,492 A14,14 0 1,0 84,520 A14,14 0 1,0 84,492 Z M84,496.5 A9.5,9.5 0 1,1 84,515.5 A9.5,9.5 0 1,1 84,496.5 Z"
        />
        <polygon points="45,506 58,484 76,484 64,506" fill="var(--town-ink)" />
        <polygon points="46,504 64,504 64,508 46,508" fill="var(--town-ink)" />
        <polygon points="56,484 60,484 66,506 62,506" fill="var(--town-ink)" />
        <polygon points="73,477 77,477 86,506 82,506" fill="var(--town-ink)" />
        <rect x={52} y={479} width={10} height={4} rx={1.5} fill="var(--town-ink)" />
        <rect x={72} y={474} width={11} height={3.5} rx={1.5} fill="var(--town-ink)" />
        <rect x={77} y={478} width={13} height={9} rx={1} fill="var(--town-accent)" />
      </g>

      {/* Dimmed shade overlay */}
      <rect
        data-fast-fade="true"
        data-dim-shade="true"
        x={-96}
        y={282}
        width={192}
        height={BASELINE_Y - 282}
        fill="var(--town-ink)"
        style={{
          opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0,
          transition,
          pointerEvents: "none",
        }}
      />

      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="front"
      />
    </g>
  );
}

export function GstOffice({
  project,
  isLit = false,
  state,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
}: ProjectBuildingComponentProps) {
  const resolvedState: BuildingGlowState = state ?? (isLit ? "active" : "idle");
  const isActive = resolvedState === "active";
  const isDimmed = resolvedState === "dimmed";
  const intensity = buildingIntensity(resolvedState, timeOfDay);
  const decorOpacity = getDecorLightOpacity(resolvedState, timeOfDay);
  const doorWarmOpacity = getDoorWarmOpacity(resolvedState, timeOfDay);
  const doorOffset =
    (project.building.doorX ?? project.building.x) - project.building.x;
  const glowSpec = getGstGlowSpec(doorOffset);
  const transition = reducedMotion ? "none" : FAST_FADE_TRANSITION;

  const floors = [272, 326, 380];
  const cols = [-84, -40, 12, 56];

  const lobbyLeft = getWindowLighting(project.id, "lobby-left", resolvedState, timeOfDay);
  const lobbyRight = getWindowLighting(project.id, "lobby-right", resolvedState, timeOfDay);
  const doorLeft = getWindowLighting(project.id, "door-left", resolvedState, timeOfDay);
  const doorRight = getWindowLighting(project.id, "door-right", resolvedState, timeOfDay);

  return (
    <g data-building="gst-office">
      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="back"
      />

      {/* Rooftop utility block + water tank & antenna */}
      <rect x={-48} y={176} width={52} height={20} fill="var(--town-dusty-blue-shadow)" />
      <rect x={-40} y={182} width={18} height={6} fill="var(--town-cream)" />
      <g data-prop="gst-rooftop-tank">
        <rect x={46} y={178} width={4} height={18} fill="var(--town-ink)" />
        <rect x={68} y={178} width={4} height={18} fill="var(--town-ink)" />
        <rect x={42} y={156} width={34} height={24} rx={3} fill="var(--town-cream)" />
        <rect x={62} y={156} width={14} height={24} rx={2} fill="var(--town-gray-mid)" />
        <polygon points="40,156 59,144 78,156" fill="var(--town-ink)" />
        <rect x={-82} y={162} width={3} height={34} fill="var(--town-ink)" />
        <rect x={-90} y={170} width={18} height={2.5} fill="var(--town-ink)" />
        <circle cx={-80.5} cy={161} r={2.5} fill="var(--town-accent)" />
      </g>

      {/* Main office tower in dustyBlue + two-tone cel shadow */}
      <rect x={-104} y={204} width={208} height={BASELINE_Y - 204} fill="var(--town-dusty-blue)" />
      <rect x={54} y={204} width={50} height={BASELINE_Y - 204} fill="var(--town-dusty-blue-shadow)" />

      {/* Structural facade pilasters */}
      <rect x={-104} y={204} width={12} height={BASELINE_Y - 204} fill="var(--town-cream)" />
      <rect x={92} y={204} width={12} height={BASELINE_Y - 204} fill="var(--town-gray-light)" />
      <rect x={-6} y={258} width={12} height={176} fill="var(--town-cream)" />

      {/* Roof slab + cel underside */}
      <rect x={-110} y={194} width={220} height={12} fill="var(--town-ink)" />
      <rect x={-104} y={206} width={208} height={5} fill="var(--town-dusty-blue-shadow)" />

      {/* Exterior wall AC box */}
      <g data-prop="gst-ac">
        <rect x={104} y={336} width={14} height={18} rx={2} fill="var(--town-cream)" />
        <rect x={107} y={341} width={8} height={8} rx={4} fill="var(--town-gray-dark)" />
      </g>

      {/* Calculator & Receipt geometric sign board */}
      <g data-prop="gst-signboard">
        <polygon
          points="-94,208 -60,208 -60,250 -66,245 -72,250 -77,245 -83,250 -89,245 -94,250"
          fill="var(--town-cream)"
        />
        <rect x={-88} y={214} width={22} height={4} fill="var(--town-ink)" />
        <rect x={-88} y={222} width={18} height={3} fill="var(--town-gray-dark)" />
        <rect x={-88} y={228} width={14} height={3} fill="var(--town-gray-dark)" />
        <rect x={-88} y={236} width={22} height={4} fill="var(--town-accent)" />

        <rect x={62} y={209} width={32} height={40} rx={2} fill="var(--town-ink)" />
        <rect x={66} y={213} width={24} height={8} rx={1} fill="var(--town-gray-light)" />
        <rect x={66} y={225} width={6} height={5} fill="var(--town-cream)" />
        <rect x={75} y={225} width={6} height={5} fill="var(--town-cream)" />
        <rect x={66} y={233} width={6} height={5} fill="var(--town-cream)" />
        <rect x={75} y={233} width={6} height={5} fill="var(--town-cream)" />
        <rect x={66} y={241} width={15} height={4} fill="var(--town-gray-mid)" />
        <rect x={84} y={225} width={6} height={20} rx={1} fill="var(--town-accent)" />

        <BuildingSign
          y={216}
          width={112}
          height={26}
          label={project.name}
          state={resolvedState}
          timeOfDay={timeOfDay}
          reducedMotion={reducedMotion}
        />
      </g>

      {/* Multi-story spandrels, glowing floor strip lights + window grid */}
      {floors.map((fy, rowIdx) => (
        <g key={fy}>
          <rect x={-92} y={fy - 8} width={184} height={5} fill="var(--town-cream)" />
          {/* Glowing floor strip lights */}
          <g
            data-prop="gst-floor-strip"
            className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
          >
            <rect
              data-fast-fade="true"
              x={-92}
              y={fy - 4.5}
              width={184}
              height={4.5}
              fill="var(--town-glow-active)"
              style={{ opacity: decorOpacity * 0.4, transition }}
            />
            <rect
              data-fast-fade="true"
              x={-90}
              y={fy - 3}
              width={180}
              height={2}
              rx={1}
              fill="var(--town-window-core)"
              style={{ opacity: decorOpacity, transition }}
            />
          </g>
          {cols.map((wx, colIdx) => {
            const light = getWindowLighting(
              project.id,
              `floor-${rowIdx}-col-${colIdx}`,
              resolvedState,
              timeOfDay,
            );
            return (
              <LitWindow
                key={wx}
                x={wx}
                y={fy}
                width={28}
                height={36}
                rx={1}
                isLit={light.isLit}
                glassOpacity={light.glassOpacity}
                coreOpacity={light.coreOpacity}
                reducedMotion={reducedMotion}
                curtains={rowIdx === 1 && colIdx === 2}
              />
            );
          })}
        </g>
      ))}

      {/* Small decorative balcony on floor 2 right */}
      <g data-prop="gst-balcony">
        <rect x={8} y={362} width={80} height={6} fill="var(--town-ink)" />
        <rect x={8} y={368} width={80} height={4} fill="var(--town-dusty-blue-shadow)" />
        {[12, 24, 36, 48, 60, 72, 84].map((bx) => (
          <rect key={bx} x={bx} y={350} width={2} height={12} fill="var(--town-cream)" />
        ))}
        <rect x={8} y={349} width={80} height={2.5} fill="var(--town-cream)" />
      </g>

      {/* Ground floor lobby */}
      <rect x={-92} y={434} width={184} height={BASELINE_Y - 434} fill="var(--town-cream)" />
      <rect x={54} y={434} width={38} height={BASELINE_Y - 434} fill="var(--town-gray-light)" />
      <LitWindow
        x={-82}
        y={452}
        width={44}
        height={50}
        rx={1}
        isLit={lobbyLeft.isLit}
        glassOpacity={lobbyLeft.glassOpacity}
        coreOpacity={lobbyLeft.coreOpacity}
        reducedMotion={reducedMotion}
      />
      <LitWindow
        x={38}
        y={452}
        width={44}
        height={50}
        rx={1}
        isLit={lobbyRight.isLit}
        glassOpacity={lobbyRight.glassOpacity}
        coreOpacity={lobbyRight.coreOpacity}
        reducedMotion={reducedMotion}
      />

      {/* Canopy & lobby portal + warm door light */}
      <g transform={`translate(${doorOffset}, 0)`}>
        <DoorWarmLight
          topY={443}
          width={52}
          opacity={doorWarmOpacity}
          isActive={isActive}
          reducedMotion={reducedMotion}
        />
        <rect x={-42} y={443} width={84} height={7} fill="var(--town-gray-mid)" />
        <rect x={-42} y={434} width={84} height={9} fill="var(--town-ink)" />
        <rect x={-42} y={434} width={84} height={3} fill="var(--town-accent)" />
        <rect
          data-fast-fade="true"
          x={-40}
          y={441.5}
          width={80}
          height={2.2}
          rx={1}
          fill="var(--town-window-core)"
          className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
          style={{ opacity: decorOpacity, transition }}
        />
        <rect x={-26} y={443} width={52} height={BASELINE_Y - 443} fill="var(--town-ink)" />
        <LitWindow
          x={-20}
          y={450}
          width={18}
          height={64}
          isLit={doorLeft.isLit}
          glassOpacity={doorLeft.glassOpacity}
          coreOpacity={doorLeft.coreOpacity}
          reducedMotion={reducedMotion}
        />
        <LitWindow
          x={2}
          y={450}
          width={18}
          height={64}
          isLit={doorRight.isLit}
          glassOpacity={doorRight.glassOpacity}
          coreOpacity={doorRight.coreOpacity}
          reducedMotion={reducedMotion}
        />
      </g>

      {/* Dimmed shade overlay */}
      <rect
        data-fast-fade="true"
        data-dim-shade="true"
        x={-104}
        y={194}
        width={208}
        height={BASELINE_Y - 194}
        fill="var(--town-ink)"
        style={{
          opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0,
          transition,
          pointerEvents: "none",
        }}
      />

      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="front"
      />
    </g>
  );
}

export function UplogCafe({
  project,
  isLit = false,
  state,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
}: ProjectBuildingComponentProps) {
  const resolvedState: BuildingGlowState = state ?? (isLit ? "active" : "idle");
  const isActive = resolvedState === "active";
  const isDimmed = resolvedState === "dimmed";
  const intensity = buildingIntensity(resolvedState, timeOfDay);
  const decorOpacity = getDecorLightOpacity(resolvedState, timeOfDay);
  const doorWarmOpacity = getDoorWarmOpacity(resolvedState, timeOfDay);
  const doorOffset =
    (project.building.doorX ?? project.building.x) - project.building.x;
  const glowSpec = getUplogGlowSpec(doorOffset);
  const transition = reducedMotion ? "none" : FAST_FADE_TRANSITION;

  const cafeAwning = Array.from({ length: 8 }, (_, idx) => {
    const sx = -100 + idx * 25;
    const isMustard = idx % 2 === 0;
    return (
      <g key={idx}>
        <polygon
          points={`${sx + 4},396 ${sx + 29},396 ${sx + 25},418 ${sx},418`}
          fill={isMustard ? "var(--town-mustard)" : "var(--town-cream)"}
        />
        <rect
          x={sx}
          y={418}
          width={25}
          height={6}
          rx={1.5}
          fill={isMustard ? "var(--town-mustard-shadow)" : "var(--town-gray-light)"}
        />
      </g>
    );
  });

  // Cozy hanging patio string lights along two gentle festoon arcs under the awning
  const patioBulbs = [
    { x: -84, y: 427 },
    { x: -62, y: 430 },
    { x: -38, y: 430 },
    { x: -16, y: 427 },
    { x: 16, y: 427 },
    { x: 38, y: 430 },
    { x: 62, y: 430 },
    { x: 84, y: 427 },
  ];

  const atticLight = getWindowLighting(project.id, "attic", resolvedState, timeOfDay);
  const archLeft = getWindowLighting(project.id, "arch-left", resolvedState, timeOfDay);
  const archRight = getWindowLighting(project.id, "arch-right", resolvedState, timeOfDay);
  const displayLeft = getWindowLighting(project.id, "display-left", resolvedState, timeOfDay);
  const displayRight = getWindowLighting(project.id, "display-right", resolvedState, timeOfDay);
  const doorGlass = getWindowLighting(project.id, "door", resolvedState, timeOfDay);
  const archLights = [archLeft, archRight];

  return (
    <g data-building="uplog-cafe">
      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="back"
      />

      {/* Chimney */}
      <rect x={-72} y={236} width={22} height={42} fill="var(--town-terracotta)" />
      <rect x={-58} y={236} width={8} height={42} fill="var(--town-terracotta-shadow)" />
      <rect x={-75} y={231} width={28} height={6} fill="var(--town-ink)" />

      {/* Subtle gentle rising steam wisps */}
      <g data-prop="cafe-steam">
        {reducedMotion ? (
          <g opacity={0.25}>
            <circle cx={-61} cy={220} r={5} fill="var(--town-gray-mid)" />
            <circle cx={-56} cy={207} r={6.5} fill="var(--town-gray-light)" />
          </g>
        ) : (
          <motion.g variants={cafeSteamVariants} initial="hidden" animate="visible">
            <circle cx={-61} cy={220} r={5.5} fill="var(--town-gray-mid)" />
            <circle cx={-56} cy={206} r={7} fill="var(--town-gray-light)" />
            <circle cx={-62} cy={193} r={5} fill="var(--town-gray-mid)" />
          </motion.g>
        )}
      </g>

      {/* Two-tone pitched roof */}
      <polygon points="-106,294 0,244 106,294" fill="var(--town-ink)" />
      <polygon points="0,244 106,294 0,294" fill="var(--town-roof-ink)" />
      <LitWindow
        x={-11}
        y={263}
        width={22}
        height={22}
        rx={11}
        isLit={atticLight.isLit}
        glassOpacity={atticLight.glassOpacity}
        coreOpacity={atticLight.coreOpacity}
        reducedMotion={reducedMotion}
      />

      {/* Main sage cafe facade + cel shadow right side */}
      <rect x={-98} y={294} width={196} height={BASELINE_Y - 294} fill="var(--town-sage)" />
      <rect x={56} y={294} width={42} height={BASELINE_Y - 294} fill="var(--town-sage-shadow)" />

      {/* Roof underside cel shadow */}
      <rect x={-98} y={294} width={196} height={6} fill="var(--town-deep-sage-shadow)" />

      {/* Lower cream wainscoting */}
      <rect x={-98} y={416} width={196} height={BASELINE_Y - 416} fill="var(--town-cream)" />
      <rect x={56} y={416} width={42} height={BASELINE_Y - 416} fill="var(--town-gray-light)" />

      {/* Upper arched windows + potted window ledges */}
      {[-74, 46].map((wx, idx) => {
        const light = archLights[idx];
        return (
          <g key={wx}>
            <LitWindowPath
              d={`M${wx},346 L${wx},320 A14,14 0 0,1 ${wx + 28},320 L${wx + 28},346 Z`}
              isLit={light.isLit}
              glassOpacity={light.glassOpacity}
              coreOpacity={light.coreOpacity}
              reducedMotion={reducedMotion}
            />
            <rect x={wx - 2} y={346} width={32} height={5} fill="var(--town-ink)" />
            <rect x={wx + 2} y={340} width={24} height={6} fill="var(--town-terracotta)" />
            <circle cx={wx + 9} cy={338} r={3.5} fill="var(--town-deep-sage)" />
            <circle cx={wx + 19} cy={338} r={3.5} fill="var(--town-mustard)" />
          </g>
        );
      })}

      {/* Open-book facade sign */}
      <g data-prop="open-book-sign">
        <rect x={-30} y={328} width={60} height={32} rx={2} fill="var(--town-ink)" />
        <polygon points="-26,332 -2,335 -2,356 -26,354" fill="var(--town-cream)" />
        <polygon points="2,335 26,332 26,354 2,356" fill="var(--town-gray-light)" />
        <rect x={-21} y={339} width={14} height={2.5} fill="var(--town-gray-dark)" />
        <rect x={-21} y={345} width={12} height={2.5} fill="var(--town-gray-dark)" />
        <rect x={7} y={339} width={14} height={2.5} fill="var(--town-gray-dark)" />
        <rect x={7} y={345} width={11} height={2.5} fill="var(--town-gray-dark)" />
        <polygon points="11,354 17,354 17,364 14,361 11,364" fill="var(--town-accent)" />

        <BuildingSign
          y={368}
          width={106}
          height={24}
          label={project.name}
          state={resolvedState}
          timeOfDay={timeOfDay}
          reducedMotion={reducedMotion}
        />
      </g>

      {/* Mustard cafe awning + cel shadow underneath */}
      <rect x={-98} y={422} width={196} height={8} fill="var(--town-gray-mid)" />
      {cafeAwning}

      {/* Cafe display windows */}
      <LitWindow
        x={-84}
        y={434}
        width={52}
        height={48}
        rx={2}
        isLit={displayLeft.isLit}
        glassOpacity={displayLeft.glassOpacity}
        coreOpacity={displayLeft.coreOpacity}
        reducedMotion={reducedMotion}
      />
      <LitWindow
        x={32}
        y={434}
        width={52}
        height={48}
        rx={2}
        isLit={displayRight.isLit}
        glassOpacity={displayRight.glassOpacity}
        coreOpacity={displayRight.coreOpacity}
        reducedMotion={reducedMotion}
      />

      {/* Cafe door + warm door light */}
      <g transform={`translate(${doorOffset}, 0)`}>
        <DoorWarmLight
          topY={436}
          width={40}
          opacity={doorWarmOpacity}
          isActive={isActive}
          reducedMotion={reducedMotion}
        />
        <rect x={-20} y={436} width={40} height={BASELINE_Y - 436} fill="var(--town-ink)" />
        <LitWindow
          x={-14}
          y={442}
          width={28}
          height={42}
          rx={1}
          isLit={doorGlass.isLit}
          glassOpacity={doorGlass.glassOpacity}
          coreOpacity={doorGlass.coreOpacity}
          reducedMotion={reducedMotion}
        />
        <rect x={9} y={488} width={3} height={10} fill="var(--town-accent)" />
      </g>

      {/* Cozy hanging patio string lights with glowing bulbs */}
      <g
        data-prop="cafe-patio-string-lights"
        className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
      >
        <path
          d="M -98 424 Q -50 434 0 424 Q 50 434 98 424"
          stroke="var(--town-ink)"
          strokeWidth={1.3}
          fill="none"
          opacity={0.7}
        />
        {patioBulbs.map((bulb) => (
          <g key={bulb.x}>
            <circle
              data-fast-fade="true"
              cx={bulb.x}
              cy={bulb.y + 2}
              r={6}
              fill="var(--town-glow-active)"
              style={{ opacity: decorOpacity * 0.45, transition }}
            />
            <circle
              data-fast-fade="true"
              cx={bulb.x}
              cy={bulb.y + 2}
              r={2.5}
              fill={decorOpacity > 0 ? "var(--town-window-core)" : "var(--town-cream)"}
              style={{
                opacity: decorOpacity > 0 ? Math.max(0.6, decorOpacity) : 0.75,
                transition: `${WINDOW_FILL_TRANSITION}, ${transition}`,
              }}
            />
          </g>
        ))}
      </g>

      {/* Cozy bistro table & A-frame board at pavement */}
      <g data-prop="cafe-patio">
        <rect x={-80} y={492} width={28} height={4} fill="var(--town-ink)" />
        <rect x={-68} y={496} width={4} height={24} fill="var(--town-ink)" />
        <rect x={-76} y={516} width={20} height={4} fill="var(--town-ink)" />
        <rect x={-90} y={498} width={8} height={22} fill="var(--town-terracotta)" />
        <rect x={-50} y={498} width={8} height={22} fill="var(--town-terracotta)" />
        <polygon points="56,488 70,488 74,520 52,520" fill="var(--town-ink)" />
        <rect x={57} y={494} width={12} height={14} fill="var(--town-cream)" />
        <rect x={59} y={497} width={8} height={3} fill="var(--town-accent)" />
      </g>

      {/* Dimmed shade overlay */}
      <polygon
        data-fast-fade="true"
        data-dim-shade="true"
        points="-106,294 0,244 106,294"
        fill="var(--town-ink)"
        style={{
          opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0,
          transition,
          pointerEvents: "none",
        }}
      />
      <rect
        data-fast-fade="true"
        data-dim-shade="true"
        x={-98}
        y={294}
        width={196}
        height={BASELINE_Y - 294}
        fill="var(--town-ink)"
        style={{
          opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0,
          transition,
          pointerEvents: "none",
        }}
      />

      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="front"
      />
    </g>
  );
}

export function OmniStoreWarehouse({
  project,
  isLit = false,
  state,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
}: ProjectBuildingComponentProps) {
  const resolvedState: BuildingGlowState = state ?? (isLit ? "active" : "idle");
  const isActive = resolvedState === "active";
  const isDimmed = resolvedState === "dimmed";
  const intensity = buildingIntensity(resolvedState, timeOfDay);
  const decorOpacity = getDecorLightOpacity(resolvedState, timeOfDay);
  const doorWarmOpacity = getDoorWarmOpacity(resolvedState, timeOfDay);
  const doorOffset =
    (project.building.doorX ?? project.building.x) - project.building.x;
  const glowSpec = getOmniStoreGlowSpec(doorOffset);
  const transition = reducedMotion ? "none" : FAST_FADE_TRANSITION;

  const skylights = [-110, -32, 46];
  const clerestoryXs = [-98, -46, 6, 58];
  const rollerGlass = getWindowLighting(
    project.id,
    "roller-glass",
    resolvedState,
    timeOfDay,
  );

  return (
    <g data-building="omnistore-warehouse">
      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="back"
      />

      {/* Rooftop solar panels on sawtooth slopes */}
      <polygon
        points="-118,298 -118,256 -40,298 -40,256 38,298 38,256 118,298"
        fill="var(--town-ink)"
      />
      <polygon points="-92,268 -52,289 -56,294 -96,273" fill="var(--town-dusty-blue)" />
      <polygon points="-14,268 26,289 22,294 -18,273" fill="var(--town-dusty-blue)" />
      <polygon points="64,268 104,289 100,294 60,273" fill="var(--town-dusty-blue)" />

      {/* Skylight strips in sawtooth */}
      {skylights.map((sx, idx) => {
        const light = getWindowLighting(
          project.id,
          `skylight-${idx}`,
          resolvedState,
          timeOfDay,
        );
        return (
          <LitWindow
            key={sx}
            x={sx}
            y={272}
            width={18}
            height={18}
            isLit={light.isLit}
            glassOpacity={light.glassOpacity}
            coreOpacity={light.coreOpacity}
            reducedMotion={reducedMotion}
          />
        );
      })}

      {/* Main warehouse body + cel shadow right face */}
      <rect x={-118} y={298} width={236} height={BASELINE_Y - 298} fill="var(--town-gray-mid)" />
      <rect x={68} y={298} width={50} height={BASELINE_Y - 298} fill="var(--town-gray-dark)" />

      {/* Upper fascia band */}
      <rect x={-118} y={298} width={236} height={48} fill="var(--town-cream)" />
      <rect x={68} y={298} width={50} height={48} fill="var(--town-gray-light)" />
      <rect x={-118} y={344} width={236} height={5} fill="var(--town-gray-dark)" />

      {/* Structural ribs */}
      {[-112, -62, 58, 108].map((rx) => (
        <rect
          key={rx}
          x={rx}
          y={346}
          width={6}
          height={BASELINE_Y - 346}
          fill="var(--town-ink)"
          opacity={0.18}
        />
      ))}

      <BuildingSign
        y={310}
        width={136}
        height={24}
        label={project.name}
        state={resolvedState}
        timeOfDay={timeOfDay}
        reducedMotion={reducedMotion}
      />

      {/* Clerestory warehouse windows */}
      {clerestoryXs.map((wx, idx) => {
        const light = getWindowLighting(
          project.id,
          `clerestory-${idx}`,
          resolvedState,
          timeOfDay,
        );
        return (
          <LitWindow
            key={wx}
            x={wx}
            y={356}
            width={40}
            height={22}
            rx={1}
            isLit={light.isLit}
            glassOpacity={light.glassOpacity}
            coreOpacity={light.coreOpacity}
            reducedMotion={reducedMotion}
          />
        );
      })}

      {/* Wide segmented roller door + loading door light bar / sconce bulbs + warm door light */}
      <g transform={`translate(${doorOffset}, 0)`} data-prop="roller-door">
        <DoorWarmLight
          topY={407}
          width={108}
          opacity={doorWarmOpacity}
          isActive={isActive}
          reducedMotion={reducedMotion}
        />

        {/* Loading door light bar & flanking sconce bulbs */}
        <g
          data-prop="warehouse-loading-lights"
          className={!reducedMotion && isActive ? "town-glow-pulse" : undefined}
        >
          <rect x={-52} y={393} width={104} height={5} rx={1.5} fill="var(--town-ink)" />
          <rect
            data-fast-fade="true"
            x={-54}
            y={390}
            width={108}
            height={11}
            rx={3}
            fill="var(--town-glow-active)"
            style={{ opacity: decorOpacity * 0.42, transition }}
          />
          <rect
            data-fast-fade="true"
            x={-48}
            y={394.5}
            width={96}
            height={2.5}
            rx={1}
            fill={decorOpacity > 0 ? "var(--town-window-core)" : "var(--town-gray-light)"}
            style={{
              opacity: decorOpacity > 0 ? decorOpacity : 0.7,
              transition: `${WINDOW_FILL_TRANSITION}, ${transition}`,
            }}
          />

          {[-59, 59].map((sx) => (
            <g key={sx}>
              <rect x={sx - 3} y={400} width={6} height={4} rx={1} fill="var(--town-ink)" />
              <circle
                data-fast-fade="true"
                cx={sx}
                cy={407}
                r={6.5}
                fill="var(--town-glow-active)"
                style={{ opacity: decorOpacity * 0.45, transition }}
              />
              <circle
                data-fast-fade="true"
                cx={sx}
                cy={407}
                r={2.8}
                fill={decorOpacity > 0 ? "var(--town-window-core)" : "var(--town-cream)"}
                style={{
                  opacity: decorOpacity > 0 ? Math.max(0.6, decorOpacity) : 0.75,
                  transition: `${WINDOW_FILL_TRANSITION}, ${transition}`,
                }}
              />
            </g>
          ))}
        </g>

        <rect x={-54} y={400} width={108} height={7} fill="var(--town-accent)" />
        <rect x={-54} y={407} width={108} height={BASELINE_Y - 407} fill="var(--town-ink)" />
        {[411, 424, 437, 450, 463, 476].map((sy, idx) => (
          <rect
            key={sy}
            x={-48}
            y={sy}
            width={96}
            height={10}
            fill={idx % 2 === 0 ? "var(--town-gray-light)" : "var(--town-gray-mid)"}
          />
        ))}
        <LitWindow
          x={-48}
          y={489}
          width={96}
          height={31}
          isLit={rollerGlass.isLit}
          glassOpacity={rollerGlass.glassOpacity}
          coreOpacity={rollerGlass.coreOpacity}
          reducedMotion={reducedMotion}
        />
        <rect x={-16} y={482} width={32} height={3} fill="var(--town-accent)" />
      </g>

      {/* Geometric locker bays beside roller door (right) */}
      <g data-prop="locker-bays">
        <rect x={66} y={414} width={42} height={BASELINE_Y - 414} fill="var(--town-ink)" opacity={0.22} />
        {[418, 443, 468, 493].map((ly, rowIdx) =>
          [70, 88].map((lx, colIdx) => (
            <g key={`${lx}-${ly}`}>
              <rect
                x={lx}
                y={ly}
                width={15}
                height={21}
                fill={(rowIdx + colIdx) % 2 === 0 ? "var(--town-cream)" : "var(--town-dusty-blue)"}
              />
              <rect x={lx + 3} y={ly + 4} width={9} height={2} fill="var(--town-ink)" />
              <circle
                cx={lx + 11}
                cy={ly + 14}
                r={1.8}
                fill={rowIdx === 1 && colIdx === 0 ? "var(--town-accent)" : "var(--town-ink)"}
              />
            </g>
          )),
        )}
      </g>

      {/* Storage crates beside roller door (left) */}
      <g data-prop="warehouse-crates">
        <rect x={-106} y={486} width={38} height={34} fill="var(--town-mustard)" />
        <rect x={-80} y={486} width={12} height={34} fill="var(--town-mustard-shadow)" />
        <rect x={-100} y={464} width={28} height={22} fill="var(--town-cream)" />
        <rect x={-96} y={470} width={12} height={4} fill="var(--town-accent)" />
      </g>

      {/* Dimmed shade overlay */}
      <polygon
        data-fast-fade="true"
        data-dim-shade="true"
        points="-118,298 -118,256 -40,298 -40,256 38,298 38,256 118,298"
        fill="var(--town-ink)"
        style={{
          opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0,
          transition,
          pointerEvents: "none",
        }}
      />
      <rect
        data-fast-fade="true"
        data-dim-shade="true"
        x={-118}
        y={298}
        width={236}
        height={BASELINE_Y - 298}
        fill="var(--town-ink)"
        style={{
          opacity: isDimmed ? "var(--town-dimmed-shade-opacity, 0.14)" : 0,
          transition,
          pointerEvents: "none",
        }}
      />

      <BuildingGlow
        x={glowSpec.x}
        y={glowSpec.y}
        w={glowSpec.w}
        h={glowSpec.h}
        doorX={glowSpec.doorX}
        intensity={intensity}
        color="var(--town-glow-active)"
        windows={glowSpec.windows}
        reducedMotion={reducedMotion}
        layer="front"
      />
    </g>
  );
}

export function renderProjectBuilding(
  project: Project,
  state: BuildingGlowState,
  timeOfDay: TimeOfDay,
  reducedMotion: boolean,
): ReactNode {
  switch (project.building.type) {
    case "shop":
      return (
        <GrabItShop
          project={project}
          state={state}
          timeOfDay={timeOfDay}
          reducedMotion={reducedMotion}
        />
      );
    case "office":
      return (
        <GstOffice
          project={project}
          state={state}
          timeOfDay={timeOfDay}
          reducedMotion={reducedMotion}
        />
      );
    case "cafe":
      return (
        <UplogCafe
          project={project}
          state={state}
          timeOfDay={timeOfDay}
          reducedMotion={reducedMotion}
        />
      );
    case "warehouse":
      return (
        <OmniStoreWarehouse
          project={project}
          state={state}
          timeOfDay={timeOfDay}
          reducedMotion={reducedMotion}
        />
      );
  }
}

export function TownBuildings({
  projects,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  buildingStates,
  litProjectId = null,
  reducedMotion = false,
}: TownBuildingsProps) {
  const renderBuildings = () =>
    projects.map((project, index) => {
      const state = resolveProjectState(project.id, buildingStates, litProjectId);
      const buildingNode = renderProjectBuilding(
        project,
        state,
        timeOfDay,
        reducedMotion,
      );

      return (
        <g
          key={project.id}
          data-building-id={project.id}
          data-state={state}
          transform={`translate(${project.building.x}, 0)`}
        >
          {reducedMotion ? (
            <g>{buildingNode}</g>
          ) : (
            <motion.g
              variants={buildingRiseVariants}
              custom={{ index, reducedMotion }}
            >
              {buildingNode}
            </motion.g>
          )}
        </g>
      );
    });

  if (reducedMotion) {
    return <g data-layer="project-buildings">{renderBuildings()}</g>;
  }

  return (
    <motion.g
      data-layer="project-buildings"
      variants={townContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={WORK_VIEWPORT}
    >
      {renderBuildings()}
    </motion.g>
  );
}

export default TownBuildings;
