import { useId } from "react";

export interface MfMonogramProps {
  variant?: "debossed" | "ink" | "cream";
  className?: string;
  sizePx?: number;
}

/**
 * Original halftone MF monogram crest — zero external marks or third-party trademarks.
 */
export function MfMonogram({
  variant = "debossed",
  className = "",
  sizePx,
}: MfMonogramProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const dotsId = `mf-halftone-${uid}`;
  const ringStroke =
    variant === "debossed"
      ? "rgba(235, 228, 212, 0.34)"
      : variant === "cream"
        ? "rgba(250, 247, 242, 0.85)"
        : "rgba(20, 17, 15, 0.85)";
  const glyphFill =
    variant === "debossed"
      ? "rgba(235, 228, 212, 0.38)"
      : variant === "cream"
        ? "#FAF7F2"
        : "#14110F";
  const shadowFill =
    variant === "debossed" ? "rgba(6, 10, 18, 0.68)" : "rgba(255, 106, 19, 0.25)";

  return (
    <svg
      viewBox="0 0 140 140"
      aria-hidden="true"
      className={className}
      style={
        sizePx
          ? {
              width: `calc(${sizePx} * var(--u, 1px))`,
              height: `calc(${sizePx} * var(--u, 1px))`,
            }
          : undefined
      }
    >
      <defs>
        <pattern
          id={dotsId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="3" cy="3" r="1.45" fill={glyphFill} opacity="0.58" />
        </pattern>
      </defs>

      {/* Outer passport seal ring */}
      <circle
        cx="70"
        cy="70"
        r="62"
        fill="none"
        stroke={ringStroke}
        strokeWidth="1.5"
      />
      <circle
        cx="70"
        cy="70"
        r="54"
        fill="none"
        stroke={ringStroke}
        strokeWidth="1"
        strokeDasharray="3 4"
      />

      {/* Halftone backdrop disc */}
      <circle cx="70" cy="70" r="46" fill={`url(#${dotsId})`} />

      {/* Cardinal compass pips */}
      <line x1="70" y1="8" x2="70" y2="15" stroke={ringStroke} strokeWidth="1.5" />
      <line x1="70" y1="125" x2="70" y2="132" stroke={ringStroke} strokeWidth="1.5" />
      <line x1="8" y1="70" x2="15" y2="70" stroke={ringStroke} strokeWidth="1.5" />
      <line x1="125" y1="70" x2="132" y2="70" stroke={ringStroke} strokeWidth="1.5" />

      {/* Letterpress shadow offset */}
      <text
        x="71.5"
        y="83.5"
        textAnchor="middle"
        fill={shadowFill}
        fontSize="44"
        fontWeight="700"
        letterSpacing="3"
        style={{ fontFamily: "var(--font-anton), Georgia, serif" }}
      >
        MF
      </text>

      {/* Main MF geometric serif-condensed monogram */}
      <text
        x="70"
        y="82"
        textAnchor="middle"
        fill={glyphFill}
        fontSize="44"
        fontWeight="700"
        letterSpacing="3"
        style={{ fontFamily: "var(--font-anton), Georgia, serif" }}
      >
        MF
      </text>
    </svg>
  );
}

export default MfMonogram;
