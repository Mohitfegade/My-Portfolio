"use client";

import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SCENE_VIEWBOX } from "@/data/projects";
import { isSeededWindowLit, type TimeOfDay } from "@/lib/timeOfDay";
import {
  birdPassVariants,
  cloudFadeVariants,
  getReducedMotionVariants,
  WORK_VIEWPORT,
} from "@/lib/workMotion";

export interface TownFarProps {
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
}

interface SkyBand {
  id: string;
  y: number;
  height: number;
  fill: string;
}

const SKY_BANDS: readonly SkyBand[] = [
  { id: "sky-1", y: 0, height: 82, fill: "var(--town-sky-1)" },
  { id: "sky-2", y: 80, height: 82, fill: "var(--town-sky-2)" },
  { id: "sky-3", y: 160, height: 82, fill: "var(--town-sky-3)" },
  { id: "sky-4", y: 240, height: 84, fill: "var(--town-sky-4)" },
  { id: "sky-5", y: 322, height: 88, fill: "var(--town-sky-5)" },
  { id: "sky-6", y: 408, height: 292, fill: "var(--town-sky-6)" },
];

interface StarSpec {
  id: string;
  cx: number;
  cy: number;
  r: number;
}

const MOON_CENTER = { x: 1410, y: 86 } as const;

function generateSeededStars(count: number): readonly StarSpec[] {
  let state = 0x5f3759df;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const stars: StarSpec[] = [];
  let attempts = 0;

  while (stars.length < count && attempts < count * 4) {
    attempts += 1;
    const cx = Math.round((36 + nextRand() * (SCENE_VIEWBOX.width - 72)) * 10) / 10;
    const cy = Math.round((18 + nextRand() * 228) * 10) / 10;
    const r = Math.round((0.95 + nextRand() * 1.15) * 100) / 100;

    // Keep upper-right crescent moon clear of overlapping star dots.
    const dx = cx - MOON_CENTER.x;
    const dy = cy - MOON_CENTER.y;
    if (dx * dx + dy * dy < 52 * 52) {
      continue;
    }

    stars.push({
      id: `star-${stars.length + 1}`,
      cx,
      cy,
      r,
    });
  }

  return stars;
}

const SEEDED_STARS: readonly StarSpec[] = generateSeededStars(30);

type CloudSpec = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  driftX: number;
  duration: number;
  puffs: ReadonlyArray<{ cx: number; cy: number; r: number }>;
};

const CLOUDS: readonly CloudSpec[] = [
  {
    id: "cloud-1",
    x: 118,
    y: 112,
    width: 174,
    height: 32,
    driftX: 28,
    duration: 64,
    puffs: [
      { cx: 48, cy: 2, r: 22 },
      { cx: 94, cy: -6, r: 28 },
      { cx: 134, cy: 4, r: 19 },
    ],
  },
  {
    id: "cloud-2",
    x: 420,
    y: 68,
    width: 210,
    height: 36,
    driftX: -24,
    duration: 78,
    puffs: [
      { cx: 56, cy: 3, r: 24 },
      { cx: 108, cy: -8, r: 32 },
      { cx: 158, cy: 2, r: 22 },
    ],
  },
  {
    id: "cloud-3",
    x: 750,
    y: 132,
    width: 154,
    height: 28,
    driftX: 22,
    duration: 70,
    puffs: [
      { cx: 44, cy: 2, r: 19 },
      { cx: 82, cy: -5, r: 24 },
      { cx: 116, cy: 5, r: 17 },
    ],
  },
  {
    id: "cloud-4",
    x: 1045,
    y: 84,
    width: 198,
    height: 34,
    driftX: -26,
    duration: 86,
    puffs: [
      { cx: 54, cy: 2, r: 23 },
      { cx: 102, cy: -7, r: 30 },
      { cx: 148, cy: 3, r: 21 },
    ],
  },
  {
    id: "cloud-5",
    x: 1345,
    y: 146,
    width: 168,
    height: 30,
    driftX: 20,
    duration: 68,
    puffs: [
      { cx: 46, cy: 2, r: 20 },
      { cx: 88, cy: -5, r: 26 },
      { cx: 128, cy: 4, r: 18 },
    ],
  },
  {
    id: "cloud-6",
    x: 615,
    y: 196,
    width: 132,
    height: 24,
    driftX: -18,
    duration: 88,
    puffs: [
      { cx: 38, cy: 2, r: 16 },
      { cx: 70, cy: -4, r: 21 },
      { cx: 100, cy: 4, r: 15 },
    ],
  },
];

