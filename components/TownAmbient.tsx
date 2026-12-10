"use client";

import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SCENE_VIEWBOX } from "@/data/projects";
import { DEFAULT_TIME_OF_DAY, type TimeOfDay } from "@/lib/timeOfDay";
import {
  cafeSteamVariants,
  fireflyVariants,
  starTwinkleVariants,
  tvFlickerVariants,
} from "@/lib/workMotion";

export interface TownAmbientProps {
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
}

interface TwinkleStarSpec {
  id: string;
  cx: number;
  cy: number;
  r: number;
  duration: number;
  delay: number;
}

interface FireflySpec {
  id: string;
  x: number;
  y: number;
  coreR: number;
  ringR: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
}

interface SteamPuffSpec {
  id: string;
  cx: number;
  cy: number;
  r: number;
  fill: string;
}

const VIEWBOX = `0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`;

const MID_PARALLAX_STYLE: CSSProperties = {
  transform:
    "translate3d(var(--scene-mid-x, 0px), var(--scene-mid-y, 0px), 0)",
};

const TWINKLE_STARS: readonly TwinkleStarSpec[] = [
  { id: "twinkle-1", cx: 265, cy: 48, r: 1.6, duration: 3.4, delay: 0.2 },
  { id: "twinkle-2", cx: 675, cy: 44, r: 1.9, duration: 4.1, delay: 1.1 },
  { id: "twinkle-3", cx: 965, cy: 56, r: 1.5, duration: 3.7, delay: 0.7 },
  { id: "twinkle-4", cx: 1285, cy: 42, r: 1.8, duration: 4.6, delay: 1.8 },
];

// Matches TownMid upper filler building 2, row 1, col 0 (`filler-2-1-0`)
const TV_WINDOW_RECT = {
  x: 731.33,
  y: 381,
  width: 16,
  height: 22,
  rx: 1,
} as const;

// Warm evening steam puffs rising gently above Uplog cafe (x ~ 1030, y ~ 360..410)
const CAFE_STEAM_PUFFS: readonly SteamPuffSpec[] = [
  {
    id: "steam-1",
    cx: 1028,
    cy: 402,
    r: 4.5,
    fill: "var(--town-window-core, #FFE9B0)",
  },
  {
    id: "steam-2",
    cx: 1033,
    cy: 392,
    r: 5.5,
    fill: "var(--town-cream, #FBE4D1)",
  },
  {
    id: "steam-3",
    cx: 1027,
    cy: 382,
    r: 4.0,
    fill: "var(--town-lamp-glow, #FFD38A)",
  },
];

// 9 fireflies clustered near town trees (2-3px core dots with subtle outer ring)
const FIREFLIES: readonly FireflySpec[] = [
  {
    id: "ff-1",
    x: 115,
    y: 448,
    coreR: 1.35,
    ringR: 4.8,
    driftX: 9,
    driftY: 11,
    duration: 7.4,
    delay: 0.1,
  },
  {
    id: "ff-2",
    x: 375,
    y: 462,
    coreR: 1.25,
    ringR: 4.4,
    driftX: -8,
    driftY: 10,
    duration: 8.2,
    delay: 0.9,
  },
  {
    id: "ff-3",
    x: 470,
    y: 428,
    coreR: 1.45,
    ringR: 5.2,
    driftX: 11,
    driftY: 13,
    duration: 6.9,
    delay: 1.6,
  },
  {
    id: "ff-4",
    x: 745,
    y: 444,
    coreR: 1.35,
    ringR: 4.8,
    driftX: -10,
    driftY: 12,
    duration: 8.6,
    delay: 0.5,
  },
  {
    id: "ff-5",
    x: 865,
    y: 468,
    coreR: 1.25,
    ringR: 4.4,
    driftX: 8,
    driftY: 9,
    duration: 7.8,
    delay: 2.1,
  },
  {
    id: "ff-6",
    x: 1130,
    y: 438,
    coreR: 1.5,
    ringR: 5.4,
    driftX: -11,
    driftY: 13,
    duration: 9.1,
    delay: 1.2,
  },
  {
    id: "ff-7",
    x: 1205,
    y: 424,
    coreR: 1.3,
    ringR: 4.6,
    driftX: 9,
    driftY: 10,
    duration: 7.3,
    delay: 2.6,
  },
  {
    id: "ff-8",
    x: 1265,
    y: 472,
    coreR: 1.35,
    ringR: 4.8,
    driftX: -9,
    driftY: 11,
    duration: 8.4,
    delay: 0.4,
  },
  {
    id: "ff-9",
    x: 1480,
    y: 442,
    coreR: 1.45,
    ringR: 5.2,
    driftX: 10,
    driftY: 12,
    duration: 7.6,
    delay: 1.9,
  },
];

