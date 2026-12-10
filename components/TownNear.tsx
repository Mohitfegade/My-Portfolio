"use client";

import { motion, useReducedMotion } from "framer-motion";
import { TownLamps } from "./TownLamps";
import type { TimeOfDay } from "@/lib/timeOfDay";

export interface TownNearProps {
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
}

const PAVEMENT_JOINT_XS = [80, 240, 400, 560, 720, 880, 1040, 1200, 1360, 1520] as const;

const ROAD_DASH_XS = Array.from({ length: 21 }, (_, idx) => -40 + idx * 84);

const CROSSWALK_STRIPES = Array.from({ length: 6 }, (_, idx) => 754 + idx * 18);

const LAMP_POST_XS = [96, 790, 1504] as const;

interface BushLobe {
  cx: number;
  cy: number;
  r: number;
  tone: "dark" | "mid";
}

interface BushCluster {
  id: string;
  baseX: number;
  baseWidth: number;
  baseY: number;
  lobes: readonly BushLobe[];
}

const BUSH_CLUSTERS: readonly BushCluster[] = [
  {
    id: "left-curb",
    baseX: 24,
    baseWidth: 64,
    baseY: 644,
    lobes: [
      { cx: 40, cy: 633, r: 13, tone: "dark" },
      { cx: 56, cy: 626, r: 17, tone: "dark" },
      { cx: 73, cy: 634, r: 12, tone: "dark" },
      { cx: 45, cy: 636, r: 10, tone: "mid" },
      { cx: 63, cy: 633, r: 12, tone: "mid" },
    ],
  },
  {
    id: "bench-side",
    baseX: 464,
    baseWidth: 36,
    baseY: 644,
    lobes: [
      { cx: 477, cy: 635, r: 11, tone: "dark" },
      { cx: 490, cy: 637, r: 9, tone: "dark" },
      { cx: 482, cy: 638, r: 8, tone: "mid" },
    ],
  },
  {
    id: "mid-right-curb",
    baseX: 1110,
    baseWidth: 68,
    baseY: 644,
    lobes: [
      { cx: 1126, cy: 634, r: 13, tone: "dark" },
      { cx: 1144, cy: 628, r: 16, tone: "dark" },
      { cx: 1162, cy: 635, r: 12, tone: "dark" },
      { cx: 1135, cy: 637, r: 10, tone: "mid" },
      { cx: 1153, cy: 636, r: 11, tone: "mid" },
    ],
  },
  {
    id: "right-curb",
    baseX: 1522,
    baseWidth: 64,
    baseY: 644,
    lobes: [
      { cx: 1538, cy: 634, r: 12, tone: "dark" },
      { cx: 1554, cy: 626, r: 17, tone: "dark" },
      { cx: 1571, cy: 633, r: 13, tone: "dark" },
      { cx: 1546, cy: 635, r: 11, tone: "mid" },
      { cx: 1564, cy: 636, r: 10, tone: "mid" },
    ],
  },
];

function wheelDonutPath(cx: number, cy: number, outerR: number, innerR: number): string {
  return [
    `M ${cx - outerR} ${cy}`,
    `a ${outerR} ${outerR} 0 1 0 ${outerR * 2} 0`,
    `a ${outerR} ${outerR} 0 1 0 -${outerR * 2} 0`,
    `M ${cx - innerR} ${cy}`,
    `a ${innerR} ${innerR} 0 1 1 ${innerR * 2} 0`,
    `a ${innerR} ${innerR} 0 1 1 -${innerR * 2} 0`,
    "Z",
  ].join(" ");
}

const NEAR_PARALLAX_STYLE = {
  transform: "translate3d(var(--scene-near-x, 0px), var(--scene-near-y, 0px), 0)",
};

