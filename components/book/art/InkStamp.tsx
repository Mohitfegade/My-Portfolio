import { useId } from "react";
import { isTodo } from "@/lib/todo";
import {
  getInkTurbulenceProps,
  makeFilterId,
  resolveRotation,
} from "./shared";

export interface InkStampProps {
  id?: string;
  text?: string;
  topText?: string;
  centerText?: string;
  bottomText?: string;
  subText?: string;
  color?: string;
  rotate?: number;
  inkTexture?: boolean;
  ariaLabel?: string;
  className?: string;
}

function parseStampText(
  text?: string,
  topText?: string,
  centerText?: string,
  bottomText?: string,
): { top: string; center: string; bottom: string } {
  if (topText || centerText || bottomText) {
    return {
      top: (topText ?? "LEGACY PASSPORT").toUpperCase(),
      center: (centerText ?? text ?? "CLEARED").toUpperCase(),
      bottom: (bottomText ?? "VERIFIED").toUpperCase(),
    };
  }

  const raw = (text ?? "EXIT 2026 - CLEARED").trim();
  if (isTodo(raw)) {
    return {
      top: "LEGACY PASSPORT",
      center: "TODO",
      bottom: "PENDING",
    };
  }

  const splitParts = raw
    .split(/\s+[-·/|]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (splitParts.length >= 2) {
    return {
      top: splitParts[0].toUpperCase(),
      center: splitParts[1].toUpperCase(),
      bottom: (splitParts[2] ?? "LEGACY PASSPORT").toUpperCase(),
    };
  }

  return {
    top: "LEGACY PASSPORT",
    center: raw.toUpperCase(),
    bottom: "STAMPED",
  };
}

/**
 * Circular double-ring ink passport stamp (e.g. "EXIT 2026 - CLEARED", chapter stamps).
 */
export function InkStamp({
  id = "ink-stamp",
  text,
  topText,
  centerText,
  bottomText,
  subText,
  color = "#1E3A8A",
  rotate,
  inkTexture = true,
  ariaLabel,
  className = "",
}: InkStampProps) {
  const reactId = useId();
  const parsed = parseStampText(text, topText, centerText, bottomText);
  const topLabel = isTodo(parsed.top) ? "TODO" : parsed.top;
  const centerLabel = isTodo(parsed.center) ? "TODO" : parsed.center;
  const bottomLabel = isTodo(parsed.bottom) ? "TODO" : parsed.bottom;
  const subLabel =
    subText && !isTodo(subText) ? subText.trim().toUpperCase() : undefined;

  const deg = resolveRotation(id, 9, rotate);
  const filterId = makeFilterId("ink-ring", id, reactId);
  const topArcId = makeFilterId("ink-top-arc", id, reactId);
  const bottomArcId = makeFilterId("ink-bot-arc", id, reactId);
  const turb = getInkTurbulenceProps(`${id}-${centerLabel}`, "subtle");

  const centerFontSize =
    centerLabel.length <= 7
      ? 22
      : centerLabel.length <= 10
        ? 18
        : centerLabel.length <= 14
          ? 14
          : 11.5;

  return (
    <svg
      viewBox="0 0 180 180"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={{ transform: `rotate(${deg}deg)` }}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      <defs>
        {/* Top arc (clockwise over top) and bottom arc (counter-clockwise under bottom) so both read upright */}
        <path id={topArcId} d="M 32,90 A 58,58 0 0,1 148,90" />
        <path id={bottomArcId} d="M 24,90 A 66,66 0 0,0 156,90" />
        {inkTexture && (
          <filter id={filterId} x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={turb.baseFrequency}
              numOctaves={turb.numOctaves}
              seed={turb.seed}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={turb.scale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        )}
      </defs>

      <g filter={inkTexture ? `url(#${filterId})` : undefined} opacity="0.9">
        {/* Double outer & inner concentric rings */}
        <circle
          cx="90"
          cy="90"
          r="81"
          fill="none"
          stroke={color}
          strokeWidth="3"
        />
        <circle
          cx="90"
          cy="90"
          r="74"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
          strokeDasharray="3.5 2.5"
        />
        <circle
          cx="90"
          cy="90"
          r="46"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
        />

        {/* Curved top & bottom passport ring inscriptions */}
        <text
          fill={color}
          fontSize="10"
          fontWeight="700"
          letterSpacing="0.18em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            {topLabel.slice(0, 20)}
          </textPath>
        </text>
        <text
          fill={color}
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="0.18em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          <textPath
            href={`#${bottomArcId}`}
            startOffset="50%"
            textAnchor="middle"
          >
            {bottomLabel.slice(0, 20)}
          </textPath>
        </text>

        {/* Left & right perimeter stars */}
        <polygon
          points="26,86 27.6,89.4 31.3,89.9 28.6,92.5 29.2,96.2 26,94.4 22.8,96.2 23.4,92.5 20.7,89.9 24.4,89.4"
          fill={color}
        />
        <polygon
          points="154,86 155.6,89.4 159.3,89.9 156.6,92.5 157.2,96.2 154,94.4 150.8,96.2 151.4,92.5 148.7,89.9 152.4,89.4"
          fill={color}
        />

        {/* Central stamped bar */}
        <line
          x1="46"
          y1="72"
          x2="134"
          y2="72"
          stroke={color}
          strokeWidth="1.2"
          opacity="0.8"
        />
        <text
          x="90"
          y={subLabel ? "94" : "97"}
          textAnchor="middle"
          fill={color}
          fontSize={centerFontSize}
          fontWeight="700"
          letterSpacing="0.08em"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {centerLabel.slice(0, 16)}
        </text>
        {subLabel && (
          <text
            x="90"
            y="107"
            textAnchor="middle"
            fill={color}
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.16em"
            style={{ fontFamily: "var(--font-mono), monospace" }}
          >
            {subLabel.slice(0, 14)}
          </text>
        )}
        <line
          x1="46"
          y1="112"
          x2="134"
          y2="112"
          stroke={color}
          strokeWidth="1.2"
          opacity="0.8"
        />
      </g>
    </svg>
  );
}

export default InkStamp;
