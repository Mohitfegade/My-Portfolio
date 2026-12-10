import type { ReactNode } from "react";

export type GlyphName =
  | "star4"
  | "star8"
  | "asterisk"
  | "sparkLines"
  | "circle"
  | "ring"
  | "dotTrio"
  | "triangle"
  | "square"
  | "diamond"
  | "plus"
  | "heart"
  | "play"
  | "note"
  | "notes"
  | "bubble"
  | "braces"
  | "brackets"
  | "angle"
  | "terminal"
  | "branch"
  | "commit"
  | "merge"
  | "check"
  | "bolt"
  | "orbit"
  | "hexagon"
  | "leaf"
  | "rocket"
  | "wave"
  | "camera"
  | "thumb"
  | "bell"
  | "film"
  | "playhead"
  | "cube"
  | "arrows"
  | "globe"
  | "link"
  | "inBadge"
  | "arrowRight"
  | "question";

export const GLYPH_NAMES: readonly GlyphName[] = [
  "star4",
  "star8",
  "asterisk",
  "sparkLines",
  "circle",
  "ring",
  "dotTrio",
  "triangle",
  "square",
  "diamond",
  "plus",
  "heart",
  "play",
  "note",
  "notes",
  "bubble",
  "braces",
  "brackets",
  "angle",
  "terminal",
  "branch",
  "commit",
  "merge",
  "check",
  "bolt",
  "orbit",
  "hexagon",
  "leaf",
  "rocket",
  "wave",
  "camera",
  "thumb",
  "bell",
  "film",
  "playhead",
  "cube",
  "arrows",
  "globe",
  "link",
  "inBadge",
  "arrowRight",
  "question",
] as const;

export interface BurstGlyphProps {
  name: GlyphName;
  size?: number; // 18-34px (default 24)
  color?: string; // defaults to "currentColor"
  accent?: string; // optional secondary flat highlight/fill
  outline?: boolean; // optional 1.5px ink outline around cream-filled glyph shapes
  className?: string;
}

const INK = "#14110F";
const CREAM = "#FFFDF8";
const OUTLINE_STROKE_WIDTH = 1.5;

const LIGHT_COLORS = new Set([
  "#fffdf8",
  "#faf7f2",
  "#ffffff",
  "#fff",
  "white",
  "var(--surface)",
  "var(--bg)",
]);

function getContrastDetailColor(color: string, accent?: string): string {
  if (accent) return accent;
  return LIGHT_COLORS.has(color.trim().toLowerCase()) ? INK : CREAM;
}

function filledShapeProps(color: string, outline: boolean) {
  if (!outline) {
    return { fill: color };
  }
  return {
    fill: color,
    stroke: INK,
    strokeWidth: OUTLINE_STROKE_WIDTH,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    paintOrder: "stroke fill",
  };
}

