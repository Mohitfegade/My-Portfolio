"use client";

import { useId, useState } from "react";

export interface GlowWindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
}

export interface BuildingGlowProps {
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  intensity: number;
  color: string;
  windows?: readonly GlowWindowRect[];
  reducedMotion?: boolean;
  layer?: "back" | "front" | "all";
}

const WINDOW_BLOOM_PAD = 3;
const HALO_THRESHOLD = 0.3;
const EASE_OUT_EXPO = "cubic-bezier(0.22, 1, 0.36, 1)";

export function BuildingGlow({
  x,
  y,
  w,
  h,
  doorX,
  intensity,
  color,
  windows,
  reducedMotion = false,
  layer = "all",
}: BuildingGlowProps) {
  const rawId = useId();
  const clampedIntensity = Math.max(
    0,
    Math.min(1, Number.isFinite(intensity) ? intensity : 0)
  );

  const [prevIntensity, setPrevIntensity] = useState(clampedIntensity);
  const [isDecreasing, setIsDecreasing] = useState(false);

  if (clampedIntensity !== prevIntensity) {
    setIsDecreasing(clampedIntensity < prevIntensity);
    setPrevIntensity(clampedIntensity);
  }

  const renderBack = layer === "back" || layer === "all";
  const renderFront = layer === "front" || layer === "all";
  const hasWindows = Boolean(windows && windows.length > 0);

  if (layer === "front" && !hasWindows) {
    return null;
  }

  const showHalo = renderBack && clampedIntensity > HALO_THRESHOLD;
  const shouldPulse = clampedIntensity >= 0.99 && !reducedMotion;

  const transitionDuration = reducedMotion
    ? "200ms"
    : isDecreasing
      ? "600ms"
      : "450ms";
  const opacityTransition = `opacity ${transitionDuration} ${EASE_OUT_EXPO}`;

  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const haloGradientId = `building-glow-halo-${safeId}`;

  const haloColor = color || "var(--town-glow-active, #FFB347)";
  const groundGlowFill = `var(--town-glow-active, ${color || "#FFB347"})`;
  const windowGlowFill = `var(--town-window-core, ${color || "#FFE9B0"})`;

  const baseY = y + h;
  const centerX = x + w / 2;
  const centerY = y + h / 2;
  const haloRx = w * 1.3;
  const haloRy = Math.max(h * 0.95, w * 0.75);

  return (
    <g
      data-glow-part="true"
      aria-hidden="true"
      className={shouldPulse ? "town-glow-pulse" : undefined}
      style={{ pointerEvents: "none" }}
    >
      {showHalo && (
        <>
          <defs>
            <radialGradient id={haloGradientId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={haloColor} stopOpacity={1} />
              <stop offset="45%" stopColor={haloColor} stopOpacity={0.5} />
              <stop offset="100%" stopColor={haloColor} stopOpacity={0} />
            </radialGradient>
          </defs>
          <ellipse
            cx={centerX}
            cy={centerY}
            rx={haloRx}
            ry={haloRy}
            fill={`url(#${haloGradientId})`}
            data-fast-fade="true"
            style={{
              opacity: 0.55 * clampedIntensity,
              willChange: "opacity",
              transition: opacityTransition,
            }}
          />
        </>
      )}

      {renderBack && (
        <>
          <polygon
            points={`${doorX - 18},${baseY} ${doorX + 18},${baseY} ${doorX + 48},${baseY + 46} ${doorX - 48},${baseY + 46}`}
            fill={groundGlowFill}
            data-fast-fade="true"
            style={{
              opacity: 0.26 * clampedIntensity,
              willChange: "opacity",
              transition: opacityTransition,
            }}
          />
          <ellipse
            cx={doorX}
            cy={baseY + 28}
            rx={52}
            ry={16}
            fill={groundGlowFill}
            data-fast-fade="true"
            style={{
              opacity: 0.34 * clampedIntensity,
              willChange: "opacity",
              transition: opacityTransition,
            }}
          />
        </>
      )}

      {renderFront &&
        hasWindows &&
        windows!.map((win, idx) => (
          <rect
            key={`${idx}-${win.x}-${win.y}`}
            x={win.x - WINDOW_BLOOM_PAD}
            y={win.y - WINDOW_BLOOM_PAD}
            width={win.width + WINDOW_BLOOM_PAD * 2}
            height={win.height + WINDOW_BLOOM_PAD * 2}
            rx={(win.rx ?? 0) + WINDOW_BLOOM_PAD}
            fill={windowGlowFill}
            data-fast-fade="true"
            style={{
              opacity: 0.22 * clampedIntensity,
              willChange: "opacity",
              transition: opacityTransition,
            }}
          />
        ))}
    </g>
  );
}

export default BuildingGlow;