export function TownAmbient({
  timeOfDay = DEFAULT_TIME_OF_DAY,
  reducedMotion = false,
}: TownAmbientProps) {
  const osReducedMotion = useReducedMotion();
  const isReduced = Boolean(reducedMotion || osReducedMotion);

  if (timeOfDay !== "evening" || isReduced) {
    return null;
  }

  return (
    <>
      {/* Upper sky star twinkle (z-[1], aligned with TownFar celestial layer) */}
      <div
        data-layer="town-ambient-stars"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-hidden"
      >
        <svg
          viewBox={VIEWBOX}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <g data-prop="ambient-star-twinkle">
            {TWINKLE_STARS.map((star, index) => (
              <motion.g
                key={star.id}
                variants={starTwinkleVariants}
                initial="hidden"
                animate="visible"
                custom={{
                  index,
                  minOpacity: 0.3,
                  maxOpacity: 1,
                  duration: star.duration,
                  delay: star.delay,
                }}
              >
                <circle
                  data-fast-fade="true"
                  cx={star.cx}
                  cy={star.cy}
                  r={star.r}
                  fill="var(--town-star-fill, #FFF3D6)"
                />
                <path
                  data-fast-fade="true"
                  d={`M ${star.cx - star.r * 2.2} ${star.cy} L ${star.cx + star.r * 2.2} ${star.cy} M ${star.cx} ${star.cy - star.r * 2.2} L ${star.cx} ${star.cy + star.r * 2.2}`}
                  stroke="var(--town-star-fill, #FFF3D6)"
                  strokeWidth={0.85}
                  strokeLinecap="round"
                  opacity={0.7}
                />
              </motion.g>
            ))}
          </g>
        </svg>
      </div>

      {/* Mid-layer evening ambient: TV window flicker + warm cafe steam (z-[6], tracks mid parallax) */}
      <div
        data-layer="town-ambient-mid"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] h-full w-full overflow-hidden"
        style={MID_PARALLAX_STYLE}
      >
        <svg
          viewBox={VIEWBOX}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Subtle bluish TV flicker overlay on one upper filler-building window */}
          <motion.g
            data-prop="ambient-tv-flicker"
            variants={tvFlickerVariants}
            initial="hidden"
            animate="visible"
            custom={0}
          >
            <rect
              data-fast-fade="true"
              x={TV_WINDOW_RECT.x}
              y={TV_WINDOW_RECT.y}
              width={TV_WINDOW_RECT.width}
              height={TV_WINDOW_RECT.height}
              rx={TV_WINDOW_RECT.rx}
              fill="var(--town-window-tv, #8FB4FF)"
              opacity={0.65}
            />
            <rect
              data-fast-fade="true"
              x={TV_WINDOW_RECT.x + 2.5}
              y={TV_WINDOW_RECT.y + 3}
              width={TV_WINDOW_RECT.width - 5}
              height={TV_WINDOW_RECT.height - 6}
              rx={0.5}
              fill="#CFE0FF"
              opacity={0.75}
            />
          </motion.g>

          {/* Warm evening cafe steam puffs rising above Uplog cafe */}
          <g data-prop="ambient-cafe-steam">
            {CAFE_STEAM_PUFFS.map((puff, index) => (
              <motion.g
                key={puff.id}
                variants={cafeSteamVariants}
                initial="hidden"
                animate="visible"
                custom={{ index, warm: true }}
              >
                <circle
                  data-fast-fade="true"
                  cx={puff.cx}
                  cy={puff.cy}
                  r={puff.r}
                  fill={puff.fill}
                />
              </motion.g>
            ))}
          </g>
        </svg>
      </div>

      {/* Foreground-ambient fireflies near trees (z-[22], above students z 10..20) */}
      <div
        data-layer="town-ambient-fireflies"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[22] h-full w-full overflow-hidden"
      >
        <svg
          viewBox={VIEWBOX}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <g data-prop="ambient-fireflies">
            {FIREFLIES.map((ff, index) => (
              <motion.g
                key={ff.id}
                variants={fireflyVariants}
                initial="hidden"
                animate="visible"
                custom={{
                  index,
                  driftX: ff.driftX,
                  driftY: ff.driftY,
                  duration: ff.duration,
                  delay: ff.delay,
                }}
              >
                <circle
                  data-fast-fade="true"
                  cx={ff.x}
                  cy={ff.y}
                  r={ff.ringR}
                  fill="var(--town-lamp-glow, #FFD38A)"
                  opacity={0.26}
                />
                <circle
                  data-fast-fade="true"
                  cx={ff.x}
                  cy={ff.y}
                  r={ff.coreR}
                  fill="var(--town-lamp-glow, #FFD38A)"
                />
              </motion.g>
            ))}
          </g>
        </svg>
      </div>
    </>
  );
}

export default TownAmbient;
