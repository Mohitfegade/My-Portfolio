"use client";

import { memo, type CSSProperties } from "react";
import {
  luminance,
  mix,
  normalizeHex,
  readableTextColor,
} from "@/lib/colorUtils";

export type CursorPillStyle = "solid" | "ink" | "outline";

export interface CursorTagProps {
  text: string;
  style?: CursorPillStyle;
  tone: string;
  textColor?: string;
  rotation?: number;
  arrow?: boolean;
  className?: string;
}

const INK_HEX = "#14110F" as const;
const CREAM_HEX = "#FFFDF8" as const;
const INK_BORDER_HEX = "#2A2A2A" as const;
const OUTLINE_MIN_CONTRAST = 3.2;
const CREAM_LUMINANCE = luminance(CREAM_HEX);

function contrastAgainstCream(hex: string): number {
  const lum = luminance(hex);
  const lighter = Math.max(lum, CREAM_LUMINANCE);
  const darker = Math.min(lum, CREAM_LUMINANCE);
  return (lighter + 0.05) / (darker + 0.05);
}

function getPillSurfaceStyle(
  variant: CursorPillStyle,
  tone: string,
  textColor?: string
): CSSProperties {
  const normalizedTone = normalizeHex(tone) ?? INK_HEX;

  if (variant === "ink") {
    return {
      backgroundColor: INK_HEX,
      color: CREAM_HEX,
      border: `1.5px solid ${INK_BORDER_HEX}`,
    };
  }

  if (variant === "outline") {
    const outlineText =
      contrastAgainstCream(normalizedTone) >= OUTLINE_MIN_CONTRAST
        ? normalizedTone
        : INK_HEX;

    return {
      backgroundColor: CREAM_HEX,
      color: outlineText,
      border: `1.5px solid ${INK_HEX}`,
    };
  }

  return {
    backgroundColor: normalizedTone,
    color: textColor ?? readableTextColor(normalizedTone),
    borderBottom: `2px solid ${mix(normalizedTone, INK_HEX, 0.35)}`,
  };
}

/**
 * Crisp flat-vector pill tag with optional multiplayer cursor arrow.
 * Positioned and animated externally by the BurstLayer wrapper.
 */
function CursorTagComponent({
  text,
  style = "solid",
  tone,
  textColor,
  rotation = 0,
  arrow = false,
  className,
}: CursorTagProps) {
  const pillStyle = getPillSurfaceStyle(style, tone, textColor);
  const rotationStyle: CSSProperties | undefined =
    rotation !== 0 ? { transform: `rotate(${rotation}deg)` } : undefined;

  const pillClassName = [
    "pointer-events-none inline-flex select-none items-center rounded-full px-[10px] py-[5px] font-mono text-[12px] font-semibold leading-none tracking-tight whitespace-nowrap sm:text-[13px]",
    !arrow ? className : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  if (!arrow) {
    return (
      <span
        aria-hidden="true"
        className={pillClassName}
        style={
          rotationStyle ? { ...pillStyle, ...rotationStyle } : pillStyle
        }
      >
        {text}
      </span>
    );
  }

  const normalizedTone = normalizeHex(tone) ?? INK_HEX;
  const arrowFill = style === "ink" ? INK_HEX : normalizedTone;
  const arrowStroke =
    style === "ink" || readableTextColor(arrowFill) === CREAM_HEX
      ? CREAM_HEX
      : INK_HEX;

  const wrapperClassName = [
    "pointer-events-none relative inline-flex select-none items-center",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span aria-hidden="true" className={wrapperClassName} style={rotationStyle}>
      <svg
        width="14"
        height="16"
        viewBox="0 0 14 16"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -left-2.5 -top-2.5 z-10 shrink-0"
      >
        <path
          d="M1.5 1.5L5.6 14.5L7.8 9.2L13 7.3L1.5 1.5Z"
          fill={arrowFill}
          stroke={arrowStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span className={pillClassName} style={pillStyle}>
        {text}
      </span>
    </span>
  );
}

export const CursorTag = memo(CursorTagComponent);
export const PillTag = CursorTag;

export default CursorTag;