function StrokedPath({
  d,
  color,
  strokeWidth = 2,
  outline = false,
}: {
  d: string;
  color: string;
  strokeWidth?: number;
  outline?: boolean;
}) {
  return (
    <>
      {outline && (
        <path
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={strokeWidth + OUTLINE_STROKE_WIDTH * 1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

interface GlyphRenderContext {
  color: string;
  accent?: string;
  outline: boolean;
}

const GLYPH_RENDERERS: Record<GlyphName, (ctx: GlyphRenderContext) => ReactNode> = {
  star4: ({ color, accent, outline }) => (
    <>
      <path
        d="M12 2 Q14.2 9.8 22 12 Q14.2 14.2 12 22 Q9.8 14.2 2 12 Q9.8 9.8 12 2 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="12" cy="12" r="2.2" fill={accent} />}
    </>
  ),

  star8: ({ color, accent, outline }) => (
    <>
      <path
        d="M12 2 L13.91 7.38 L19.07 4.93 L16.62 10.09 L22 12 L16.62 13.91 L19.07 19.07 L13.91 16.62 L12 22 L10.09 16.62 L4.93 19.07 L7.38 13.91 L2 12 L7.38 10.09 L4.93 4.93 L10.09 7.38 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="12" cy="12" r="2.4" fill={accent} />}
    </>
  ),

  asterisk: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M12 3 V21 M4.2 7.5 L19.8 16.5 M19.8 7.5 L4.2 16.5"
        color={color}
        strokeWidth={2.75}
        outline={outline}
      />
      {accent && <circle cx="12" cy="12" r="2.5" fill={accent} />}
    </>
  ),

  sparkLines: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M12 2.5 V6.5 M12 17.5 V21.5 M2.5 12 H6.5 M17.5 12 H21.5"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <StrokedPath
        d="M5.3 5.3 L8.1 8.1 M18.7 5.3 L15.9 8.1 M5.3 18.7 L8.1 15.9 M18.7 18.7 L15.9 15.9"
        color={accent ?? color}
        strokeWidth={2.1}
        outline={outline}
      />
    </>
  ),

  circle: ({ color, accent, outline }) => (
    <>
      <circle cx="12" cy="12" r="8.5" {...filledShapeProps(color, outline)} />
      {accent && <circle cx="12" cy="12" r="3.2" fill={accent} />}
    </>
  ),

  ring: ({ color, accent, outline }) => (
    <>
      <path
        d="M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 Z M12 6.8 A5.2 5.2 0 1 1 12 17.2 A5.2 5.2 0 1 1 12 6.8 Z"
        fillRule="evenodd"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="12" cy="12" r="2.2" fill={accent} />}
    </>
  ),

  dotTrio: ({ color, accent, outline }) => (
    <>
      <circle
        cx="12"
        cy="6.5"
        r="3.2"
        {...filledShapeProps(accent ?? color, outline)}
      />
      <circle cx="6.8" cy="16" r="3.2" {...filledShapeProps(color, outline)} />
      <circle cx="17.2" cy="16" r="3.2" {...filledShapeProps(color, outline)} />
    </>
  ),

  triangle: ({ color, accent, outline }) => (
    <>
      <path
        d="M10.9 4.4 Q12 2.6 13.1 4.4 L20.4 17.6 Q21.4 19.5 19.2 19.5 L4.8 19.5 Q2.6 19.5 3.6 17.6 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="12" cy="14" r="2.2" fill={accent} />}
    </>
  ),

  square: ({ color, accent, outline }) => (
    <>
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="3"
        {...filledShapeProps(color, outline)}
      />
      {accent && <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill={accent} />}
    </>
  ),

  diamond: ({ color, accent, outline }) => (
    <>
      <path
        d="M12 2.5 L21.5 12 L12 21.5 L2.5 12 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <path d="M12 7.5 L16.5 12 L12 16.5 L7.5 12 Z" fill={accent} />}
    </>
  ),

  plus: ({ color, accent, outline }) => (
    <>
      <path
        d="M9.5 5.5 A2.5 2.5 0 0 1 14.5 5.5 V9.5 H18.5 A2.5 2.5 0 0 1 18.5 14.5 H14.5 V18.5 A2.5 2.5 0 0 1 9.5 18.5 V14.5 H5.5 A2.5 2.5 0 0 1 5.5 9.5 H9.5 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="12" cy="12" r="2.2" fill={accent} />}
    </>
  ),

  heart: ({ color, accent, outline }) => (
    <>
      <path
        d="M12 20.5 C12 20.5 3.5 15 3.5 9.2 C3.5 6.1 5.9 4 8.7 4 C10.4 4 11.4 4.8 12 5.8 C12.6 4.8 13.6 4 15.3 4 C18.1 4 20.5 6.1 20.5 9.2 C20.5 15 12 20.5 12 20.5 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && (
        <path
          d="M6.8 9 C6.8 7.7 7.7 6.8 9 6.8"
          fill="none"
          stroke={accent}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
    </>
  ),

  play: ({ color, accent, outline }) => (
    <>
      <path
        d="M7 5.2 C7 4.2 8.1 3.6 8.9 4.1 L19.4 10.9 C20.2 11.4 20.2 12.6 19.4 13.1 L8.9 19.9 C8.1 20.4 7 19.8 7 18.8 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <path d="M10 9.2 L15 12 L10 14.8 Z" fill={accent} />}
    </>
  ),

  note: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M11 17 V5.4 C11 4.6 11.8 4.2 12.6 4.6 C15 5.6 17.2 6.8 18 9.2"
        color={accent ?? color}
        strokeWidth={2.3}
        outline={outline}
      />
      <ellipse
        cx="8.2"
        cy="17.2"
        rx="3.7"
        ry="2.8"
        transform="rotate(-16 8.2 17.2)"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="8.2" cy="17.2" r="1.25" fill={accent} />}
    </>
  ),

  notes: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M9.2 17 V6.2 L19.2 4.5 V15.2"
        color={color}
        strokeWidth={2.2}
        outline={outline}
      />
      <StrokedPath
        d="M9.2 6.2 L19.2 4.5"
        color={accent ?? color}
        strokeWidth={2.8}
        outline={outline}
      />
      <ellipse
        cx="6.4"
        cy="17.4"
        rx="3.2"
        ry="2.4"
        transform="rotate(-16 6.4 17.4)"
        {...filledShapeProps(color, outline)}
      />
      <ellipse
        cx="16.4"
        cy="15.7"
        rx="3.2"
        ry="2.4"
        transform="rotate(-16 16.4 15.7)"
        {...filledShapeProps(color, outline)}
      />
    </>
  ),

  bubble: ({ color, accent, outline }) => {
    const bodyD =
      "M4.5 5.5 H19.5 A2.5 2.5 0 0 1 22 8 V15 A2.5 2.5 0 0 1 19.5 17.5 H9.5 L5.5 20.5 V17.5 H4.5 A2.5 2.5 0 0 1 2 15 V8 A2.5 2.5 0 0 1 4.5 5.5 Z";
    const dotsHoleD =
      "M6.75 11.5 a1.25 1.25 0 1 0 2.5 0 a1.25 1.25 0 1 0 -2.5 0 M10.75 11.5 a1.25 1.25 0 1 0 2.5 0 a1.25 1.25 0 1 0 -2.5 0 M14.75 11.5 a1.25 1.25 0 1 0 2.5 0 a1.25 1.25 0 1 0 -2.5 0";

    if (accent) {
      return (
        <>
          <path d={bodyD} {...filledShapeProps(color, outline)} />
          <circle cx="8" cy="11.5" r="1.25" fill={accent} />
          <circle cx="12" cy="11.5" r="1.25" fill={accent} />
          <circle cx="16" cy="11.5" r="1.25" fill={accent} />
        </>
      );
    }

    return (
      <path
        d={`${bodyD} ${dotsHoleD}`}
        fillRule="evenodd"
        {...filledShapeProps(color, outline)}
      />
    );
  },

  braces: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M9 4.5 C7 4.5 6.5 5.5 6.5 7 V9.8 C6.5 11 5.5 12 4.5 12 C5.5 12 6.5 13 6.5 14.2 V17 C6.5 18.5 7 19.5 9 19.5 M15 4.5 C17 4.5 17.5 5.5 17.5 7 V9.8 C17.5 11 18.5 12 19.5 12 C18.5 12 17.5 13 17.5 14.2 V17 C17.5 18.5 17 19.5 15 19.5"
        color={color}
        strokeWidth={2.2}
        outline={outline}
      />
      {accent && <circle cx="12" cy="12" r="1.6" fill={accent} />}
    </>
  ),

  brackets: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M9.5 4.5 H6 V19.5 H9.5 M14.5 4.5 H18 V19.5 H14.5"
        color={color}
        strokeWidth={2.2}
        outline={outline}
      />
      {accent && <circle cx="12" cy="12" r="1.6" fill={accent} />}
    </>
  ),

  angle: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M8 8 L3.5 12 L8 16 M16 8 L20.5 12 L16 16"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <StrokedPath
        d="M13.5 5.5 L10.5 18.5"
        color={accent ?? color}
        strokeWidth={2.1}
        outline={outline}
      />
    </>
  ),

  terminal: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M4.5 7 L10.5 12 L4.5 17"
        color={color}
        strokeWidth={2.3}
        outline={outline}
      />
      <StrokedPath
        d="M12.5 17 H19.5"
        color={accent ?? color}
        strokeWidth={2.3}
        outline={outline}
      />
    </>
  ),

  branch: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M6.5 7.5 V16.5 M17.5 9 C17.5 12.5 12 13 6.5 15"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <circle cx="6.5" cy="5.5" r="2.3" {...filledShapeProps(color, outline)} />
      <circle cx="6.5" cy="18.5" r="2.3" {...filledShapeProps(color, outline)} />
      <circle
        cx="17.5"
        cy="7"
        r="2.3"
        {...filledShapeProps(accent ?? color, outline)}
      />
    </>
  ),

  commit: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M3 12 H7.5 M16.5 12 H21"
        color={color}
        strokeWidth={2.2}
        outline={outline}
      />
      {outline && (
        <circle
          cx="12"
          cy="12"
          r="4.5"
          fill="none"
          stroke={INK}
          strokeWidth={2.2 + OUTLINE_STROKE_WIDTH * 1.6}
        />
      )}
      <circle
        cx="12"
        cy="12"
        r="4.5"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
      />
      {accent && <circle cx="12" cy="12" r="2" fill={accent} />}
    </>
  ),

  merge: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M6.5 7.5 V16.5 M17.5 15.5 C17.5 12 12 11 6.5 9"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <circle cx="6.5" cy="5.5" r="2.3" {...filledShapeProps(color, outline)} />
      <circle cx="6.5" cy="18.5" r="2.3" {...filledShapeProps(color, outline)} />
      <circle
        cx="17.5"
        cy="17.5"
        r="2.3"
        {...filledShapeProps(accent ?? color, outline)}
      />
    </>
  ),

  check: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M4.5 12.5 L9.5 17.5 L19.5 6.5"
        color={color}
        strokeWidth={2.6}
        outline={outline}
      />
      {accent && <circle cx="19" cy="16.5" r="1.8" fill={accent} />}
    </>
  ),

  bolt: ({ color, accent, outline }) => (
    <>
      <path
        d="M13.5 2.5 L5 13.5 H11.5 L10.5 21.5 L19 10.5 H12.5 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <path d="M12.4 6.5 L8.6 12 H12.2 Z" fill={accent} />}
    </>
  ),

  orbit: ({ color, accent, outline }) => (
    <>
      {outline && (
        <>
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4"
            transform="rotate(45 12 12)"
            fill="none"
            stroke={INK}
            strokeWidth={1.85 + OUTLINE_STROKE_WIDTH * 1.6}
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4"
            transform="rotate(-45 12 12)"
            fill="none"
            stroke={INK}
            strokeWidth={1.85 + OUTLINE_STROKE_WIDTH * 1.6}
          />
        </>
      )}
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="4"
        transform="rotate(45 12 12)"
        fill="none"
        stroke={color}
        strokeWidth={1.85}
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="4"
        transform="rotate(-45 12 12)"
        fill="none"
        stroke={color}
        strokeWidth={1.85}
      />
      <circle
        cx="12"
        cy="12"
        r="2.4"
        {...filledShapeProps(accent ?? color, outline && !accent)}
      />
    </>
  ),

  hexagon: ({ color, accent, outline }) => (
    <>
      <path
        d="M12 2.5 L20.2 7.25 V16.75 L12 21.5 L3.8 16.75 V7.25 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && (
        <path
          d="M12 7 L16.3 9.5 V14.5 L12 17 L7.7 14.5 V9.5 Z"
          fill={accent}
        />
      )}
    </>
  ),

  leaf: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M4 20 L8.2 15.8"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <path
        d="M19.5 4.5 C12.5 4.5 6 8.2 5.5 16.5 C5.5 17.5 6.5 18.5 7.5 18.5 C15.8 18 19.5 11.5 19.5 4.5 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && (
        <path
          d="M8.5 15.5 C11 13 13.5 10.5 16 8"
          fill="none"
          stroke={accent}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
    </>
  ),

  rocket: ({ color, accent, outline }) => {
    const bodyD =
      "M12 2.5 C15.5 5.5 16.8 10 16.5 15 L19 17.5 L16 18.5 L14.5 17 H9.5 L8 18.5 L5 17.5 L7.5 15 C7.2 10 8.5 5.5 12 2.5 Z";
    const windowHoleD = "M10 9.5 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0";

    if (accent) {
      return (
        <>
          <path d={bodyD} {...filledShapeProps(color, outline)} />
          <circle cx="12" cy="9.5" r="2" fill={accent} />
          <path d="M10.5 18.5 L12 22 L13.5 18.5 Z" fill={accent} />
        </>
      );
    }

    return (
      <path
        d={`${bodyD} ${windowHoleD}`}
        fillRule="evenodd"
        {...filledShapeProps(color, outline)}
      />
    );
  },

  wave: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M2.5 12 C5 6.5 8.5 6.5 12 12 C15.5 17.5 19 17.5 21.5 12"
        color={color}
        strokeWidth={2.4}
        outline={outline}
      />
      {accent && (
        <StrokedPath
          d="M5 17 C7 14 9.5 14 12 17"
          color={accent}
          strokeWidth={1.8}
          outline={outline}
        />
      )}
    </>
  ),

  camera: ({ color, accent, outline }) => {
    const bodyD =
      "M8.5 5 H15.5 L17 7 H19.5 A2 2 0 0 1 21.5 9 V17.5 A2 2 0 0 1 19.5 19.5 H4.5 A2 2 0 0 1 2.5 17.5 V9 A2 2 0 0 1 4.5 7 H7 Z";
    const lensHoleD = "M8.8 13 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0";

    if (accent) {
      return (
        <>
          <path d={bodyD} {...filledShapeProps(color, outline)} />
          <circle cx="12" cy="13" r="3.2" fill={accent} />
          <circle cx="17.8" cy="9.8" r="1.1" fill={accent} />
        </>
      );
    }

    return (
      <path
        d={`${bodyD} ${lensHoleD}`}
        fillRule="evenodd"
        {...filledShapeProps(color, outline)}
      />
    );
  },

  thumb: ({ color, accent, outline }) => (
    <>
      <rect
        x="3"
        y="10.5"
        width="3.2"
        height="9"
        rx="1.2"
        {...filledShapeProps(accent ?? color, outline)}
      />
      <path
        d="M7.5 10.5 L11.5 4 C12.6 4 13.5 4.9 13.5 6 V9.5 H18.2 C19.6 9.5 20.6 10.8 20.3 12.1 L19.1 17.6 C18.8 18.7 17.9 19.5 16.7 19.5 H7.5 Z"
        {...filledShapeProps(color, outline)}
      />
    </>
  ),

  bell: ({ color, accent, outline }) => (
    <>
      <circle cx="12" cy="3.3" r="1.2" {...filledShapeProps(color, outline)} />
      <path
        d="M12 3.8 C8.5 3.8 6 6.4 6 9.8 V14 L4.2 16.2 C3.9 16.6 4.2 17.2 4.7 17.2 H19.3 C19.8 17.2 20.1 16.6 19.8 16.2 L18 14 V9.8 C18 6.4 15.5 3.8 12 3.8 Z"
        {...filledShapeProps(color, outline)}
      />
      <path
        d="M9.5 18.4 A2.6 2.6 0 0 0 14.5 18.4 Z"
        {...filledShapeProps(accent ?? color, outline)}
      />
    </>
  ),

  film: ({ color, accent, outline }) => {
    const frameD =
      "M5 4.5 H19 A2 2 0 0 1 21 6.5 V17.5 A2 2 0 0 1 19 19.5 H5 A2 2 0 0 1 3 17.5 V6.5 A2 2 0 0 1 5 4.5 Z";
    const holesD =
      "M4.6 6.8 H6.4 V8.8 H4.6 Z M4.6 11 H6.4 V13 H4.6 Z M4.6 15.2 H6.4 V17.2 H4.6 Z M17.6 6.8 H19.4 V8.8 H17.6 Z M17.6 11 H19.4 V13 H17.6 Z M17.6 15.2 H19.4 V17.2 H17.6 Z";
    const screenHoleD = "M8.2 7 H15.8 V17 H8.2 Z";

    if (accent) {
      return (
        <>
          <path
            d={`${frameD} ${holesD}`}
            fillRule="evenodd"
            {...filledShapeProps(color, outline)}
          />
          <rect x="8.2" y="7" width="7.6" height="10" rx="1" fill={accent} />
        </>
      );
    }

    return (
      <path
        d={`${frameD} ${holesD} ${screenHoleD}`}
        fillRule="evenodd"
        {...filledShapeProps(color, outline)}
      />
    );
  },

  playhead: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M12 13 V21"
        color={color}
        strokeWidth={2.4}
        outline={outline}
      />
      <path
        d="M6.5 3.5 H17.5 A1.5 1.5 0 0 1 19 5 V9.5 L12 14 L5 9.5 V5 A1.5 1.5 0 0 1 6.5 3.5 Z"
        {...filledShapeProps(color, outline)}
      />
      {accent && <circle cx="12" cy="8.2" r="1.8" fill={accent} />}
    </>
  ),

  cube: ({ color, accent, outline }) => (
    <>
      {outline ? (
        <>
          <path
            d="M12 3 L19.8 7.5 V16.5 L12 21 L4.2 16.5 V7.5 Z"
            {...filledShapeProps(color, true)}
          />
          {accent && (
            <path d="M12 3 L19.8 7.5 L12 12 L4.2 7.5 Z" fill={accent} />
          )}
          <path
            d="M4.2 7.5 L12 12 L19.8 7.5 M12 12 V21"
            fill="none"
            stroke={INK}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          {accent && (
            <path d="M12 3 L19.8 7.5 L12 12 L4.2 7.5 Z" fill={accent} />
          )}
          <StrokedPath
            d="M12 3 L19.8 7.5 V16.5 L12 21 L4.2 16.5 V7.5 Z M4.2 7.5 L12 12 L19.8 7.5 M12 12 V21"
            color={color}
            strokeWidth={1.9}
          />
        </>
      )}
    </>
  ),

  arrows: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M4.5 8.5 H19 M15.5 5 L19.5 8.5 L15.5 12"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <StrokedPath
        d="M19.5 15.5 H5 M8.5 12 L4.5 15.5 L8.5 19"
        color={accent ?? color}
        strokeWidth={2.1}
        outline={outline}
      />
    </>
  ),

  globe: ({ color, accent, outline }) => (
    <>
      {outline && (
        <>
          <circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke={INK}
            strokeWidth={1.9 + OUTLINE_STROKE_WIDTH * 1.6}
          />
          <ellipse
            cx="12"
            cy="12"
            rx="4.2"
            ry="9"
            fill="none"
            stroke={INK}
            strokeWidth={1.9 + OUTLINE_STROKE_WIDTH * 1.6}
          />
        </>
      )}
      <StrokedPath
        d="M3 12 H21"
        color={color}
        strokeWidth={1.9}
        outline={outline}
      />
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke={color}
        strokeWidth={1.9}
      />
      <ellipse
        cx="12"
        cy="12"
        rx="4.2"
        ry="9"
        fill="none"
        stroke={accent ?? color}
        strokeWidth={1.9}
      />
    </>
  ),

  link: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M10.5 13.5 A3.5 3.5 0 0 0 15.4 13.5 L18.2 10.7 A3.5 3.5 0 0 0 13.3 5.8 L11.7 7.4"
        color={color}
        strokeWidth={2.1}
        outline={outline}
      />
      <StrokedPath
        d="M13.5 10.5 A3.5 3.5 0 0 0 8.6 10.5 L5.8 13.3 A3.5 3.5 0 0 0 10.7 18.2 L12.3 16.6"
        color={accent ?? color}
        strokeWidth={2.1}
        outline={outline}
      />
    </>
  ),

  inBadge: ({ color, accent, outline }) => {
    const innerColor = getContrastDetailColor(color, accent);
    return (
      <>
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="4"
          {...filledShapeProps(color, outline)}
        />
        <circle cx="7.8" cy="8" r="1.3" fill={innerColor} />
        <rect
          x="6.6"
          y="10.5"
          width="2.4"
          height="6.9"
          rx="0.6"
          fill={innerColor}
        />
        <path
          d="M11.2 17.4 V11.6 C11.2 11 11.7 10.5 12.3 10.5 C12.9 10.5 13.4 10.9 13.5 11.5 C14.1 10.8 15 10.5 16 10.5 C17.8 10.5 18.8 11.7 18.8 13.8 V17.4 H16.4 V14 C16.4 13 15.9 12.5 15 12.5 C14.1 12.5 13.6 13.1 13.6 14.1 V17.4 Z"
          fill={innerColor}
        />
      </>
    );
  },

  arrowRight: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M4 12 H19.5"
        color={accent ?? color}
        strokeWidth={2.3}
        outline={outline}
      />
      <StrokedPath
        d="M13.5 6 L19.5 12 L13.5 18"
        color={color}
        strokeWidth={2.3}
        outline={outline}
      />
    </>
  ),

  question: ({ color, accent, outline }) => (
    <>
      <StrokedPath
        d="M8.8 8.2 C8.8 6 10.4 4.5 12.2 4.5 C14.2 4.5 15.6 5.8 15.6 7.7 C15.6 9.5 14.1 10.3 12.9 11.1 C12.2 11.6 12 12.2 12 13.4"
        color={color}
        strokeWidth={2.4}
        outline={outline}
      />
      <circle
        cx="12"
        cy="17.8"
        r="1.45"
        {...filledShapeProps(accent ?? color, outline && !accent)}
      />
    </>
  ),
};

/**
 * Original flat-vector SVG glyph library for Skills bursts and micro-badges.
 */
export function BurstGlyph({
  name,
  size = 24,
  color = "currentColor",
  accent,
  outline = false,
  className,
}: BurstGlyphProps) {
  const renderGlyph = GLYPH_RENDERERS[name];

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {renderGlyph({ color, accent, outline })}
    </svg>
  );
}

export default BurstGlyph;