type DistantBlock = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  roof?: "flat" | "stepped" | "gable" | "shed";
  antenna?: boolean;
};

interface SkylineWindow {
  id: string;
  x: number;
  y: number;
}

const SKYLINE_BASE_Y = 540;

const DISTANT_BACK_ROW: readonly DistantBlock[] = [
  { id: "far-b1", x: -40, y: 396, width: 98, height: SKYLINE_BASE_Y - 396, roof: "flat" },
  { id: "far-b2", x: 52, y: 364, width: 66, height: SKYLINE_BASE_Y - 364, roof: "stepped", antenna: true },
  { id: "far-b3", x: 222, y: 378, width: 92, height: SKYLINE_BASE_Y - 378, roof: "gable" },
  { id: "far-b4", x: 308, y: 340, width: 84, height: SKYLINE_BASE_Y - 340, roof: "flat" },
  { id: "far-b5", x: 386, y: 398, width: 122, height: SKYLINE_BASE_Y - 398, roof: "shed" },
  { id: "far-b6", x: 502, y: 354, width: 96, height: SKYLINE_BASE_Y - 354, roof: "stepped" },
  { id: "far-b7", x: 592, y: 328, width: 94, height: SKYLINE_BASE_Y - 328, roof: "flat", antenna: true },
  { id: "far-b8", x: 680, y: 370, width: 128, height: SKYLINE_BASE_Y - 370, roof: "gable" },
  { id: "far-b9", x: 802, y: 348, width: 106, height: SKYLINE_BASE_Y - 348, roof: "flat" },
  { id: "far-b10", x: 902, y: 388, width: 122, height: SKYLINE_BASE_Y - 388, roof: "stepped" },
  { id: "far-b11", x: 1018, y: 338, width: 94, height: SKYLINE_BASE_Y - 338, roof: "flat", antenna: true },
  { id: "far-b12", x: 1106, y: 366, width: 140, height: SKYLINE_BASE_Y - 366, roof: "gable" },
  { id: "far-b13", x: 1240, y: 332, width: 98, height: SKYLINE_BASE_Y - 332, roof: "stepped" },
  { id: "far-b14", x: 1332, y: 384, width: 128, height: SKYLINE_BASE_Y - 384, roof: "shed" },
  { id: "far-b15", x: 1454, y: 348, width: 112, height: SKYLINE_BASE_Y - 348, roof: "flat" },
  { id: "far-b16", x: 1560, y: 390, width: 100, height: SKYLINE_BASE_Y - 390, roof: "flat" },
];

const DISTANT_FRONT_ROW: readonly DistantBlock[] = [
  { id: "far-f1", x: -24, y: 432, width: 102, height: SKYLINE_BASE_Y - 432, roof: "flat" },
  { id: "far-f2", x: 242, y: 416, width: 104, height: SKYLINE_BASE_Y - 416, roof: "stepped" },
  { id: "far-f3", x: 356, y: 424, width: 106, height: SKYLINE_BASE_Y - 424, roof: "flat" },
  { id: "far-f4", x: 472, y: 392, width: 94, height: SKYLINE_BASE_Y - 392, roof: "gable" },
  { id: "far-f5", x: 576, y: 418, width: 106, height: SKYLINE_BASE_Y - 418, roof: "flat" },
  { id: "far-f6", x: 692, y: 396, width: 104, height: SKYLINE_BASE_Y - 396, roof: "stepped" },
  { id: "far-f7", x: 814, y: 422, width: 124, height: SKYLINE_BASE_Y - 422, roof: "shed" },
  { id: "far-f8", x: 964, y: 384, width: 100, height: SKYLINE_BASE_Y - 384, roof: "flat" },
  { id: "far-f9", x: 1094, y: 414, width: 122, height: SKYLINE_BASE_Y - 414, roof: "gable" },
  { id: "far-f10", x: 1246, y: 394, width: 108, height: SKYLINE_BASE_Y - 394, roof: "flat" },
  { id: "far-f11", x: 1384, y: 420, width: 126, height: SKYLINE_BASE_Y - 420, roof: "stepped" },
  { id: "far-f12", x: 1532, y: 404, width: 124, height: SKYLINE_BASE_Y - 404, roof: "flat" },
];

