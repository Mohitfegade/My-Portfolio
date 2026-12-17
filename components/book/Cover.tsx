"use client";

import "./book.css";
import { MonogramHalftone } from "@/components/book/art/MonogramHalftone";
import { storyData } from "@/data/story";
import { CLOSED_BOOK_C, c } from "@/lib/story/stageUnits";
import { isTodo } from "@/lib/todo";

export interface CoverProps {
  onOpen?: () => void;
  className?: string;
}

/**
 * Navy leather front cover (6.92c x 9.57c) matching real-live.png (SPEC 2):
 * - 0.6c spine band with 3 vertical grooves, stitched dashes, and slim light highlight line
 * - Top micro metadata ("PORTFOLIO" left, "2026" right) + centered 2-line "LEGACY PASSPORT"
 * - 3.7c wide halftone "MF" monogram centered at 48% cover height
 * - Bottom inset 0.2c thin stitch line + "MOHIT FEGADE" mono letter-spaced
 */
export function Cover({ onOpen, className = "" }: CoverProps) {
  const showSiteUrl = !isTodo(storyData.siteUrl);

  const inner = (
    <div
      className="relative z-[1] flex h-full w-full flex-col justify-between"
      style={{
        paddingTop: c(0.46),
        paddingBottom: c(0.44),
        paddingLeft: c(CLOSED_BOOK_C.spineWidth + 0.34),
        paddingRight: c(0.36),
      }}
    >
      {/* Left 0.6c spine band: 3 vertical grooves, stitched dashes & slim light highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 flex items-stretch"
        style={{
          width: c(CLOSED_BOOK_C.spineWidth),
          background:
            "linear-gradient(90deg, rgba(18,28,62,0.55) 0%, rgba(255,255,255,0.08) 45%, rgba(12,18,44,0.42) 100%)",
        }}
      >
        <span
          className="h-full"
          style={{
            marginLeft: c(0.16),
            width: "1px",
            background: "rgba(0,0,0,0.4)",
          }}
        />
        <span
          className="h-full"
          style={{
            marginLeft: c(0.16),
            width: "1px",
            background: "rgba(255,255,255,0.22)",
          }}
        />
        <span
          className="h-full"
          style={{
            marginLeft: c(0.18),
            width: "1px",
            borderLeft: "1px dashed rgba(244,239,227,0.34)",
          }}
        />
      </div>

      {/* Bottom edge thin stitch line inset 0.2c */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          bottom: c(0.2),
          left: c(CLOSED_BOOK_C.spineWidth + 0.2),
          right: c(0.24),
          borderBottom: "1px dashed rgba(244, 239, 227, 0.32)",
        }}
      />

      {/* Top micro labels + centered 2-line LEGACY PASSPORT header */}
      <div className="relative z-[1]">
        <div
          className="flex items-center justify-between font-mono uppercase text-[#EFE9DC]/82"
          style={{
            fontSize: c(0.17),
            letterSpacing: "0.2em",
          }}
        >
          <span>PORTFOLIO</span>
          <span>2026</span>
        </div>

        <h2
          className="text-center font-display uppercase leading-[0.88] text-[#EFE9DC]"
          style={{
            marginTop: c(0.22),
            fontSize: c(0.74),
            letterSpacing: "0.02em",
            textShadow: `0 ${c(0.03)} 0 rgba(5, 8, 22, 0.72), 0 ${c(0.06)} ${c(0.14)} rgba(5, 8, 22, 0.42)`,
          }}
        >
          <span className="block">LEGACY</span>
          <span className="block">PASSPORT</span>
        </h2>
      </div>

      {/* Centered halftone dot MF monogram (3.7c wide, centered at ~48% of cover height) */}
      <div
        className="pointer-events-none absolute left-1/2 z-[1] -translate-y-1/2"
        style={{
          top: `${CLOSED_BOOK_C.monogramCenterYPct}%`,
          transform: `translate(-46%, -50%)`,
        }}
      >
        <MonogramHalftone
          variant="cover"
          widthC={CLOSED_BOOK_C.monogramWidth}
        />
      </div>

      {/* Bottom holder name (letter-spaced mono) */}
      <div className="relative z-[1] mt-auto text-center">
        <p
          className="font-mono uppercase text-[#EFE9DC]/92"
          style={{
            fontSize: c(0.18),
            letterSpacing: "0.24em",
          }}
        >
          MOHIT FEGADE
        </p>
        {showSiteUrl ? (
          <p
            className="font-mono text-[#EFE9DC]/65"
            style={{
              marginTop: c(0.06),
              fontSize: c(0.14),
              letterSpacing: "0.14em",
            }}
          >
            {storyData.siteUrl}
          </p>
        ) : null}
      </div>
    </div>
  );

  const radiusStyle = {
    borderTopRightRadius: c(CLOSED_BOOK_C.radiusRight),
    borderBottomRightRadius: c(CLOSED_BOOK_C.radiusRight),
    borderTopLeftRadius: c(CLOSED_BOOK_C.radiusLeft),
    borderBottomLeftRadius: c(CLOSED_BOOK_C.radiusLeft),
  };

  const baseClasses =
    `passport-leather group relative block h-full w-full overflow-hidden text-left select-none ${className}`.trim();

  if (onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Legacy Passport"
        data-cursor="view"
        style={radiusStyle}
        className={`${baseClasses} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div style={radiusStyle} className={baseClasses}>
      {inner}
    </div>
  );
}

export default Cover;
