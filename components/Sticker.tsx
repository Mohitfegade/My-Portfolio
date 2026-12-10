"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { ChapterTheme } from "@/lib/colorUtils";
import type { StickerName } from "@/types/journey";

export interface StickerProps {
  name: StickerName;
  size?: number;
  rotate?: number;
  theme?: ChapterTheme;
  reducedMotion?: boolean;
  className?: string;
}

interface StickerEntry {
  el: HTMLElement;
  baseRotate: number;
  curX: number;
  curY: number;
  curR: number;
  tgtX: number;
  tgtY: number;
  tgtR: number;
}

const activeStickers = new Set<StickerEntry>();
let stickerRafId: number | null = null;
let lastStickerTs = 0;

function tickStickerLoop(ts: number) {
  const dt =
    lastStickerTs === 0 ? 1 / 60 : Math.min((ts - lastStickerTs) / 1000, 0.05);
  lastStickerTs = ts;
  const alpha = 1 - Math.exp(-12 * dt);

  for (const entry of activeStickers) {
    entry.curX += (entry.tgtX - entry.curX) * alpha;
    entry.curY += (entry.tgtY - entry.curY) * alpha;
    entry.curR += (entry.tgtR - entry.curR) * alpha;

    const settled =
      Math.abs(entry.tgtX - entry.curX) < 0.08 &&
      Math.abs(entry.tgtY - entry.curY) < 0.08 &&
      Math.abs(entry.tgtR - entry.curR) < 0.05;

    if (settled) {
      entry.curX = entry.tgtX;
      entry.curY = entry.tgtY;
      entry.curR = entry.tgtR;
      activeStickers.delete(entry);
    }

    entry.el.style.setProperty("--st-x", `${entry.curX.toFixed(2)}px`);
    entry.el.style.setProperty("--st-y", `${entry.curY.toFixed(2)}px`);
    entry.el.style.setProperty(
      "--st-r",
      `${(entry.baseRotate + entry.curR).toFixed(2)}deg`,
    );
  }

  if (activeStickers.size > 0) {
    stickerRafId = window.requestAnimationFrame(tickStickerLoop);
  } else {
    stickerRafId = null;
    lastStickerTs = 0;
  }
}

function scheduleStickerTick(entry: StickerEntry) {
  activeStickers.add(entry);
  if (stickerRafId === null && typeof window !== "undefined") {
    stickerRafId = window.requestAnimationFrame(tickStickerLoop);
  }
}

