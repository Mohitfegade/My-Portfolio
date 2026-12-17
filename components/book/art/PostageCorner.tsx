import { isTodo } from "@/lib/todo";
import { resolveRotation } from "./shared";

export type CornerPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface PostageCornerProps {
  id?: string;
  variant?: "corner" | "frame";
  corner?: CornerPosition;
  text?: string;
  color?: string;
  paperColor?: string;
  accentColor?: string;
  rotate?: number;
  ariaLabel?: string;
  className?: string;
}

function buildPerforatedFramePath(): string {
  const pitch = 12;
  const cols = 15; // 15 * 12 = 180
  const rows = 19; // 19 * 12 = 228
  const x0 = 10;
  const y0 = 6;
  const x1 = x0 + cols * pitch; // 190
  const y1 = y0 + rows * pitch; // 234

  const segs: string[] = [`M ${x0} ${y0}`];

  for (let i = 0; i < cols; i += 1) {
    const sx = x0 + i * pitch;
    segs.push(`L ${sx + 2} ${y0} A 4 4 0 0 0 ${sx + 10} ${y0} L ${sx + 12} ${y0}`);
  }
  for (let j = 0; j < rows; j += 1) {
    const sy = y0 + j * pitch;
    segs.push(`L ${x1} ${sy + 2} A 4 4 0 0 0 ${x1} ${sy + 10} L ${x1} ${sy + 12}`);
  }
  for (let i = 0; i < cols; i += 1) {
    const sx = x1 - i * pitch;
    segs.push(`L ${sx - 2} ${y1} A 4 4 0 0 0 ${sx - 10} ${y1} L ${sx - 12} ${y1}`);
  }
  for (let j = 0; j < rows; j += 1) {
    const sy = y1 - j * pitch;
    segs.push(`L ${x0} ${sy - 2} A 4 4 0 0 0 ${x0} ${sy - 10} L ${x0} ${sy - 12}`);
  }

  segs.push("Z");
  return segs.join(" ");
}

function buildCornerStampPath(): string {
  const pitch = 12;
  const count = 8; // 8 * 12 = 96
  const xStart = 12;
  const yTop = 12;
  const xRight = 108;
  const yBottom = 108;

  const segs: string[] = [`M ${xStart} ${yTop}`];

  // Top perforated edge (left -> right)
  for (let i = 0; i < count; i += 1) {
    const sx = xStart + i * pitch;
    segs.push(`L ${sx + 2} ${yTop} A 4 4 0 0 0 ${sx + 10} ${yTop} L ${sx + 12} ${yTop}`);
  }
  // Right perforated edge (top -> bottom)
  for (let j = 0; j < count; j += 1) {
    const sy = yTop + j * pitch;
    segs.push(
      `L ${xRight} ${sy + 2} A 4 4 0 0 0 ${xRight} ${sy + 10} L ${xRight} ${sy + 12}`,
    );
  }
  // Inner L-cutout back to start
  segs.push(`L 82 ${yBottom} L 82 38 L ${xStart} 38 Z`);
  return segs.join(" ");
}

const FRAME_PATH = buildPerforatedFramePath();
const CORNER_PATH = buildCornerStampPath();

const CORNER_ROTATION: Record<CornerPosition, number> = {
  "top-right": 0,
  "bottom-right": 90,
  "bottom-left": 180,
  "top-left": 270,
};

/**
 * Perforated postage-stamp corner accent or full 4-sided stamp frame SVG.
 */
export function PostageCorner({
  id = "postage-corner",
  variant = "corner",
  corner = "top-right",
  text,
  color = "#14110F",
  paperColor = "#FAF7F2",
  accentColor = "#FF6A13",
  rotate,
  ariaLabel,
  className = "",
}: PostageCornerProps) {
  const cleanText =
    text && !isTodo(text) ? text.trim().toUpperCase().slice(0, 14) : undefined;
  const deg = resolveRotation(id, 0, rotate);

  if (variant === "frame") {
    return (
      <svg
        viewBox="0 0 200 240"
        role={ariaLabel ? "img" : undefined}
        aria-label={ariaLabel}
        aria-hidden={ariaLabel ? undefined : true}
        focusable="false"
        style={deg !== 0 ? { transform: `rotate(${deg}deg)` } : undefined}
        className={`select-none overflow-visible ${className}`.trim()}
      >
        {/* Subtle paper shadow */}
        <path
          d={FRAME_PATH}
          transform="translate(2 3)"
          fill={color}
          opacity="0.14"
        />

        {/* Perforated stamp body */}
        <path
          d={FRAME_PATH}
          fill={paperColor}
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Inner border */}
        <rect
          x="22"
          y="18"
          width="156"
          height="204"
          fill="none"
          stroke={color}
          strokeWidth="1.2"
        />
        <rect
          x="26"
          y="22"
          width="148"
          height="196"
          fill="none"
          stroke={accentColor}
          strokeWidth="0.9"
          strokeDasharray="3 2.5"
          opacity="0.7"
        />

        {cleanText && (
          <text
            x="100"
            y="211"
            textAnchor="middle"
            fill={color}
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.18em"
            style={{ fontFamily: "var(--font-mono), monospace" }}
          >
            {cleanText}
          </text>
        )}
      </svg>
    );
  }

  const cornerAngle = CORNER_ROTATION[corner];

  return (
    <svg
      viewBox="0 0 120 120"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={deg !== 0 ? { transform: `rotate(${deg}deg)` } : undefined}
      className={`select-none overflow-visible ${className}`.trim()}
    >
      <g transform={`rotate(${cornerAngle} 60 60)`}>
        <path
          d={CORNER_PATH}
          transform="translate(1.5 2)"
          fill={color}
          opacity="0.14"
        />
        <path
          d={CORNER_PATH}
          fill={paperColor}
          stroke={color}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Inner L accent hairline */}
        <path
          d="M 18 22 H 98 V 102"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
        {/* Corner postage rosette */}
        <circle
          cx="95"
          cy="25"
          r="5"
          fill="none"
          stroke={color}
          strokeWidth="1.1"
        />
        <circle cx="95" cy="25" r="1.6" fill={accentColor} />
      </g>

      {cleanText && (
        <text
          x={corner.includes("left") ? "34" : "86"}
          y={corner.includes("top") ? "30" : "96"}
          textAnchor="middle"
          fill={color}
          fontSize="7"
          fontWeight="700"
          letterSpacing="0.12em"
          style={{ fontFamily: "var(--font-mono), monospace" }}
        >
          {cleanText.slice(0, 8)}
        </text>
      )}
    </svg>
  );
}

export default PostageCorner;
