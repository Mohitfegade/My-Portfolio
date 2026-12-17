import { useId } from "react";
import { isTodo } from "@/lib/todo";
import {
  getInkTurbulenceProps,
  hashSeed,
  makeFilterId,
  resolveRotation,
} from "./shared";

export interface RubberStampProps {
  id?: string;
  text?: string;
  subtext?: string;
  shape?: "rect" | "oval";
  variant?: "solid" | "dashed";
  color?: string;
  rotate?: number;
  inkTexture?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Bold rectangular or oval rubber stamp (e.g. "SHIPPED", "COMING UP", "STAMPED").
 */
export function RubberStamp({
  id = "rubber-stamp",
  text = "SHIPPED",
  subtext,
  shape = "rect",
  variant = "solid",
  color = "#C23B22",
  rotate,
  inkTexture = true,
  ariaLabel,
  className = "",
}: RubberStampProps) {
  const reactId = useId();
  const label = isTodo(text) ? "TODO" : text.trim().toUpperCase() || "STAMPED";
  const cleanSubtext =
    subtext && !isTodo(subtext) ? subtext.trim().toUpperCase() : undefined;

  const deg = resolveRotation(id, 8, rotate);
  const filterId = makeFilterId("rubber-ink", id, reactId);
  const turb = getInkTurbulenceProps(`${id}-${label}`, "medium");

  const len = label.length;
  const fontSize = len <= 7 ? 32 : len <= 10 ? 25 : len <= 14 ? 20 : 16;

  // Deterministic micro ink-speckle dots for tactile rubber-stamp feel
  const seedHash = hashSeed(`${id}::specks`);
  const specks = [
    { x: 24 + (seedHash % 14), y: 18 + ((seedHash >> 4) % 8), r: 1.1 },
    { x: 184 - ((seedHash >> 8) % 16), y: 20 + ((seedHash >> 12) % 8), r: 1.0 },
    { x: 30 + ((seedHash >> 16) % 18), y: 76 - ((seedHash >> 20) % 7), r: 1.2 },
    { x: 182 - ((seedHash >> 24) % 18), y: 74 - ((seedHash >> 28) % 6), r: 0.9 },
  ];

  if (shape === "oval") {
    return (
      <svg
        viewBox="0 0 224 120"
        role={ariaLabel ? "img" : undefined}
        aria-label={ariaLabel}
        aria-hidden={ariaLabel ? undefined : true}
        focusable="false"
        style={{ transform: `rotate(${deg}deg)` }}
        className={`select-none overflow-visible ${className}`.trim()}
      >
        {inkTexture && (
          <defs>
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
          </defs>
        )}

        <g filter={inkTexture ? `url(#${filterId})` : undefined} opacity="0.9">
          <ellipse
            cx="112"
            cy="60"
            rx="103"
            ry="51"
            fill="none"
            stroke={color}
            strokeWidth="4.2"
          />
          <ellipse
            cx="112"
            cy="60"
            rx="94"
            ry="42"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
          />

          {/* Left & right diamond accents */}
          <polygon points="30,60 35,55 40,60 35,65" fill={color} />
          <polygon points="184,60 189,55 194,60 189,65" fill={color} />

          <text
            x="112"
            y={cleanSubtext ? "62" : "70"}
            textAnchor="middle"
            fill={color}
            fontSize={fontSize}
            fontWeight="700"
            letterSpacing="0.09em"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            {label}
          </text>

          {cleanSubtext && (
            <text
              x="112"
              y="84"
              textAnchor="middle"
              fill={color}
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="0.2em"
              style={{ fontFamily: "var(--font-mono), monospace" }}
            >
              {cleanSubtext.slice(0, 20)}
            </text>
          )}
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 220 96"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={{ transform: `rotate(${deg}deg)` }}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      {inkTexture && (
        <defs>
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
        </defs>
      )}

      <g filter={inkTexture ? `url(#${filterId})` : undefined} opacity="0.9">
        <rect
          x="7"
          y="7"
          width="206"
          height="82"
          rx="8"
          fill="none"
          stroke={color}
          strokeWidth="4.4"
          strokeDasharray={variant === "dashed" ? "8 5" : undefined}
        />
        <rect
          x="14"
          y="14"
          width="192"
          height="68"
          rx="4"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeDasharray={variant === "dashed" ? "5 4" : undefined}
        />

        <text
          x="110"
          y={cleanSubtext ? "53" : "60"}
          textAnchor="middle"
          fill={color}
          fontSize={fontSize}
          fontWeight="700"
          letterSpacing="0.1em"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {label}
        </text>

        {cleanSubtext && (
          <>
            <line
              x1="30"
              y1="62"
              x2="190"
              y2="62"
              stroke={color}
              strokeWidth="1.1"
              opacity="0.7"
            />
            <text
              x="110"
              y="74"
              textAnchor="middle"
              fill={color}
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="0.22em"
              style={{ fontFamily: "var(--font-mono), monospace" }}
            >
              {cleanSubtext.slice(0, 22)}
            </text>
          </>
        )}

        {specks.map((s, idx) => (
          <circle
            key={idx}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={color}
            opacity="0.65"
          />
        ))}
      </g>
    </svg>
  );
}

export default RubberStamp;
