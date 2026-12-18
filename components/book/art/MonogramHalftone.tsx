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

const CELL_SIZE = 10;
const SVG_W = GRID_COLS * CELL_SIZE;
const SVG_H = GRID_ROWS * CELL_SIZE;

function buildMFCellsPath(): string {
  const parts: string[] = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    let col = 0;
    while (col < GRID_COLS) {
      if (!isInsideMF(col, row)) {
        col += 1;
        continue;
      }
      const startCol = col;
      while (col < GRID_COLS && isInsideMF(col, row)) {
        col += 1;
      }
      const x = startCol * CELL_SIZE;
      const y = row * CELL_SIZE;
      const w = (col - startCol) * CELL_SIZE;
      parts.push(`M${x} ${y}h${w}v${CELL_SIZE}h-${w}Z`);
    }
  }
  return parts.join("");
}

const MF_CELLS_PATH = buildMFCellsPath();

export function MonogramHalftone({
  variant = "cover",
  widthC = CLOSED_BOOK_C.monogramWidth,
  className = "",
}: MonogramHalftoneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `mf-dots-grad-${uid}`;
  const patId = `mf-dots-pat-${uid}`;
  const maskId = `mf-dots-mask-${uid}`;

  const dotRadius = variant === "debossed" ? 3.15 : 3.45;

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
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
            stopOpacity={variant === "debossed" ? 0.48 : 0.95}
          />
          <stop
            offset="55%"
            stopColor={variant === "debossed" ? "#A6B2D4" : "#B8C3DE"}
            stopOpacity={variant === "debossed" ? 0.36 : 0.69}
          />
          <stop
            offset="100%"
            stopColor={variant === "debossed" ? "#68769E" : "#7E8CB8"}
            stopOpacity={variant === "debossed" ? 0.26 : 0.47}
          />
        </linearGradient>

        <pattern
          id={patId}
          width={CELL_SIZE}
          height={CELL_SIZE}
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx={CELL_SIZE / 2}
            cy={CELL_SIZE / 2}
            r={dotRadius}
            fill="#FFFFFF"
          />
        </pattern>

        <mask id={maskId}>
          <path d={MF_CELLS_PATH} fill={`url(#${patId})`} />
        </mask>
      </defs>

      <rect
        x={0}
        y={0}
        width={SVG_W}
        height={SVG_H}
        fill={`url(#${gradId})`}
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

export default MonogramHalftone;
