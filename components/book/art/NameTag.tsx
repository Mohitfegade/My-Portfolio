import { useId } from "react";
import { isTodo } from "@/lib/todo";
import { makeFilterId, resolveRotation } from "./shared";

export interface NameTagProps {
  id?: string;
  name?: string;
  text?: string;
  greeting?: string;
  subtitle?: string;
  color?: string;
  inkColor?: string;
  rotate?: number;
  ariaLabel?: string;
  className?: string;
}

/**
 * Classic "HELLO my name is" adhesive sticker with Caveat handwriting font.
 */
export function NameTag({
  id = "name-tag",
  name,
  text,
  greeting = "HELLO",
  subtitle = "my name is",
  color = "#FF6A13",
  inkColor = "#14110F",
  rotate,
  ariaLabel,
  className = "",
}: NameTagProps) {
  const reactId = useId();
  const rawName = (text ?? name ?? "MOHIT").trim() || "MOHIT";
  const displayName = isTodo(rawName) ? "TODO" : rawName;
  const deg = resolveRotation(id, 5, rotate);
  const clipId = makeFilterId("nametag-clip", id, reactId);
  const nameFontSize =
    displayName.length <= 7
      ? 42
      : displayName.length <= 11
        ? 34
        : displayName.length <= 15
          ? 27
          : 22;

  return (
    <svg
      viewBox="0 0 248 164"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={{ transform: `rotate(${deg}deg)` }}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="8" y="8" width="232" height="148" rx="14" />
        </clipPath>
      </defs>

      {/* Sticker offset drop shadow */}
      <rect
        x="11"
        y="12"
        width="232"
        height="148"
        rx="14"
        fill={inkColor}
        opacity="0.18"
      />

      {/* Die-cut paper sticker card */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="8" y="8" width="232" height="148" fill="#FFFDF8" />

        {/* Colored header banner */}
        <rect x="8" y="8" width="232" height="58" fill={color} />
        <text
          x="124"
          y="39"
          textAnchor="middle"
          fill="#FFFDF8"
          fontSize="26"
          fontWeight="700"
          letterSpacing="0.14em"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {greeting.toUpperCase()}
        </text>
        <text
          x="124"
          y="56"
          textAnchor="middle"
          fill="#FFFDF8"
          fontSize="12"
          fontWeight="600"
          letterSpacing="0.12em"
          style={{ fontFamily: "var(--font-sans), sans-serif" }}
        >
          {subtitle}
        </text>

        {/* Faint ruled handwriting guide */}
        <line
          x1="24"
          y1="122"
          x2="224"
          y2="122"
          stroke="#E5DEC9"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />

        {/* Handwritten name in Caveat */}
        <text
          x="124"
          y="115"
          textAnchor="middle"
          fill={inkColor}
          fontSize={nameFontSize}
          fontWeight="700"
          transform="rotate(-2.2 124 106)"
          style={{
            fontFamily:
              "var(--font-caveat), 'Caveat', 'Segoe Script', cursive",
          }}
        >
          {displayName}
        </text>

        {/* Bottom sticker trim bar */}
        <rect x="8" y="138" width="232" height="18" fill={color} />
      </g>

      {/* Crisp die-cut border & subtle top-right corner peel sheen */}
      <rect
        x="8"
        y="8"
        width="232"
        height="148"
        rx="14"
        fill="none"
        stroke={inkColor}
        strokeWidth="2.2"
      />
      <path
        d="M 218 8 L 240 30 L 222 26 Z"
        fill="#FFFDF8"
        opacity="0.32"
      />
    </svg>
  );
}

export default NameTag;
