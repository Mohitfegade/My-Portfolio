import { useId } from "react";
import { CLOSED_BOOK_C, c } from "@/lib/story/stageUnits";

export interface MonogramHalftoneProps {
  variant?: "cover" | "debossed";
  widthC?: number;
  className?: string;
}

/**
 * Original halftone-grid "MF" monogram SVG (SPEC 2):
 * Built from discrete circular dots on a geometric 26x18 grid inside two crisp
 * letterforms ("M" and "F"), shaded diagonally from bright pearl cream top-left
 * to cool muted slate bottom-right. Zero third-party Z/Google artwork.
 */
const GRID_COLS = 25;
const GRID_ROWS = 17;

function isInsideMF(col: number, row: number): boolean {
  // Left letter: "M" across cols 0..12, rows 0..16
  if (col >= 0 && col <= 12) {
    const inLeftStem = col <= 2;
    const inRightStem = col >= 10 && col <= 12;
    // Two diagonal arms meeting at center col 6, row 10
    const leftDiagY = col * 1.45;
    const rightDiagY = (12 - col) * 1.45;
    const inLeftDiag =
      col >= 2 && col <= 6 && row >= leftDiagY - 1.6 && row <= leftDiagY + 1.8;
    const inRightDiag =
      col >= 6 && col <= 10 && row >= rightDiagY - 1.6 && row <= rightDiagY + 1.8;
    return inLeftStem || inRightStem || inLeftDiag || inRightDiag;
  }

  // Gap columns 13..14
  if (col < 15) return false;

  // Right letter: "F" across cols 15..24, rows 0..16
  const fx = col - 15; // 0..9
  const inStem = fx <= 2;
  const inTopBar = row <= 2;
  const inMidBar = row >= 7 && row <= 9 && fx <= 7;
  return inStem || inTopBar || inMidBar;
}

export function MonogramHalftone({
  variant = "cover",
  widthC = CLOSED_BOOK_C.monogramWidth,
  className = "",
}: MonogramHalftoneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `mf-dots-grad-${uid}`;

  const cell = 10;
  const svgW = GRID_COLS * cell;
  const svgH = GRID_ROWS * cell;

  const dots: Array<{ cx: number; cy: number; r: number; op: number }> = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (!isInsideMF(col, row)) continue;
      // Diagonal falloff from top-left (brightest, largest dots) to bottom-right (dimmest)
      const diag = (col / (GRID_COLS - 1) + row / (GRID_ROWS - 1)) / 2;
      const radius = variant === "debossed" ? 3.55 - diag * 0.9 : 3.9 - diag * 1.15;
      const opacity = variant === "debossed" ? 0.48 - diag * 0.22 : 0.95 - diag * 0.48;
      dots.push({
        cx: col * cell + cell / 2,
        cy: row * cell + cell / 2,
        r: Math.max(2.1, radius),
        op: Math.max(0.22, opacity),
      });
    }
  }

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      aria-hidden="true"
      className={className}
      style={{
        width: c(widthC),
        height: "auto",
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop
            offset="0%"
            stopColor={variant === "debossed" ? "#DCE2F2" : "#F4F1E8"}
          />
          <stop
            offset="55%"
            stopColor={variant === "debossed" ? "#A6B2D4" : "#B8C3DE"}
          />
          <stop
            offset="100%"
            stopColor={variant === "debossed" ? "#68769E" : "#7E8CB8"}
          />
        </linearGradient>
      </defs>

      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.cx}
          cy={d.cy}
          r={d.r}
          fill={`url(#${gradId})`}
          fillOpacity={d.op}
        />
      ))}
    </svg>
  );
}

export default MonogramHalftone;
