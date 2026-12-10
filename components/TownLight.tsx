"use client";

import type { CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { SCENE_VIEWBOX } from "@/data/projects";
import { DEFAULT_TIME_OF_DAY, type TimeOfDay } from "@/lib/timeOfDay";

export interface TownLightProps {
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
}

const BASELINE_Y = 520;
const THEME_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const THEME_DURATION_MS = 900;

interface BuildingShadowSpec {
  id: string;
  x: number;
  width: number;
  depth: number;
}

const BUILDING_SHADOWS: readonly BuildingShadowSpec[] = [
  { id: "filler-left", x: 22, width: 98, depth: 36 },
  { id: "grabit", x: 134, width: 192, depth: 42 },
  { id: "clock-tower", x: 384, width: 58, depth: 44 },
  { id: "gst-office", x: 496, width: 208, depth: 48 },
  { id: "uplog", x: 882, width: 196, depth: 42 },
  { id: "omnistore", x: 1232, width: 236, depth: 46 },
] as const;

interface ShaftSpec {
  id: string;
  points: string;
  opacityScale: number;
}

const DAY_SHAFTS: readonly ShaftSpec[] = [
  { id: "day-1", points: "-80,0 260,0 640,520 320,520", opacityScale: 1 },
  { id: "day-2", points: "360,0 620,0 1010,520 760,520", opacityScale: 0.92 },
  { id: "day-3", points: "840,0 1120,0 1490,520 1230,520", opacityScale: 0.84 },
] as const;

const EVENING_SHAFTS: readonly ShaftSpec[] = [
  { id: "eve-1", points: "-80,36 220,0 1160,520 720,520", opacityScale: 1 },
  { id: "eve-2", points: "-80,150 -80,275 960,625 540,625", opacityScale: 0.95 },
  { id: "eve-3", points: "160,0 480,0 1660,565 1260,565", opacityScale: 0.85 },
] as const;

interface VignetteStripSpec {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  opacityScale: number;
}

const VIGNETTE_STRIPS: readonly VignetteStripSpec[] = [
  { id: "left-outer", x: 0, y: 0, width: 24, height: SCENE_VIEWBOX.height, opacityScale: 1 },
  { id: "left-inner", x: 24, y: 0, width: 28, height: SCENE_VIEWBOX.height, opacityScale: 0.45 },
  {
    id: "right-outer",
    x: SCENE_VIEWBOX.width - 24,
    y: 0,
    width: 24,
    height: SCENE_VIEWBOX.height,
    opacityScale: 1,
  },
  {
    id: "right-inner",
    x: SCENE_VIEWBOX.width - 52,
    y: 0,
    width: 28,
    height: SCENE_VIEWBOX.height,
    opacityScale: 0.45,
  },
  { id: "top-outer", x: 0, y: 0, width: SCENE_VIEWBOX.width, height: 20, opacityScale: 0.7 },
  { id: "top-inner", x: 0, y: 20, width: SCENE_VIEWBOX.width, height: 20, opacityScale: 0.35 },
  {
    id: "bottom-outer",
    x: 0,
    y: SCENE_VIEWBOX.height - 16,
    width: SCENE_VIEWBOX.width,
    height: 16,
    opacityScale: 0.55,
  },
  {
    id: "bottom-inner",
    x: 0,
    y: SCENE_VIEWBOX.height - 32,
    width: SCENE_VIEWBOX.width,
    height: 16,
    opacityScale: 0.25,
  },
] as const;

export function TownLight({
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
}: TownLightProps) {
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotion || Boolean(prefersReducedMotion);
  const isEvening = timeOfDay === "evening";

  const shadowGroupStyle: CSSProperties = {
    transform: isEvening ? "skewX(67deg) scaleY(1.58)" : "skewX(49deg) scaleY(1)",
    transformOrigin: "0px 0px",
    transition: isReducedMotion
      ? "none"
      : `transform ${THEME_DURATION_MS}ms ${THEME_EASE}`,
  };

  const shaftGroupTransition = isReducedMotion
    ? "opacity 200ms linear"
    : `opacity ${THEME_DURATION_MS}ms ${THEME_EASE}`;

  return (
    <>
      {/* Layer 1: Building ground cast shadows (z-[8], below characters z 10..20) */}
      <div
        data-layer="town-light-shadows"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[8] h-full w-full overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <g transform={`translate(0, ${BASELINE_Y})`}>
            <g style={shadowGroupStyle}>
              {BUILDING_SHADOWS.map((shadow) => (
                <rect
                  key={shadow.id}
                  data-shadow={shadow.id}
                  x={shadow.x}
                  y={0}
                  width={shadow.width}
                  height={shadow.depth}
                  fill="var(--town-shadow-color)"
                  style={{ opacity: "var(--town-ground-shadow-opacity)" }}
                />
              ))}
            </g>
          </g>
        </svg>
      </div>

      {/* Layer 2: Sun shafts, multiply dusk tint & stepped edge vignette (z-[22], above characters, below foreground & cards) */}
      <div
        data-layer="town-light-overlay"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[22] h-full w-full overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Upper-left sunlight shafts (Day) */}
          <g
            data-shafts="day"
            style={{
              opacity: isEvening ? 0 : 1,
              transition: shaftGroupTransition,
            }}
          >
            {DAY_SHAFTS.map((shaft) => (
              <polygon
                key={shaft.id}
                points={shaft.points}
                fill="var(--town-shaft-fill)"
                style={{
                  opacity: `calc(var(--town-shaft-opacity) * ${shaft.opacityScale})`,
                }}
              />
            ))}
          </g>

          {/* Low-sun shafts sweeping from the left (Evening) */}
          <g
            data-shafts="evening"
            style={{
              opacity: isEvening ? 1 : 0,
              transition: shaftGroupTransition,
            }}
          >
            {EVENING_SHAFTS.map((shaft) => (
              <polygon
                key={shaft.id}
                points={shaft.points}
                fill="var(--town-shaft-fill)"
                style={{
                  opacity: `calc(var(--town-shaft-opacity) * ${shaft.opacityScale})`,
                }}
              />
            ))}
          </g>

          {/* Full-scene dusk tint overlay */}
          <rect
            data-layer="dusk-tint"
            x={0}
            y={0}
            width={SCENE_VIEWBOX.width}
            height={SCENE_VIEWBOX.height}
            fill="var(--town-dusk-overlay)"
            style={{
              opacity: "var(--town-dusk-opacity)",
              mixBlendMode: "multiply",
            }}
          />

          {/* Stepped flat edge vignette strips */}
          <g data-layer="edge-vignette">
            {VIGNETTE_STRIPS.map((strip) => (
              <rect
                key={strip.id}
                x={strip.x}
                y={strip.y}
                width={strip.width}
                height={strip.height}
                fill="var(--town-vignette-fill)"
                style={{
                  opacity: `calc(var(--town-vignette-opacity) * ${strip.opacityScale})`,
                }}
              />
            ))}
          </g>
        </svg>
      </div>
    </>
  );
}

export default TownLight;
