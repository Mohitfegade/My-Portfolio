import { useId } from "react";
import { isTodo, shouldRenderTodoValue } from "@/lib/todo";
import {
  deriveStampCode,
  getInkTurbulenceProps,
  makeFilterId,
  resolveRotation,
} from "./shared";

export interface RouteStampProps {
  id?: string;
  city?: string;
  text?: string;
  code?: string;
  region?: string;
  date?: string;
  direction?: "ORIGIN" | "TRANSIT" | "ARRIVAL" | string;
  variant?: "hex" | "ticket" | "oval";
  color?: string;
  rotate?: number;
  inkTexture?: boolean;
  ariaLabel?: string;
  className?: string;
}

const CITY_TRANSIT_CODES: Record<string, string> = {
  bamnod: "BMD",
  bhusawal: "BSL",
  pune: "PNQ",
};

function resolveCityCode(city: string, explicitCode?: string): string {
  if (explicitCode && !isTodo(explicitCode)) {
    return explicitCode.trim().toUpperCase().slice(0, 4);
  }
  const key = city.trim().toLowerCase();
  return CITY_TRANSIT_CODES[key] ?? deriveStampCode(city, 3);
}

/**
 * City transit / immigration visa stamp (e.g. Bamnod, Bhusawal, Pune).
 */
export function RouteStamp({
  id = "route-stamp",
  city,
  text,
  code,
  region = "MH · IN",
  date,
  direction = "TRANSIT",
  variant = "hex",
  color = "#0F766E",
  rotate,
  inkTexture = true,
  ariaLabel,
  className = "",
}: RouteStampProps) {
  const reactId = useId();
  const rawCity = (text ?? city ?? "PUNE").trim() || "PUNE";
  const cityLabel = isTodo(rawCity) ? "TODO" : rawCity.toUpperCase();
  const stationCode = isTodo(rawCity) ? "TBD" : resolveCityCode(rawCity, code);
  const showDate = Boolean(date && shouldRenderTodoValue(date));
  const dateLabel = showDate
    ? (isTodo(date) ? "TODO" : date!.toUpperCase())
    : "ENTRY";

  const deg = resolveRotation(id, 6, rotate);
  const filterId = makeFilterId("route-ink", id, reactId);
  const turb = getInkTurbulenceProps(`${id}-${cityLabel}`, "subtle");
  const cityFontSize = cityLabel.length > 9 ? 17 : 21;

  return (
    <svg
      viewBox="0 0 216 132"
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

      <g filter={inkTexture ? `url(#${filterId})` : undefined} opacity="0.92">
        {/* Outer & inner stamp border by variant */}
        {variant === "oval" ? (
          <>
            <ellipse
              cx="108"
              cy="66"
              rx="100"
              ry="58"
              fill="none"
              stroke={color}
              strokeWidth="2.8"
            />
            <ellipse
              cx="108"
              cy="66"
              rx="93"
              ry="51"
              fill="none"
              stroke={color}
              strokeWidth="1.2"
              strokeDasharray="4 2.5"
            />
          </>
        ) : variant === "ticket" ? (
          <>
            <path
              d="M 10 12 H 206 V 48 A 8 8 0 0 0 206 84 V 120 H 10 V 84 A 8 8 0 0 0 10 48 Z"
              fill="none"
              stroke={color}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <rect
              x="16"
              y="18"
              width="184"
              height="96"
              rx="4"
              fill="none"
              stroke={color}
              strokeWidth="1.1"
              strokeDasharray="4 2"
            />
          </>
        ) : (
          <>
            <path
              d="M 28 8 H 188 L 208 32 V 100 L 188 124 H 28 L 8 100 V 32 Z"
              fill="none"
              stroke={color}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M 32 14 H 184 L 201 34 V 98 L 184 118 H 32 L 15 98 V 34 Z"
              fill="none"
              stroke={color}
              strokeWidth="1.1"
              strokeDasharray="4 2.5"
            />
          </>
        )}

        {/* Top direction bar with transit chevrons */}
        <path
          d="M 42 33 L 48 37 L 42 41 M 49 33 L 55 37 L 49 41"
          fill="none"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="108"
          y="40"
          textAnchor="middle"
          fill={color}
          fontSize="9"
          fontWeight="700"
          letterSpacing="0.22em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {direction.toUpperCase()}
        </text>
        <path
          d="M 161 33 L 167 37 L 161 41 M 168 33 L 174 37 L 168 41"
          fill="none"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <line
          x1="30"
          y1="47"
          x2="186"
          y2="47"
          stroke={color}
          strokeWidth="1.2"
        />

        {/* City name & station code */}
        <text
          x="90"
          y="76"
          textAnchor="middle"
          fill={color}
          fontSize={cityFontSize}
          fontWeight="700"
          letterSpacing="0.08em"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {cityLabel}
        </text>

        <rect
          x="146"
          y="55"
          width="38"
          height="24"
          rx="3"
          fill="none"
          stroke={color}
          strokeWidth="1.6"
        />
        <text
          x="165"
          y="71"
          textAnchor="middle"
          fill={color}
          fontSize="11"
          fontWeight="700"
          letterSpacing="0.1em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {stationCode}
        </text>

        <line
          x1="30"
          y1="88"
          x2="186"
          y2="88"
          stroke={color}
          strokeWidth="1.2"
        />

        {/* Bottom region & date */}
        <text
          x="36"
          y="105"
          fill={color}
          fontSize="8.5"
          fontWeight="600"
          letterSpacing="0.14em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {region.toUpperCase().slice(0, 14)}
        </text>
        <text
          x="180"
          y="105"
          textAnchor="end"
          fill={color}
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.12em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {dateLabel.slice(0, 10)}
        </text>
      </g>
    </svg>
  );
}

export default RouteStamp;