function renderStickerArtwork(
  name: StickerName,
  accentColor: string,
) {
  const ink = "#14110F";
  const cream = "#FFFDF8";
  const mutedBody = "#E9E3DA";

  switch (name) {
    case "trophy":
      return (
        <g>
          <path
            d="M22 16 H58 V30 C58 42 50 50 40 50 C30 50 22 42 22 30 Z"
            fill={accentColor}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M22 20 H14 C12 20 12 32 22 34 M58 20 H66 C68 20 68 32 58 34"
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect x="36" y="50" width="8" height="10" fill={ink} />
          <rect
            x="26"
            y="60"
            width="28"
            height="8"
            rx="3"
            fill={cream}
            stroke={ink}
            strokeWidth="2.5"
          />
        </g>
      );
    case "mic":
      return (
        <g>
          <rect
            x="29"
            y="12"
            width="22"
            height="34"
            rx="11"
            fill={cream}
            stroke={ink}
            strokeWidth="2.5"
          />
          <line x1="34" y1="22" x2="46" y2="22" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="34" y1="29" x2="46" y2="29" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <line x1="34" y1="36" x2="46" y2="36" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M22 36 C22 47 30 54 40 54 C50 54 58 47 58 36"
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line x1="40" y1="54" x2="40" y2="66" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="29" y1="66" x2="51" y2="66" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    case "badge":
      return (
        <g>
          <rect
            x="33"
            y="10"
            width="14"
            height="10"
            rx="3"
            fill={accentColor}
            stroke={ink}
            strokeWidth="2.2"
          />
          <rect
            x="14"
            y="18"
            width="52"
            height="50"
            rx="8"
            fill={cream}
            stroke={ink}
            strokeWidth="2.5"
          />
          <rect x="14" y="18" width="52" height="14" rx="8" fill={ink} />
          <rect x="14" y="25" width="52" height="7" fill={ink} />
          <circle cx="28" cy="48" r="6" fill={accentColor} />
          <rect x="39" y="43" width="19" height="4" rx="2" fill={ink} />
          <rect x="39" y="51" width="14" height="4" rx="2" fill={ink} opacity="0.45" />
        </g>
      );
    case "camera":
      return (
        <g>
          <path
            d="M26 22 L31 15 H49 L54 22 H64 C66.2 22 68 23.8 68 26 V58 C68 60.2 66.2 62 64 62 H16 C13.8 62 12 60.2 12 58 V26 C12 23.8 13.8 22 16 22 Z"
            fill={cream}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="42" r="12" fill={mutedBody} stroke={ink} strokeWidth="2.5" />
          <circle cx="40" cy="42" r="5" fill={ink} />
          <circle cx="57" cy="30" r="3" fill={accentColor} />
        </g>
      );
    case "rocket":
      return (
        <g transform="rotate(-24 40 40)">
          <path
            d="M40 10 C50 20 53 35 50 52 H30 C27 35 30 20 40 10 Z"
            fill={cream}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M30 42 L20 54 L31 52 Z" fill={accentColor} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M50 42 L60 54 L49 52 Z" fill={accentColor} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="40" cy="31" r="6" fill={mutedBody} stroke={ink} strokeWidth="2.2" />
          <path d="M34 55 L40 69 L46 55 Z" fill={accentColor} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case "pin":
      return (
        <g>
          <path
            d="M40 12 C27.8 12 18 21.8 18 34 C18 49 40 68 40 68 C40 68 62 49 62 34 C62 21.8 52.2 12 40 12 Z"
            fill={accentColor}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="34" r="8.5" fill={cream} stroke={ink} strokeWidth="2.5" />
        </g>
      );
    case "star":
      return (
        <path
          d="M40 11 L47.6 26.8 L65 29.3 L52.4 41.5 L55.4 58.8 L40 50.6 L24.6 58.8 L27.6 41.5 L15 29.3 L32.4 26.8 Z"
          fill={accentColor}
          stroke={ink}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      );
    case "laptop":
      return (
        <g>
          <rect
            x="17"
            y="18"
            width="46"
            height="32"
            rx="4"
            fill={cream}
            stroke={ink}
            strokeWidth="2.5"
          />
          <rect x="23" y="24" width="34" height="20" rx="2" fill={mutedBody} />
          <path d="M33 31 L28 34 L33 37 M47 31 L52 34 L47 37" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M10 52 H70 L66 60 H14 Z"
            fill={accentColor}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>
      );
    case "flag":
      return (
        <g>
          <line x1="22" y1="14" x2="22" y2="66" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          <path
            d="M22 16 H62 L54 29 L62 42 H22 Z"
            fill={accentColor}
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="29" r="4" fill={cream} />
        </g>
      );
  }
}

export function Sticker({
  name,
  size = 88,
  rotate = 0,
  theme,
  reducedMotion = false,
  className = "",
}: StickerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || reducedMotion || typeof window === "undefined") return;

    const isTouch =
      (window.matchMedia?.("(pointer: coarse)")?.matches ?? false) ||
      navigator.maxTouchPoints > 0;
    if (isTouch) return;

    const entry: StickerEntry = {
      el,
      baseRotate: rotate,
      curX: 0,
      curY: 0,
      curR: 0,
      tgtX: 0,
      tgtY: 0,
      tgtR: 0,
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(
        -1,
        Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2),
      );
      const ny = Math.max(
        -1,
        Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2),
      );
      entry.tgtX = nx * 6;
      entry.tgtY = ny * 6;
      entry.tgtR = nx * 3;
      scheduleStickerTick(entry);
    };

    const handleLeave = () => {
      entry.tgtX = 0;
      entry.tgtY = 0;
      entry.tgtR = 0;
      scheduleStickerTick(entry);
    };

    el.addEventListener("pointermove", handleMove, { passive: true });
    el.addEventListener("pointerleave", handleLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      activeStickers.delete(entry);
    };
  }, [reducedMotion, rotate]);

  const accentColor = theme?.stickerAccent ?? "#2B54EB";
  const artwork = renderStickerArtwork(name, accentColor);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      style={
        {
          width: size,
          height: size,
          "--st-x": "0px",
          "--st-y": "0px",
          "--st-r": `${rotate}deg`,
          transform:
            "translate3d(var(--st-x, 0px), var(--st-y, 0px), 0) rotate(var(--st-r, 0deg))",
        } as CSSProperties
      }
      className={`pointer-events-auto select-none ${className}`.trim()}
    >
      <style>{`
        .sticker-shadow * { fill: #14110F !important; stroke: #14110F !important; stroke-width: 9px !important; stroke-linejoin: round !important; stroke-linecap: round !important; }
        .sticker-cutout * { fill: #FFFDF8 !important; stroke: #FFFDF8 !important; stroke-width: 9px !important; stroke-linejoin: round !important; stroke-linecap: round !important; }
      `}</style>
      <svg
        viewBox="0 0 80 80"
        className="block h-full w-full overflow-visible"
        focusable="false"
      >
        <g transform="translate(2 3.5)" opacity="0.16" className="sticker-shadow">
          {artwork}
        </g>
        <g className="sticker-cutout">{artwork}</g>
        {artwork}
      </svg>
    </div>
  );
}

export default Sticker;
