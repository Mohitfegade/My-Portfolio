import { useId } from "react";
import { isTodo } from "@/lib/todo";
import { makeFilterId, resolveRotation } from "./shared";

export interface GoldSealProps {
  id?: string;
  text?: string;
  subtext?: string;
  color?: string;
  highlightColor?: string;
  inkColor?: string;
  rotate?: number;
  ariaLabel?: string;
  className?: string;
}

function buildScallopPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
): string {
  const parts: string[] = [];
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const aMid = a0 + step / 2;
    const a1 = (i + 1) * step;

    const x0 = +(cx + innerR * Math.cos(a0)).toFixed(2);
    const y0 = +(cy + innerR * Math.sin(a0)).toFixed(2);
    const xm = +(cx + outerR * Math.cos(aMid)).toFixed(2);
    const ym = +(cy + outerR * Math.sin(aMid)).toFixed(2);
    const x1 = +(cx + innerR * Math.cos(a1)).toFixed(2);
    const y1 = +(cy + innerR * Math.sin(a1)).toFixed(2);

    if (i === 0) {
      parts.push(`M ${x0} ${y0}`);
    }
    parts.push(`Q ${xm} ${ym} ${x1} ${y1}`);
  }
  parts.push("Z");
  return parts.join(" ");
}

const SEAL_PATH = buildScallopPath(80, 80, 75, 63, 24);

function splitBadgeLines(label: string): [string, string | null] {
  const upper = label.trim().toUpperCase();
  const words = upper.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return [upper, null];
  }
  if (words.length === 2) {
    return [words[0], words[1]];
  }
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

/**
 * Scalloped metallic gold foil seal clearly reading "PEOPLE'S PICK".
 */
export function GoldSeal({
  id = "gold-seal",
  text = "PEOPLE'S PICK",
  subtext,
  color = "#D4A017",
  highlightColor = "#F3C948",
  inkColor = "#14110F",
  rotate,
  ariaLabel,
  className = "",
}: GoldSealProps) {
  const reactId = useId();
  const label = isTodo(text) ? "TODO" : text.trim() || "PEOPLE'S PICK";
  const [lineOne, lineTwo] = splitBadgeLines(label);
  const cleanSubtext =
    subtext && !isTodo(subtext) ? subtext.trim().toUpperCase() : undefined;

  const deg = resolveRotation(id, 7, rotate);
  const foilGradId = makeFilterId("gold-foil", id, reactId);
  const innerGradId = makeFilterId("gold-inner", id, reactId);
  const sheenGradId = makeFilterId("gold-sheen", id, reactId);
  const clipId = makeFilterId("gold-clip", id, reactId);

  return (
    <svg
      viewBox="0 0 160 160"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={{ transform: `rotate(${deg}deg)` }}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      <defs>
        <linearGradient id={foilGradId} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor={highlightColor} />
          <stop offset="32%" stopColor={color} />
          <stop offset="56%" stopColor="#FBE28A" />
          <stop offset="80%" stopColor={color} />
          <stop offset="100%" stopColor="#A6780A" />
        </linearGradient>

        <radialGradient id={innerGradId} cx="38%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#FCE79C" />
          <stop offset="52%" stopColor={highlightColor} />
          <stop offset="100%" stopColor={color} />
        </radialGradient>

        <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="58%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <clipPath id={clipId}>
          <path d={SEAL_PATH} />
        </clipPath>
      </defs>

      {/* Subtle embossed drop shadow */}
      <path
        d={SEAL_PATH}
        transform="translate(2 3.5)"
        fill={inkColor}
        opacity="0.2"
      />

      {/* Scalloped metallic gold foil body */}
      <path
        d={SEAL_PATH}
        fill={`url(#${foilGradId})`}
        stroke={inkColor}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Diagonal foil shimmer */}
      <rect
        x="0"
        y="0"
        width="160"
        height="160"
        fill={`url(#${sheenGradId})`}
        clipPath={`url(#${clipId})`}
      />

      {/* Inner embossed medallion */}
      <circle
        cx="80"
        cy="80"
        r="53"
        fill={`url(#${innerGradId})`}
        stroke={inkColor}
        strokeWidth="1.8"
      />
      <circle
        cx="80"
        cy="80"
        r="47"
        fill="none"
        stroke={inkColor}
        strokeWidth="1"
        strokeDasharray="3 2.2"
      />

      {/* Top crown star */}
      <polygon
        points="80,39 82.1,43.5 87,44.2 83.5,47.6 84.3,52.5 80,50.2 75.7,52.5 76.5,47.6 73,44.2 77.9,43.5"
        fill={inkColor}
      />

      {/* Bold PEOPLE'S PICK typography */}
      <text
        x="80"
        y={lineTwo ? "75" : "86"}
        textAnchor="middle"
        fill={inkColor}
        fontSize={lineOne.length > 9 ? "14.5" : "17.5"}
        fontWeight="700"
        letterSpacing="0.06em"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {lineOne}
      </text>
      {lineTwo && (
        <text
          x="80"
          y="97"
          textAnchor="middle"
          fill={inkColor}
          fontSize={lineTwo.length > 9 ? "16" : "21"}
          fontWeight="700"
          letterSpacing="0.08em"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {lineTwo}
        </text>
      )}

      {/* Bottom star or subtext */}
      {cleanSubtext ? (
        <text
          x="80"
          y="115"
          textAnchor="middle"
          fill={inkColor}
          fontSize="7.5"
          fontWeight="700"
          letterSpacing="0.16em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {cleanSubtext.slice(0, 14)}
        </text>
      ) : (
        <g fill={inkColor}>
          <circle cx="65" cy="112" r="1.8" />
          <polygon points="80,107 81.4,110 84.7,110.5 82.3,112.8 82.9,116 80,114.5 77.1,116 77.7,112.8 75.3,110.5 78.6,110" />
          <circle cx="95" cy="112" r="1.8" />
        </g>
      )}
    </svg>
  );
}

export default GoldSeal;