function buildSkylineWindows(
  blocks: readonly DistantBlock[],
  litRatio: number
): readonly SkylineWindow[] {
  const windows: SkylineWindow[] = [];

  for (const block of blocks) {
    const startX = block.x + 12;
    const endX = block.x + block.width - 12;
    const startY = block.y + 14;
    const endY = Math.min(SKYLINE_BASE_Y - 38, block.y + 92);

    let row = 0;
    for (let y = startY; y <= endY; y += 14) {
      let col = 0;
      for (let x = startX; x <= endX; x += 14) {
        if (isSeededWindowLit(`${block.id}-${row}-${col}`, litRatio)) {
          windows.push({
            id: `${block.id}-w-${row}-${col}`,
            x,
            y,
          });
        }
        col += 1;
      }
      row += 1;
    }
  }

  return windows;
}

const BACK_SKYLINE_WINDOWS = buildSkylineWindows(DISTANT_BACK_ROW, 0.34);
const FRONT_SKYLINE_WINDOWS = buildSkylineWindows(DISTANT_FRONT_ROW, 0.42);

const SUN_OPACITY_STYLE: CSSProperties = {
  opacity: "var(--town-sun-opacity)" as CSSProperties["opacity"],
};

const MOON_OPACITY_STYLE: CSSProperties = {
  opacity: "var(--town-moon-opacity)" as CSSProperties["opacity"],
};

const STAR_OPACITY_STYLE: CSSProperties = {
  opacity: "var(--town-star-opacity)" as CSSProperties["opacity"],
};

const SKYLINE_WINDOW_STYLE: CSSProperties = {
  opacity: "var(--town-skyline-window-opacity)" as CSSProperties["opacity"],
};

function renderSilhouette(block: DistantBlock) {
  const { id, x, y, width, height, roof = "flat", antenna } = block;

  return (
    <g key={id}>
      <rect x={x} y={y} width={width} height={height} />
      {roof === "stepped" && (
        <rect
          x={x + width * 0.2}
          y={y - 16}
          width={width * 0.6}
          height={16}
        />
      )}
      {roof === "gable" && (
        <polygon
          points={`${x},${y} ${x + width * 0.5},${y - 24} ${x + width},${y}`}
        />
      )}
      {roof === "shed" && (
        <polygon
          points={`${x},${y} ${x + width},${y - 18} ${x + width},${y}`}
        />
      )}
      {antenna && (
        <>
          <rect x={x + width * 0.5 - 1.5} y={y - 34} width={3} height={20} />
          <circle cx={x + width * 0.5} cy={y - 35} r={2.5} />
        </>
      )}
    </g>
  );
}

function renderCloudShape(cloud: CloudSpec, keyPrefix: string) {
  return (
    <>
      <rect
        x={0}
        y={0}
        width={cloud.width}
        height={cloud.height}
        rx={cloud.height / 2}
      />
      {cloud.puffs.map((puff, index) => (
        <circle
          key={`${keyPrefix}-${index}`}
          cx={puff.cx}
          cy={puff.cy}
          r={puff.r}
        />
      ))}
    </>
  );
}

