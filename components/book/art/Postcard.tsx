import { useId } from "react";
import { isTodo } from "@/lib/todo";
import { deriveStampCode, makeFilterId, resolveRotation } from "./shared";

export interface PostcardProps {
  id?: string;
  city?: string;
  text?: string;
  greeting?: string;
  stampCode?: string;
  color?: string;
  inkColor?: string;
  rotate?: number;
  ariaLabel?: string;
  className?: string;
}

/**
 * Vintage "Greetings from Pune" mini postcard sticker tucked at top edge.
 */
export function Postcard({
  id = "postcard-pune",
  city = "Pune",
  text,
  greeting = "Greetings from",
  stampCode,
  color = "#FF6A13",
  inkColor = "#14110F",
  rotate,
  ariaLabel,
  className = "",
}: PostcardProps) {
  const reactId = useId();
  const rawCity = (text ?? city ?? "Pune").trim() || "Pune";
  const cityLabel = isTodo(rawCity) ? "TODO" : rawCity.toUpperCase();
  const postmark = (
    stampCode ??
    (cityLabel === "PUNE" ? "PNQ" : deriveStampCode(cityLabel, 3))
  ).toUpperCase();

  const deg = resolveRotation(id, 4, rotate);
  const skyGradId = makeFilterId("postcard-sky", id, reactId);
  const artClipId = makeFilterId("postcard-art", id, reactId);
  const cityFontSize = cityLabel.length > 8 ? 26 : 33;

  return (
    <svg
      viewBox="0 0 264 176"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={{ transform: `rotate(${deg}deg)` }}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      <defs>
        <linearGradient id={skyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE6C4" />
          <stop offset="65%" stopColor="#F8C78E" />
          <stop offset="100%" stopColor="#EFA268" />
        </linearGradient>
        <clipPath id={artClipId}>
          <rect x="20" y="28" width="224" height="124" rx="5" />
        </clipPath>
      </defs>

      {/* Offset paper shadow */}
      <rect
        x="11"
        y="21"
        width="246"
        height="144"
        rx="8"
        fill={inkColor}
        opacity="0.18"
      />

      {/* Postcard card stock */}
      <rect
        x="8"
        y="17"
        width="246"
        height="144"
        rx="8"
        fill="#FAF4E8"
        stroke={inkColor}
        strokeWidth="2"
      />

      {/* Airmail top & bottom accent dashes */}
      <line
        x1="18"
        y1="23"
        x2="244"
        y2="23"
        stroke={color}
        strokeWidth="2.5"
        strokeDasharray="10 8"
      />
      <line
        x1="18"
        y1="155"
        x2="244"
        y2="155"
        stroke="#1E3A8A"
        strokeWidth="2.5"
        strokeDasharray="10 8"
      />

      {/* Stylized original Sahyadri hills & sunset scene */}
      <g clipPath={`url(#${artClipId})`}>
        <rect
          x="20"
          y="28"
          width="224"
          height="124"
          fill={`url(#${skyGradId})`}
        />
        {/* Warm sun disc */}
        <circle cx="176" cy="64" r="22" fill="#FFF7DF" opacity="0.92" />
        {/* Far hills */}
        <path
          d="M 18 122 Q 66 76 118 108 T 204 94 L 246 112 V 154 H 18 Z"
          fill="#2D5A52"
          opacity="0.6"
        />
        {/* Foreground hills */}
        <path
          d="M 18 134 Q 78 96 142 126 T 246 116 V 154 H 18 Z"
          fill="#1B433B"
        />
        {/* Heritage arch silhouette motif */}
        <path
          d="M 38 152 V 124 Q 48 112 58 124 V 152 Z M 64 152 V 124 Q 74 112 84 124 V 152 Z"
          fill="#14110F"
          opacity="0.35"
        />
      </g>

      <rect
        x="20"
        y="28"
        width="224"
        height="124"
        rx="5"
        fill="none"
        stroke={inkColor}
        strokeWidth="1.2"
        opacity="0.65"
      />

      {/* Mini perforated stamp + wavy cancellation mark in top-right */}
      <g opacity="0.9">
        <rect
          x="196"
          y="34"
          width="40"
          height="32"
          rx="2"
          fill="#FAF4E8"
          stroke={inkColor}
          strokeWidth="1.2"
          strokeDasharray="2.5 2"
        />
        <circle
          cx="216"
          cy="50"
          r="10"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
        <text
          x="216"
          y="53"
          textAnchor="middle"
          fill={inkColor}
          fontSize="7.5"
          fontWeight="700"
          letterSpacing="0.08em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {postmark}
        </text>
        <path
          d="M 176 42 Q 183 38 190 42 T 202 42 M 174 49 Q 181 45 188 49 T 200 49 M 176 56 Q 183 52 190 56 T 202 56"
          fill="none"
          stroke={inkColor}
          strokeWidth="1"
          opacity="0.55"
        />
      </g>

      {/* "Greetings from" script + bold city block lettering */}
      <text
        x="34"
        y="58"
        fill={inkColor}
        fontSize="18"
        fontWeight="700"
        transform="rotate(-4 34 58)"
        style={{
          fontFamily: "var(--font-caveat), 'Caveat', 'Segoe Script', cursive",
        }}
      >
        {greeting}
      </text>

      {/* Block shadow + foreground city headline */}
      <text
        x="36"
        y="99"
        fill={inkColor}
        fontSize={cityFontSize}
        fontWeight="700"
        letterSpacing="0.08em"
        opacity="0.85"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {cityLabel}
      </text>
      <text
        x="33"
        y="96"
        fill={color}
        stroke="#FAF4E8"
        strokeWidth="1.2"
        fontSize={cityFontSize}
        fontWeight="700"
        letterSpacing="0.08em"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {cityLabel}
      </text>

      {/* Translucent tape tab tucked at top edge */}
      <g transform="rotate(-3 132 14)">
        <rect
          x="104"
          y="3"
          width="56"
          height="20"
          rx="2"
          fill="#EDE2CA"
          fillOpacity="0.86"
          stroke="#C8B99E"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

export default Postcard;
