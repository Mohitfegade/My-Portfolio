import { useId } from "react";
import { isTodo, shouldRenderTodoValue } from "@/lib/todo";
import {
  deriveStampCode,
  getInkTurbulenceProps,
  makeFilterId,
  resolveRotation,
} from "./shared";

export interface RoleStampProps {
  id?: string;
  role?: string;
  text?: string;
  organization?: string;
  year?: string;
  code?: string;
  status?: string;
  color?: string;
  rotate?: number;
  inkTexture?: boolean;
  ariaLabel?: string;
  className?: string;
}

function splitRoleLines(label: string): [string, string | null] {
  const upper = label.trim().toUpperCase();
  if (upper.length <= 15) {
    return [upper, null];
  }
  const words = upper.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return [upper.slice(0, 15), upper.slice(15) || null];
  }

  let bestIdx = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const first = words.slice(0, i).join(" ");
    const second = words.slice(i).join(" ");
    const diff = Math.abs(first.length - second.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return [words.slice(0, bestIdx).join(" "), words.slice(bestIdx).join(" ")];
}

/**
 * Text-only passport role visa stamp (zero trademarked brand logos).
 */
export function RoleStamp({
  id = "role-stamp",
  role,
  text,
  organization,
  year,
  code,
  status = "ROLE VISA",
  color = "#1E3A8A",
  rotate,
  inkTexture = true,
  ariaLabel,
  className = "",
}: RoleStampProps) {
  const reactId = useId();
  const displayRole = (text ?? role ?? "BUILDER").trim() || "BUILDER";
  const isRoleTodo = isTodo(displayRole);
  const [lineOne, lineTwo] = splitRoleLines(isRoleTodo ? "TODO" : displayRole);

  const badgeCode = (code ?? deriveStampCode(displayRole, 3)).toUpperCase();
  const showOrg = Boolean(organization && shouldRenderTodoValue(organization));
  const orgLabel = showOrg
    ? (isTodo(organization) ? "ORG · TODO" : organization!.toUpperCase())
    : "COMMUNITY";

  const showYear = Boolean(year && shouldRenderTodoValue(year));
  const yearLabel = showYear
    ? (isTodo(year) ? "TODO" : year!.toUpperCase())
    : "PASS";

  const deg = resolveRotation(id, 4.5, rotate);
  const filterId = makeFilterId("role-ink", id, reactId);
  const turb = getInkTurbulenceProps(`${id}-${displayRole}`, "subtle");
  const titleFontSize =
    Math.max(lineOne.length, lineTwo?.length ?? 0) > 15 ? 13.5 : 16;

  return (
    <svg
      viewBox="0 0 248 132"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={{ transform: `rotate(${deg}deg)` }}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      {inkTexture && (
        <defs>
          <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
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

      <g
        filter={inkTexture ? `url(#${filterId})` : undefined}
        opacity="0.92"
        color={color}
      >
        {/* Chamfered passport visa outer & inner security frames */}
        <path
          d="M 14 6 H 234 L 242 14 V 118 L 234 126 H 14 L 6 118 V 14 Z"
          fill="none"
          stroke={color}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M 18 12 H 230 L 236 18 V 114 L 230 120 H 18 L 12 114 V 18 Z"
          fill="none"
          stroke={color}
          strokeWidth="1.1"
          strokeDasharray="4 2.5"
        />

        {/* Left vertical code column */}
        <line
          x1="56"
          y1="12"
          x2="56"
          y2="120"
          stroke={color}
          strokeWidth="1.4"
          strokeDasharray="3 2"
        />
        <rect
          x="19"
          y="22"
          width="30"
          height="20"
          rx="2.5"
          fill="none"
          stroke={color}
          strokeWidth="1.4"
        />
        <text
          x="34"
          y="36"
          textAnchor="middle"
          fill={color}
          fontSize="10.5"
          fontWeight="700"
          letterSpacing="0.08em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {badgeCode}
        </text>

        {/* Geometric passport rosette (purely abstract, zero brand marks) */}
        <circle
          cx="34"
          cy="70"
          r="11"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
        <path
          d="M 34 61 L 36.4 67.6 L 43 70 L 36.4 72.4 L 34 79 L 31.6 72.4 L 25 70 L 31.6 67.6 Z"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <text
          x="34"
          y="104"
          textAnchor="middle"
          fill={color}
          fontSize="7"
          fontWeight="600"
          letterSpacing="0.14em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          LEG
        </text>

        {/* Top header bar */}
        <text
          x="68"
          y="29"
          fill={color}
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.2em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {status.toUpperCase()}
        </text>
        <line
          x1="68"
          y1="35"
          x2="226"
          y2="35"
          stroke={color}
          strokeWidth="1.2"
        />

        {/* Role title (text-only) */}
        <text
          x="68"
          y={lineTwo ? "58" : "68"}
          fill={color}
          fontSize={titleFontSize}
          fontWeight="700"
          letterSpacing="0.06em"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {lineOne}
        </text>
        {lineTwo && (
          <text
            x="68"
            y="78"
            fill={color}
            fontSize={titleFontSize}
            fontWeight="700"
            letterSpacing="0.06em"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            {lineTwo}
          </text>
        )}

        {/* Bottom metadata strip */}
        <line
          x1="68"
          y1="91"
          x2="226"
          y2="91"
          stroke={color}
          strokeWidth="1"
          opacity="0.7"
        />
        <text
          x="68"
          y="107"
          fill={color}
          fontSize="9"
          fontWeight="600"
          letterSpacing="0.1em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {orgLabel.slice(0, 18)}
        </text>
        <rect
          x="182"
          y="96"
          width="44"
          height="16"
          rx="2"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
        <text
          x="204"
          y="107"
          textAnchor="middle"
          fill={color}
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.08em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {yearLabel.slice(0, 6)}
        </text>
      </g>
    </svg>
  );
}

export default RoleStamp;
