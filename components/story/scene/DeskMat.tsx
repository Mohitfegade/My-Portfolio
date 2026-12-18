"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { C_DIVISOR, MAT_INSETS, RULER_POS } from "@/lib/story/stageUnits";
import "./scene.css";

interface StageDimensions {
  width: number;
  height: number;
  navHeight: number;
}

const INITIAL_DIMS: StageDimensions = {
  width: 1918,
  height: 867,
  navHeight: 62,
};

export interface DeskMatProps {
  className?: string;
}

function fmt(n: number): string {
  return n.toFixed(2);
}

/**
 * Full-bleed precision cutting mat measured dynamically against the viewport stage:
 * - Unit `c = stageHeight / 13.9` (~62.37px at 1918x867)
 * - Outer hairline frame inset: 7.7% L/R, max(8.1%, navHeight + 8px) top, 11.4% bottom
 * - Major grid every `c`, minor grid every `c/5`, ticks along all four inner edges
 *   rendered via compact repeating SVG `<pattern>` tiles
 * - Dynamic whole-cell column rulers 1..N (top 5.7%, bottom 90.5%) & rows 1..10 (L 6.4%, R 93.6%)
 */
export function DeskMat({ className = "" }: DeskMatProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [dims, setDims] = useState<StageDimensions>(INITIAL_DIMS);
  const rawId = useId();
  const idPrefix = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const rootStyle = getComputedStyle(document.documentElement);
      const rawNav = parseFloat(rootStyle.getPropertyValue("--nav-height")) || 62;

      setDims((prev) =>
        Math.abs(prev.width - rect.width) < 1 &&
        Math.abs(prev.height - rect.height) < 1 &&
        Math.abs(prev.navHeight - rawNav) < 1
          ? prev
          : {
              width: rect.width,
              height: rect.height,
              navHeight: rawNav,
            },
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geometry = useMemo(() => {
    const { width: W, height: H, navHeight } = dims;
    const cPx = H / C_DIVISOR;

    const x1 = (MAT_INSETS.leftPct / 100) * W;
    const x2 = (1 - MAT_INSETS.rightPct / 100) * W;
    const y1 = Math.max((MAT_INSETS.topPct / 100) * H, navHeight + 8);
    const y2 = (1 - MAT_INSETS.bottomPct / 100) * H;
    const frameW = Math.max(0, x2 - x1);
    const frameH = Math.max(0, y2 - y1);

    const colCount = Math.max(1, Math.floor(frameW / cPx));
    const gridW = colCount * cPx;
    const gridXStart = x1 + (frameW - gridW) / 2;

    const rowCount = Math.min(RULER_POS.rowCount, Math.max(1, Math.floor(frameH / cPx)));
    const gridH = rowCount * cPx;
    const gridYStart = y1 + (frameH - gridH) / 2;

    const minorStep = cPx / 5;
    const minorGridSegments: string[] = [];
    const tickHMinorSegments: string[] = [];
    const tickVMinorSegments: string[] = [];

    for (let i = 1; i < 5; i++) {
      const offset = fmt(i * minorStep);
      minorGridSegments.push(`M ${offset} 0 V ${cPx} M 0 ${offset} H ${cPx}`);
      tickHMinorSegments.push(
        `M ${offset} 0 V 5 M ${offset} ${fmt(frameH - 5)} V ${frameH}`,
      );
      tickVMinorSegments.push(
        `M 0 ${offset} H 5 M ${fmt(frameW - 5)} ${offset} H ${frameW}`,
      );
    }

    const majorGridPath = `M 0 0 V ${cPx} M ${cPx} 0 V ${cPx} M 0 0 H ${cPx} M 0 ${cPx} H ${cPx}`;
    const tickHMajorPath = `M 0 0 V 10 M 0 ${fmt(frameH - 10)} V ${frameH} M ${cPx} 0 V 10 M ${cPx} ${fmt(frameH - 10)} V ${frameH}`;
    const tickVMajorPath = `M 0 0 H 10 M ${fmt(frameW - 10)} 0 H ${frameW} M 0 ${cPx} H 10 M ${fmt(frameW - 10)} ${cPx} H ${frameW}`;

    const tickHStart = Math.max(x1, gridXStart - 0.6);
    const tickHWidth = Math.max(0, Math.min(x2, gridXStart + gridW + 0.6) - tickHStart);
    const tickVStart = Math.max(y1, gridYStart - 0.6);
    const tickVHeight = Math.max(0, Math.min(y2, gridYStart + gridH + 0.6) - tickVStart);

    const colCenters = Array.from({ length: colCount }, (_, k) => ({
      label: String(k + 1),
      cx: gridXStart + (k + 0.5) * cPx,
    }));

    const rowCenters = Array.from({ length: rowCount }, (_, k) => ({
      label: String(k + 1),
      cy: gridYStart + (k + 0.5) * cPx,
    }));

    return {
      W,
      H,
      cPx,
      x1,
      y1,
      frameW,
      frameH,
      gridXStart,
      gridYStart,
      minorGridPath: minorGridSegments.join(" "),
      majorGridPath,
      tickHMinorPath: tickHMinorSegments.join(" "),
      tickHMajorPath,
      tickVMinorPath: tickVMinorSegments.join(" "),
      tickVMajorPath,
      tickHStart,
      tickHWidth,
      tickVStart,
      tickVHeight,
      colCenters,
      rowCenters,
      topRulerY: (RULER_POS.topPct / 100) * H,
      bottomRulerY: (RULER_POS.bottomPct / 100) * H,
      leftRulerX: (RULER_POS.leftPct / 100) * W,
      rightRulerX: (RULER_POS.rightPct / 100) * W,
    };
  }, [dims]);

  const gridPatternId = `mat-grid-${idPrefix}`;
  const tickHPatternId = `mat-tick-h-${idPrefix}`;
  const tickVPatternId = `mat-tick-v-${idPrefix}`;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 select-none overflow-hidden ${className}`.trim()}
    >
      <svg
        viewBox={`0 0 ${geometry.W} ${geometry.H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={gridPatternId}
            width={geometry.cPx}
            height={geometry.cPx}
            x={geometry.gridXStart}
            y={geometry.gridYStart}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={geometry.minorGridPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth={0.75}
            />
            <path
              d={geometry.majorGridPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.22)"
              strokeWidth={0.9}
            />
          </pattern>

          <pattern
            id={tickHPatternId}
            width={geometry.cPx}
            height={geometry.frameH}
            x={geometry.gridXStart}
            y={geometry.y1}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={geometry.tickHMinorPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.34)"
              strokeWidth={0.9}
            />
            <path
              d={geometry.tickHMajorPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.48)"
              strokeWidth={1.1}
            />
          </pattern>

          <pattern
            id={tickVPatternId}
            width={geometry.frameW}
            height={geometry.cPx}
            x={geometry.x1}
            y={geometry.gridYStart}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={geometry.tickVMinorPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.34)"
              strokeWidth={0.9}
            />
            <path
              d={geometry.tickVMajorPath}
              fill="none"
              stroke="rgba(255, 255, 255, 0.48)"
              strokeWidth={1.1}
            />
          </pattern>
        </defs>

        {/* Major + minor grid and outer hairline mat border */}
        <rect
          x={geometry.x1}
          y={geometry.y1}
          width={geometry.frameW}
          height={geometry.frameH}
          fill={`url(#${gridPatternId})`}
          stroke="rgba(255, 255, 255, 0.35)"
          strokeWidth={1}
        />

        {/* Top & bottom inner-edge ticks (5 minor + 1 major per cell) */}
        <rect
          x={geometry.tickHStart}
          y={geometry.y1}
          width={geometry.tickHWidth}
          height={geometry.frameH}
          fill={`url(#${tickHPatternId})`}
        />

        {/* Left & right inner-edge ticks (5 minor + 1 major per cell) */}
        <rect
          x={geometry.x1}
          y={geometry.tickVStart}
          width={geometry.frameW}
          height={geometry.tickVHeight}
          fill={`url(#${tickVPatternId})`}
        />

        {/* One single <text> row/column per edge for ruler numbers */}
        <g
          fill="rgba(255, 255, 255, 0.55)"
          fontSize={13}
          textAnchor="middle"
          dominantBaseline="central"
          style={{
            fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
          }}
        >
          <text y={geometry.topRulerY}>
            {geometry.colCenters.map((col) => (
              <tspan key={`t-${col.label}`} x={col.cx} y={geometry.topRulerY}>
                {col.label}
              </tspan>
            ))}
          </text>
          <text y={geometry.bottomRulerY}>
            {geometry.colCenters.map((col) => (
              <tspan key={`b-${col.label}`} x={col.cx} y={geometry.bottomRulerY}>
                {col.label}
              </tspan>
            ))}
          </text>
          <text x={geometry.leftRulerX}>
            {geometry.rowCenters.map((row) => (
              <tspan key={`l-${row.label}`} x={geometry.leftRulerX} y={row.cy}>
                {row.label}
              </tspan>
            ))}
          </text>
          <text x={geometry.rightRulerX}>
            {geometry.rowCenters.map((row) => (
              <tspan key={`r-${row.label}`} x={geometry.rightRulerX} y={row.cy}>
                {row.label}
              </tspan>
            ))}
          </text>
        </g>

        {/* Bottom-left caption (SPEC 1): 7.7% left, 94% top */}
        <text
          x={geometry.x1}
          y={0.94 * geometry.H}
          textAnchor="start"
          dominantBaseline="central"
          fill="rgba(255, 255, 255, 0.55)"
          fontSize={12}
          style={{
            fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
            letterSpacing: "0.14em",
          }}
        >
          MOHIT FEGADE · PORTFOLIO
        </text>
      </svg>

      {/* Subtle static tiled film grain */}
      <div className="desk-mat-grain absolute inset-0" />
    </div>
  );
}

export default DeskMat;