export function TownFar({ timeOfDay, reducedMotion = false }: TownFarProps) {
  const osReducedMotion = useReducedMotion();
  const isReduced = reducedMotion || Boolean(osReducedMotion);
  const resolvedCloudVariants = getReducedMotionVariants(
    cloudFadeVariants,
    isReduced
  );

  return (
    <div
      data-layer="town-far"
      data-time={timeOfDay}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden bg-[var(--town-bg)]"
    >
      {/* Sky (z-0): 6 horizontal flat sky bands from top to horizon */}
      <div
        data-sub-layer="sky"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
        >
          {SKY_BANDS.map((band) => (
            <rect
              key={band.id}
              x={-40}
              y={band.y}
              width={1680}
              height={band.height}
              fill={band.fill}
            />
          ))}
        </svg>
      </div>

      {/* Celestial (z-[1]): half sun disc on left horizon, crescent moon, ~30 seeded stars */}
      <div
        data-sub-layer="celestial"
        className="pointer-events-none absolute inset-0 z-[1]"
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
        >
          {/* ~30 tiny seeded star dots across the upper sky */}
          <g data-prop="town-stars">
            {SEEDED_STARS.map((star) => (
              <circle
                key={star.id}
                cx={star.cx}
                cy={star.cy}
                r={star.r}
                fill="var(--town-star-fill)"
                style={STAR_OPACITY_STYLE}
              />
            ))}
          </g>

          {/* Crescent moon in the upper-right sky */}
          <g
            data-prop="town-moon"
            transform={`translate(${MOON_CENTER.x}, ${MOON_CENTER.y}) rotate(-18)`}
          >
            <path
              d="M 10 -24 A 26 26 0 1 0 10 24 A 24 24 0 0 1 10 -24 Z"
              fill="var(--town-moon-fill)"
              style={MOON_OPACITY_STYLE}
            />
          </g>

          {/* Half sun disc on the left horizon (sits behind hills/skyline in z-[2]) */}
          <circle
            data-prop="town-sun"
            cx={170}
            cy={438}
            r={76}
            fill="var(--town-sun-fill)"
            style={SUN_OPACITY_STYLE}
          />
        </svg>
      </div>

      {/* Far layer (z-[2], 0.2x parallax via --scene-far-x / --scene-far-y) */}
      <div
        data-sub-layer="far-parallax"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={
          isReduced
            ? undefined
            : {
                transform:
                  "translate3d(var(--scene-far-x, 0px), var(--scene-far-y, 0px), 0)",
              }
        }
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="block h-full w-full"
        >
          {/* 6 varied three-tone flat geometric clouds (top, underside, mid) */}
          <motion.g
            variants={resolvedCloudVariants}
            initial={isReduced ? "visible" : "hidden"}
            whileInView="visible"
            viewport={WORK_VIEWPORT}
          >
            {CLOUDS.map((cloud) => (
              <motion.g
                key={cloud.id}
                animate={
                  isReduced ? { x: 0 } : { x: [0, cloud.driftX, 0] }
                }
                transition={
                  isReduced
                    ? { duration: 0 }
                    : {
                        duration: cloud.duration,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
              >
                <g transform={`translate(${cloud.x}, ${cloud.y})`}>
                  {/* Upper cloud crown */}
                  <g fill="var(--town-cloud-top)" transform="translate(-2, -4)">
                    {renderCloudShape(cloud, "top")}
                  </g>
                  {/* Warm underside rim */}
                  <g fill="var(--town-cloud-under)" transform="translate(2, 4)">
                    {renderCloudShape(cloud, "under")}
                  </g>
                  {/* Mid cloud body */}
                  <g fill="var(--town-cloud-mid)">
                    {renderCloudShape(cloud, "mid")}
                  </g>
                </g>
              </motion.g>
            ))}
          </motion.g>

          {/* 2 distant bird / swift flocks (~30s staggered cycle, statically hidden under reduced motion) */}
          {!isReduced && (
            <>
              <g transform="translate(120, 128)">
                <motion.g
                  variants={birdPassVariants}
                  initial="hidden"
                  animate="visible"
                  custom={0}
                >
                  <path
                    d="M-14 4 Q-7 -4 0 2 Q7 -4 14 4 Q7 0 0 5 Q-7 0 -14 4 Z"
                    fill="var(--town-bird-fill)"
                    opacity={0.85}
                  />
                  <path
                    d="M12 -10 Q18 -16 24 -11 Q30 -16 36 -10 Q30 -13 24 -9 Q18 -13 12 -10 Z"
                    fill="var(--town-bird-fill)"
                    opacity={0.72}
                  />
                </motion.g>
              </g>

              <g transform="translate(760, 166)">
                <motion.g
                  variants={birdPassVariants}
                  initial="hidden"
                  animate="visible"
                  custom={14}
                >
                  <path
                    d="M-10 3 Q-5 -3 0 1.5 Q5 -3 10 3 Q5 0 0 3.8 Q-5 0 -10 3 Z"
                    fill="var(--town-bird-fill)"
                    opacity={0.8}
                  />
                  <path
                    d="M14 9 Q18 4 22 7.5 Q26 4 30 9 Q26 6.5 22 9.5 Q18 6.5 14 9 Z"
                    fill="var(--town-bird-fill)"
                    opacity={0.65}
                  />
                  <path
                    d="M-26 -8 Q-21 -13 -16 -9 Q-11 -13 -6 -8 Q-11 -10.5 -16 -7.5 Q-21 -10.5 -26 -8 Z"
                    fill="var(--town-bird-fill)"
                    opacity={0.6}
                  />
                </motion.g>
              </g>
            </>
          )}

          {/* Layered rolling hills behind distant skyline */}
          <path
            data-prop="hill-back"
            d="M-60 540 L-60 416 Q60 404 170 424 Q330 374 520 392 Q780 358 1020 388 Q1280 356 1500 392 Q1590 404 1660 412 L1660 540 Z"
            fill="var(--town-hill-back)"
          />
          <path
            data-prop="hill-front"
            d="M-60 540 L-60 442 Q80 426 210 442 Q430 404 680 434 Q960 398 1240 430 Q1460 408 1660 438 L1660 540 Z"
            fill="var(--town-hill-front)"
          />

          {/* Distant water tower (back skyline tone) */}
          <g data-prop="distant-water-tower" fill="var(--town-skyline-back)">
            <rect x={854} y={322} width={4} height={58} />
            <rect x={874} y={322} width={4} height={58} />
            <rect x={852} y={342} width={28} height={3} />
            <rect x={846} y={288} width={40} height={34} rx={3} />
            <polygon points="843,288 866,272 889,288" />
          </g>

          {/* Distant skyline back row + seeded window pinpricks */}
          <g data-prop="skyline-back" fill="var(--town-skyline-back)">
            {DISTANT_BACK_ROW.map((block) => renderSilhouette(block))}
          </g>
          <g data-prop="skyline-back-windows">
            {BACK_SKYLINE_WINDOWS.map((win) => (
              <rect
                key={win.id}
                x={win.x}
                y={win.y}
                width={3}
                height={4}
                rx={0.5}
                fill="var(--town-skyline-window)"
                style={SKYLINE_WINDOW_STYLE}
              />
            ))}
          </g>

          {/* Distant construction cranes (front skyline tone) */}
          <g data-prop="distant-crane-left" fill="var(--town-skyline-front)">
            <rect x={312} y={248} width={5} height={160} />
            <rect x={282} y={258} width={88} height={4} />
            <rect x={356} y={262} width={2} height={24} />
            <rect x={352} y={286} width={10} height={8} />
          </g>

          <g data-prop="distant-crane-right" fill="var(--town-skyline-front)">
            <rect x={1418} y={264} width={5} height={154} />
            <rect x={1358} y={274} width={86} height={4} />
            <rect x={1366} y={278} width={2} height={22} />
            <rect x={1362} y={300} width={10} height={7} />
          </g>

          {/* Distant skyline front row + seeded window pinpricks */}
          <g data-prop="skyline-front" fill="var(--town-skyline-front)">
            {DISTANT_FRONT_ROW.map((block) => renderSilhouette(block))}
          </g>
          <g data-prop="skyline-front-windows">
            {FRONT_SKYLINE_WINDOWS.map((win) => (
              <rect
                key={win.id}
                x={win.x}
                y={win.y}
                width={3}
                height={4}
                rx={0.5}
                fill="var(--town-skyline-window)"
                style={SKYLINE_WINDOW_STYLE}
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

export default TownFar;
