"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

/**
 * Full-bleed precision cutting mat measured dynamically against the viewport stage:
 * - Unit `c = stageHeight / 13.9` (~62.37px at 1918x867)
 * - Outer hairline frame inset: 7.7% L/R, max(8.1%, navHeight + 8px) top, 11.4% bottom
 * - Major grid every `c`, minor grid every `c/5`, ticks along all four inner edges
 * - Dynamic whole-cell column rulers 1..N (top 5.7%, bottom 90.5%) & rows 1..10 (L 6.4%, R 93.6%)
 */
export function DeskMat({ className = "" }: DeskMatProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [dims, setDims] = useState<StageDimensions>(INITIAL_DIMS);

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

    const majorXs: number[] = [];
    for (let k = 0; k <= colCount; k++) {
      majorXs.push(gridXStart + k * cPx);
    }

    const majorYs: number[] = [];
    for (let k = 0; k <= rowCount; k++) {
      majorYs.push(gridYStart + k * cPx);
    }

    const minorStep = cPx / 5;
    const minorXs: number[] = [];
    for (let x = gridXStart; x <= gridXStart + gridW + 0.5; x += minorStep) {
      minorXs.push(x);
    }

    const minorYs: number[] = [];
    for (let y = gridYStart; y <= gridYStart + gridH + 0.5; y += minorStep) {
      minorYs.push(y);
    }

    return {
      W,
      H,
      cPx,
      x1,
      x2,
      y1,
      y2,
      frameW,
      frameH,
      colCount,
      rowCount,
      gridXStart,
      gridYStart,
      majorXs,
      majorYs,
      minorXs,
      minorYs,
    };
  }, [dims]);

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
        {/* Outer hairline mat border — zero inner dark rectangle, zero corner crop marks */}
        <rect
          x={geometry.x1}
          y={geometry.y1}
          width={geometry.frameW}
          height={geometry.frameH}
          fill="none"
          stroke="rgba(255, 255, 255, 0.35)"
          strokeWidth={1}
        />

        {/* Faint sub-grid every c/5 (white 6%) */}
        <g stroke="rgba(255, 255, 255, 0.06)" strokeWidth={0.75}>
          {geometry.minorXs.map((x, idx) => (
            <line
              key={`mx-${idx}`}
              x1={x}
              y1={geometry.y1}
              x2={x}
              y2={geometry.y2}
            />
          ))}
          {geometry.minorYs.map((y, idx) => (
            <line
              key={`my-${idx}`}
              x1={geometry.x1}
              y1={y}
              x2={geometry.x2}
              y2={y}
            />
          ))}
        </g>

        {/* Major grid lines every c (white 22%) */}
        <g stroke="rgba(255, 255, 255, 0.22)" strokeWidth={0.9}>
          {geometry.majorXs.map((x, idx) => (
            <line
              key={`gx-${idx}`}
              x1={x}
              y1={geometry.y1}
              x2={x}
              y2={geometry.y2}
            />
          ))}
          {geometry.majorYs.map((y, idx) => (
            <line
              key={`gy-${idx}`}
              x1={geometry.x1}
              y1={y}
              x2={geometry.x2}
              y2={y}
            />
          ))}
        </g>

        {/* 5 minor ticks per cell along all four inner edges */}
        <g stroke="rgba(255, 255, 255, 0.34)" strokeWidth={0.9}>
          {geometry.minorXs.map((x, idx) => (
            <g key={`txm-${idx}`}>
              <line x1={x} y1={geometry.y1} x2={x} y2={geometry.y1 + 5} />
              <line x1={x} y1={geometry.y2 - 5} x2={x} y2={geometry.y2} />
            </g>
          ))}
          {geometry.minorYs.map((y, idx) => (
            <g key={`tym-${idx}`}>
              <line x1={geometry.x1} y1={y} x2={geometry.x1 + 5} y2={y} />
              <line x1={geometry.x2 - 5} y1={y} x2={geometry.x2} y2={y} />
            </g>
          ))}
        </g>

        {/* Bigger major ticks every c along all four inner edges */}
        <g stroke="rgba(255, 255, 255, 0.48)" strokeWidth={1.1}>
          {geometry.majorXs.map((x, idx) => (
            <g key={`txM-${idx}`}>
              <line x1={x} y1={geometry.y1} x2={x} y2={geometry.y1 + 10} />
              <line x1={x} y1={geometry.y2 - 10} x2={x} y2={geometry.y2} />
            </g>
          ))}
          {geometry.majorYs.map((y, idx) => (
            <g key={`tyM-${idx}`}>
              <line x1={geometry.x1} y1={y} x2={geometry.x1 + 10} y2={y} />
              <line x1={geometry.x2 - 10} y1={y} x2={geometry.x2} y2={y} />
            </g>
          ))}
        </g>

        {/* Top & bottom ruler column numbers 1..N (outside frame) */}
        <g
          fill="rgba(255, 255, 255, 0.55)"
          fontSize={13}
          textAnchor="middle"
          dominantBaseline="central"
          style={{
            fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
          }}
        >
          {Array.from({ length: geometry.colCount }, (_, k) => {
            const cx = geometry.gridXStart + (k + 0.5) * geometry.cPx;
            const num = String(k + 1);
            return (
              <g key={`rc-${k}`}>
                <text x={cx} y={(RULER_POS.topPct / 100) * geometry.H}>
                  {num}
                </text>
                <text x={cx} y={(RULER_POS.bottomPct / 100) * geometry.H}>
                  {num}
                </text>
              </g>
            );
          })}

          {/* Left & right ruler row numbers 1..10 */}
          {Array.from({ length: geometry.rowCount }, (_, k) => {
            const cy = geometry.gridYStart + (k + 0.5) * geometry.cPx;
            const num = String(k + 1);
            return (
              <g key={`rr-${k}`}>
                <text x={(RULER_POS.leftPct / 100) * geometry.W} y={cy}>
                  {num}
                </text>
                <text x={(RULER_POS.rightPct / 100) * geometry.W} y={cy}>
                  {num}
                </text>
              </g>
            );
          })}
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

      {/* Subtle 6% overlay film grain */}
      <div className="desk-mat-grain absolute inset-0" />
    </div>
  );
}

export default DeskMat;
