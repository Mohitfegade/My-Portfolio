import { c } from "@/lib/story/stageUnits";

export interface SpineStitchesProps {
  visible?: boolean;
  variant?: "light" | "ink";
  className?: string;
}

/**
 * Six saddle-stitch thread groups down the center book spine crease.
 */
export function SpineStitches({
  visible = true,
  variant = "light",
  className = "",
}: SpineStitchesProps) {
  if (!visible) return null;

  const groups = 6;
  const stroke =
    variant === "light" ? "rgba(255, 253, 248, 0.74)" : "rgba(20, 17, 15, 0.44)";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 left-1/2 z-[22] -translate-x-1/2 ${className}`.trim()}
      style={{ width: c(0.18) }}
    >
      <svg viewBox="0 0 12 650" className="h-full w-full" aria-hidden="true">
        {Array.from({ length: groups }, (_, g) => {
          const groupTop = 44 + g * ((650 - 88) / (groups - 1));
          return (
            <line
              key={g}
              x1="6"
              y1={groupTop - 10}
              x2="6"
              y2={groupTop + 10}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
          );
        })}
      </svg>
    </div>
  );
}

export default SpineStitches;