export function TownNear({
  timeOfDay = "evening",
  reducedMotion = false,
}: TownNearProps) {
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotion || Boolean(prefersReducedMotion);

  return (
    <>
      {/* Ground plane (z-3): pavement aligned with student lane (y=516..646), road (y=646..700), crosswalk, cast shadows, and passing van */}
      <div
        data-layer="town-near-ground"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] h-full w-full overflow-hidden"
        style={isReducedMotion ? undefined : NEAR_PARALLAX_STYLE}
      >
        <svg
          viewBox="0 0 1600 700"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          {/* Pavement strip (y = 516..646) */}
          <rect
            x={-80}
            y={516}
            width={1760}
            height={122}
            fill="var(--town-pavement)"
          />
          <rect
            x={-80}
            y={516}
            width={1760}
            height={3}
            fill="var(--town-pavement-seam)"
            opacity={0.65}
          />

          {/* Sidewalk tile seams */}
          {PAVEMENT_JOINT_XS.map((jointX) => (
            <g key={jointX}>
              <rect
                x={jointX}
                y={519}
                width={2}
                height={119}
                fill="var(--town-pavement-seam)"
                opacity={0.45}
              />
              <rect
                x={jointX}
                y={638}
                width={2}
                height={8}
                fill="var(--town-pavement-curb-shadow)"
                opacity={0.55}
              />
            </g>
          ))}

          {/* Long flat cast shadows from ground props toward the right */}
          <g fill="var(--town-shadow-color)">
            {/* Lamp post cast shadows */}
            {LAMP_POST_XS.map((lx) => (
              <polygon
                key={`l-sh-${lx}`}
                points={`${lx - 6},640 ${lx + 8},640 ${lx + 68},656 ${lx + 50},656`}
                style={{ opacity: "var(--town-shadow-opacity)" }}
              />
            ))}
            {/* Bench cast shadow */}
            <polygon
              points="386,642 456,642 508,655 438,655"
              style={{ opacity: "var(--town-shadow-opacity)" }}
            />
            {/* Tea cart cast shadow */}
            <polygon
              points="694,642 746,642 794,655 742,655"
              style={{ opacity: "var(--town-shadow-opacity)" }}
            />
            {/* Bus stop cast shadow */}
            <polygon
              points="1026,642 1098,642 1164,657 1092,657"
              style={{ opacity: "var(--town-shadow-opacity)" }}
            />
            {/* Bicycle cast shadow */}
            <polygon
              points="1200,642 1260,642 1308,653 1248,653"
              style={{ opacity: "var(--town-shadow-opacity)" }}
            />
          </g>

          {/* Crisp curb (y = 638..646) */}
          <rect
            x={-80}
            y={638}
            width={1760}
            height={6}
            fill="var(--town-pavement-curb)"
          />
          <rect
            x={-80}
            y={644}
            width={1760}
            height={2}
            fill="var(--town-pavement-curb-shadow)"
          />

          {/* Road surface (y = 646..700+) */}
          <rect x={-80} y={646} width={1760} height={94} fill="var(--town-road)" />
          <rect
            x={-80}
            y={646}
            width={1760}
            height={5}
            fill="var(--town-road-edge)"
            opacity={0.55}
          />
          <rect
            x={-80}
            y={676}
            width={1760}
            height={64}
            fill="var(--town-road-edge)"
            opacity={0.28}
          />

          {/* Dashed road center line */}
          {ROAD_DASH_XS.map((dashX) => (
            <rect
              key={dashX}
              x={dashX}
              y={672}
              width={46}
              height={3.5}
              rx={1.5}
              fill="var(--town-road-dash)"
              opacity={0.78}
            />
          ))}

          {/* Zebra crosswalk in center gap */}
          <g data-prop="zebra-crosswalk">
            {CROSSWALK_STRIPES.map((sx) => (
              <polygon
                key={sx}
                points={`${sx},649 ${sx + 10},649 ${sx + 6},696 ${sx - 4},696`}
                fill="var(--town-crosswalk)"
                opacity={0.72}
              />
            ))}
          </g>

          {/* Manhole cover on road */}
          <g data-prop="road-manhole">
            <ellipse cx={332} cy={664} rx={16} ry={4.5} fill="var(--town-road-edge)" />
            <ellipse cx={332} cy={663.5} rx={12} ry={3} fill="var(--town-gray-dark)" opacity={0.45} />
          </g>

          {/* Small flat-vector delivery van on background road lane (~25s cycle) */}
          <motion.g
            data-testid="town-delivery-van"
            initial={isReducedMotion ? false : { x: -160, opacity: 0 }}
            animate={
              isReducedMotion
                ? { x: -200, opacity: 0 }
                : {
                    x: [-160, -140, 1680, 1720, 1720],
                    opacity: [0, 1, 1, 0, 0],
                  }
            }
            transition={
              isReducedMotion
                ? { duration: 0 }
                : {
                    duration: 25,
                    repeat: Infinity,
                    ease: "linear",
                    times: [0, 0.03, 0.56, 0.6, 1],
                  }
            }
          >
            <g transform="translate(0, 622)">
              {/* Ground shadow */}
              <ellipse
                cx={52}
                cy={44}
                rx={48}
                ry={3.2}
                fill="var(--town-ink)"
                opacity={0.45}
              />
              {/* Short translucent headlight beam cone onto road */}
              <polygon
                points="100,27 188,20 188,46 100,31"
                fill="var(--town-lamp-glow)"
                fillOpacity={0.22}
                style={{ opacity: "var(--town-headlight-opacity)" }}
              />
              <polygon
                points="100,28 148,25 148,37 100,30"
                fill="var(--town-lamp-head)"
                fillOpacity={0.28}
                style={{ opacity: "var(--town-headlight-opacity)" }}
              />
              {/* Cargo body */}
              <rect
                x={4}
                y={6}
                width={66}
                height={31}
                rx={4}
                fill="var(--town-cream)"
              />
              {/* Front cab */}
              <path
                d="M 68 12 H 86 C 90 12 93 15 95 20 L 99 28 C 100 30 100 32 100 35 V 37 H 68 Z"
                fill="var(--town-cream)"
              />
              {/* Cargo cel highlight/seam */}
              <rect
                x={66}
                y={8}
                width={2}
                height={27}
                fill="var(--town-gray-light)"
              />
              <rect
                x={14}
                y={13}
                width={16}
                height={5}
                rx={1.5}
                fill="var(--town-gray-light)"
              />
              {/* Accent stripe */}
              <rect x={4} y={23} width={66} height={5} fill="var(--town-accent)" />
              <rect x={68} y={25} width={31} height={3} fill="var(--town-accent)" />
              {/* Cab window */}
              <path
                d="M 73 15 H 85 C 88 15 90 17 92 21 L 94 24 H 73 Z"
                fill="var(--town-road)"
              />
              {/* Lower skirt & bumpers */}
              <rect
                x={2}
                y={34}
                width={100}
                height={4}
                rx={2}
                fill="var(--town-gray-mid)"
              />
              <rect x={97} y={32} width={6} height={5} rx={2} fill="var(--town-ink)" />
              <rect x={1} y={32} width={5} height={5} rx={1.5} fill="var(--town-ink)" />
              {/* Taillight & warm headlight */}
              <rect x={3} y={27} width={3} height={4} rx={1} fill="var(--town-accent)" />
              <circle
                cx={99}
                cy={29}
                r={4.5}
                fill="var(--town-lamp-glow)"
                fillOpacity={0.55}
                style={{ opacity: "var(--town-headlight-opacity)" }}
              />
              <rect x={97} y={27.5} width={3.5} height={3.2} rx={1} fill="var(--town-lamp-head)" />
              {/* Wheel arches */}
              <circle cx={24} cy={38} r={9} fill="var(--town-road)" />
              <circle cx={82} cy={38} r={9} fill="var(--town-road)" />
              {/* Wheels */}
              <circle cx={24} cy={38} r={7} fill="var(--town-ink)" />
              <circle cx={24} cy={38} r={3.2} fill="var(--town-gray-mid)" />
              <circle cx={82} cy={38} r={7} fill="var(--town-ink)" />
              <circle cx={82} cy={38} r={3.2} fill="var(--town-gray-mid)" />
            </g>
          </motion.g>
        </svg>
      </div>

      {/* Lamp light pools (z-8), halos (z-9), and posts/bulbs (z-25) */}
      <TownLamps timeOfDay={timeOfDay} reducedMotion={isReducedMotion} />

      {/* Foreground details on z-25 positioned along curb edges & building gaps */}
      <div
        data-layer="town-near-foreground"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[25] h-full w-full overflow-hidden"
        style={isReducedMotion ? undefined : NEAR_PARALLAX_STYLE}
      >
        <svg
          viewBox="0 0 1600 700"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          {/* Red-terracotta post mailbox near left lamp */}
          <g data-prop="mailbox">
            <rect x={118} y={626} width={10} height={18} fill="var(--town-ink)" />
            <rect x={112} y={602} width={22} height={26} rx={4} fill="var(--town-terracotta)" />
            <rect x={125} y={602} width={9} height={26} rx={2} fill="var(--town-terracotta-shadow)" />
            <rect x={115} y={609} width={14} height={3} rx={1} fill="var(--town-ink)" />
          </g>

          {/* Wooden/terracotta park bench in gap between GrabIt and GST */}
          <g data-prop="park-bench">
            <rect x={392} y={623} width={4} height={21} rx={1} fill="var(--town-ink)" />
            <rect x={442} y={623} width={4} height={21} rx={1} fill="var(--town-ink)" />
            <rect x={394} y={610} width={3} height={18} rx={1} fill="var(--town-ink)" />
            <rect x={441} y={610} width={3} height={18} rx={1} fill="var(--town-ink)" />
            <rect x={384} y={612} width={70} height={5} rx={1.5} fill="var(--town-terracotta)" />
            <rect x={384} y={619} width={70} height={5} rx={1.5} fill="var(--town-terracotta-shadow)" />
            <rect x={382} y={628} width={74} height={4.5} rx={1.5} fill="var(--town-mustard)" />
            <rect x={384} y={632.5} width={70} height={3} rx={1} fill="var(--town-mustard-shadow)" />
            <rect x={387} y={622} width={8} height={3} rx={1.5} fill="var(--town-ink)" />
            <rect x={443} y={622} width={8} height={3} rx={1.5} fill="var(--town-ink)" />
          </g>

          {/* Compact street tea / food cart in gap right of GST */}
          <g data-prop="tea-cart">
            {/* Warm hanging lantern glow & counter spill (bright in evening) */}
            <circle
              cx={726}
              cy={608}
              r={16}
              fill="var(--town-lamp-glow)"
              fillOpacity={0.55}
              style={{ opacity: "var(--town-lamp-halo-opacity)" }}
            />
            <ellipse
              cx={722}
              cy={617}
              rx={20}
              ry={4}
              fill="var(--town-lamp-glow)"
              fillOpacity={0.4}
              style={{ opacity: "var(--town-lamp-halo-opacity)" }}
            />
            {/* Cart canopy */}
            <polygon points="688,596 752,596 746,586 694,586" fill="var(--town-mustard)" />
            <rect x={690} y={596} width={15} height={4} fill="var(--town-accent)" />
            <rect x={705} y={596} width={15} height={4} fill="var(--town-cream)" />
            <rect x={720} y={596} width={15} height={4} fill="var(--town-accent)" />
            <rect x={735} y={596} width={15} height={4} fill="var(--town-cream)" />
            {/* Canopy poles */}
            <rect x={695} y={600} width={2.5} height={18} fill="var(--town-ink)" />
            <rect x={742} y={600} width={2.5} height={18} fill="var(--town-ink)" />
            {/* Hanging lantern */}
            <rect x={725.4} y={600} width={1.2} height={4} fill="var(--town-ink)" />
            <rect x={723} y={603.5} width={6} height={1.8} rx={0.9} fill="var(--town-ink)" />
            <rect x={722.5} y={605} width={7} height={6} rx={2} fill="var(--town-window-core)" />
            <circle
              cx={726}
              cy={608}
              r={2.2}
              fill="var(--town-lamp-glow)"
              style={{ opacity: "var(--town-headlight-opacity)" }}
            />
            {/* Counter & body */}
            <rect x={692} y={617} width={54} height={4} rx={1} fill="var(--town-ink)" />
            <rect x={695} y={621} width={48} height={19} fill="var(--town-cream)" />
            <rect x={727} y={621} width={16} height={19} fill="var(--town-gray-light)" />
            <rect x={701} y={626} width={20} height={6} rx={1} fill="var(--town-terracotta)" />
            {/* Small cup on counter */}
            <rect x={710} y={611} width={6} height={6} rx={1} fill="var(--town-accent)" />
            {/* Wheels */}
            <circle cx={706} cy={640} r={5.5} fill="var(--town-ink)" />
            <circle cx={706} cy={640} r={2.2} fill="var(--town-cream)" />
            <circle cx={732} cy={640} r={5.5} fill="var(--town-ink)" />
            <circle cx={732} cy={640} r={2.2} fill="var(--town-cream)" />
          </g>

          {/* Compact street planter near lamp post center */}
          <g data-prop="planter-center">
            <rect x={852} y={626} width={34} height={18} rx={2} fill="var(--town-terracotta)" />
            <rect x={873} y={626} width={13} height={18} rx={1} fill="var(--town-terracotta-shadow)" />
            <rect x={850} y={623} width={38} height={4} rx={1} fill="var(--town-ink)" />
            <circle cx={862} cy={618} r={7} fill="var(--town-sage)" />
            <circle cx={871} cy={615} r={8} fill="var(--town-deep-sage)" />
            <circle cx={879} cy={619} r={6} fill="var(--town-sage)" />
          </g>

          {/* Compact curb-side bus stop shelter between Uplog & OmniStore */}
          <g data-prop="bus-stop">
            {/* Soft warm ceiling spill & pavement pool in evening */}
            <polygon
              points="1040,584 1088,584 1094,642 1034,642"
              fill="var(--town-lamp-glow)"
              fillOpacity={0.34}
              style={{ opacity: "var(--town-lamp-halo-opacity)" }}
            />
            <ellipse
              cx={1064}
              cy={640}
              rx={34}
              ry={7}
              fill="var(--town-lamp-glow)"
              fillOpacity={0.4}
              style={{ opacity: "var(--town-light-pool-opacity)" }}
            />
            <rect x={1030} y={578} width={4} height={66} fill="var(--town-ink)" />
            <rect x={1094} y={578} width={4} height={66} fill="var(--town-ink)" />
            <rect x={1034} y={584} width={60} height={44} fill="var(--town-dusty-blue)" opacity={0.28} />
            {/* Shelter roof */}
            <rect x={1025} y={572} width={78} height={7} rx={2} fill="var(--town-ink)" />
            <rect x={1027} y={579} width={74} height={3} fill="var(--town-dusty-blue-shadow)" />
            {/* Lit warm ceiling strip light */}
            <rect
              x={1040}
              y={581.5}
              width={48}
              height={6}
              rx={3}
              fill="var(--town-lamp-glow)"
              fillOpacity={0.85}
              style={{ opacity: "var(--town-lamp-halo-opacity)" }}
            />
            <rect
              x={1042}
              y={582}
              width={44}
              height={2.8}
              rx={1.4}
              fill="var(--town-lamp-head)"
            />
            {/* Inner seat */}
            <rect x={1044} y={624} width={40} height={4} rx={1} fill="var(--town-mustard)" />
            <rect x={1048} y={628} width={3} height={16} fill="var(--town-ink)" />
            <rect x={1077} y={628} width={3} height={16} fill="var(--town-ink)" />
            {/* Bus pole sign */}
            <rect x={1016} y={576} width={3} height={68} fill="var(--town-ink)" />
            <circle cx={1017.5} cy={573} r={7.5} fill="var(--town-dusty-blue)" />
            <rect x={1013.5} y={570} width={8} height={6} rx={1} fill="var(--town-cream)" />
          </g>

          {/* Two-tone sage rounded bushes along curb */}
          {BUSH_CLUSTERS.map((cluster) => (
            <g key={cluster.id} data-prop={`bush-${cluster.id}`}>
              {cluster.lobes.map((lobe, idx) => (
                <circle
                  key={`${cluster.id}-${idx}`}
                  cx={lobe.cx}
                  cy={lobe.cy}
                  r={lobe.r}
                  fill={
                    lobe.tone === "dark"
                      ? "var(--town-deep-sage)"
                      : "var(--town-sage)"
                  }
                />
              ))}
              <rect
                x={cluster.baseX + 2}
                y={cluster.baseY - 4}
                width={cluster.baseWidth - 4}
                height={4}
                rx={2}
                fill="var(--town-deep-sage-shadow)"
              />
            </g>
          ))}

          {/* Parked flat bicycle in gap between Uplog and OmniStore */}
          <g data-prop="parked-bicycle">
            <path
              d={wheelDonutPath(1210, 631, 13, 9.5)}
              fillRule="evenodd"
              fill="var(--town-ink)"
            />
            <path
              d={wheelDonutPath(1250, 631, 13, 9.5)}
              fillRule="evenodd"
              fill="var(--town-ink)"
            />
            <circle cx={1210} cy={631} r={2.5} fill="var(--town-ink)" />
            <circle cx={1250} cy={631} r={2.5} fill="var(--town-ink)" />
            <polygon points="1225,632 1227,632 1221,644 1219,644" fill="var(--town-ink)" />
            <polygon points="1210,630 1227,630 1227,632.5 1210,632.5" fill="var(--town-accent)" />
            <polygon points="1209,631 1221,614 1223.5,615 1211.5,632" fill="var(--town-accent)" />
            <polygon points="1220,612 1222.8,612 1228.5,631 1225.7,631" fill="var(--town-accent)" />
            <polygon points="1221,613 1242,613 1242,615.6 1221,615.6" fill="var(--town-accent)" />
            <polygon points="1226,630 1241,614 1243,616 1228,632" fill="var(--town-accent)" />
            <polygon points="1240,612 1242.8,612 1251.2,631 1248.4,631" fill="var(--town-accent)" />
            <rect x={1219.5} y={607} width={2.5} height={6} fill="var(--town-ink)" />
            <rect x={1214} y={605.5} width={11} height={3.2} rx={1.6} fill="var(--town-ink)" />
            <rect x={1240} y={606} width={2.5} height={7} fill="var(--town-ink)" />
            <rect x={1239} y={605} width={9} height={3} rx={1.5} fill="var(--town-ink)" />
            <circle cx={1227} cy={631} r={3.5} fill="var(--town-ink)" />
            <circle cx={1227} cy={631} r={1.3} fill="var(--town-gray-light)" />
          </g>

          {/* Right-side curb planter */}
          <g data-prop="planter-right">
            <rect x={1462} y={626} width={30} height={18} rx={2} fill="var(--town-sage-shadow)" />
            <rect x={1460} y={623} width={34} height={4} rx={1} fill="var(--town-ink)" />
            <circle cx={1471} cy={618} r={6.5} fill="var(--town-sage)" />
            <circle cx={1482} cy={617} r={7.5} fill="var(--town-deep-sage)" />
          </g>
        </svg>
      </div>
    </>
  );
}

export default TownNear;
