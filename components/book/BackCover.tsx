"use client";

import "./book.css";
import { MonogramHalftone } from "@/components/book/art/MonogramHalftone";
import { storyData } from "@/data/story";
import { CLOSED_BOOK_C, c } from "@/lib/story/stageUnits";
import { isTodo } from "@/lib/todo";

export interface BackCoverProps {
  onClose?: () => void;
  className?: string;
}

/**
 * Matching leather back cover (6.92c x 9.57c) per Reference 8 & SPEC 2:
 * - Same grained leather finish, right spine binding grooves, centered debossed MF monogram,
 *   and subtle colophon caption near the bottom.
 */
export function BackCover({ onClose, className = "" }: BackCoverProps) {
  const showSiteUrl = !isTodo(storyData.siteUrl);

  const inner = (
    <div
      className="relative z-[1] flex h-full w-full flex-col justify-between"
      style={{
        paddingTop: c(0.46),
        paddingBottom: c(0.44),
        paddingLeft: c(0.36),
        paddingRight: c(CLOSED_BOOK_C.spineWidth + 0.34),
      }}
    >
      {/* Right spine binding band with 3 vertical grooves */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 flex items-stretch justify-end"
        style={{
          width: c(CLOSED_BOOK_C.spineWidth),
          background:
            "linear-gradient(270deg, rgba(18,28,62,0.55) 0%, rgba(255,255,255,0.08) 45%, rgba(12,18,44,0.42) 100%)",
        }}
      >
        <span
          className="h-full"
          style={{
            marginRight: c(0.18),
            width: "1px",
            borderLeft: "1px dashed rgba(244,239,227,0.34)",
          }}
        />
        <span
          className="h-full"
          style={{
            marginRight: c(0.16),
            width: "1px",
            background: "rgba(255,255,255,0.22)",
          }}
        />
        <span
          className="h-full"
          style={{
            marginRight: c(0.16),
            width: "1px",
            background: "rgba(0,0,0,0.4)",
          }}
        />
      </div>

      {/* Bottom edge thin stitch line inset 0.2c */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          bottom: c(0.2),
          left: c(0.24),
          right: c(CLOSED_BOOK_C.spineWidth + 0.2),
          borderBottom: "1px dashed rgba(244, 239, 227, 0.32)",
        }}
      />

      <div
        className="relative z-[1] flex items-center justify-between font-mono uppercase text-[#EFE9DC]/60"
        style={{ fontSize: c(0.16), letterSpacing: "0.22em" }}
      >
        <span>LEGACY PASSPORT</span>
        <span>2026</span>
      </div>

      {/* Centered debossed halftone MF monogram */}
      <div className="pointer-events-none relative z-[1] my-auto flex flex-col items-center">
        <MonogramHalftone variant="debossed" widthC={2.8} />
      </div>

      <div className="relative z-[1] text-center">
        <p
          className="font-mono uppercase text-[#EFE9DC]/78"
          style={{ fontSize: c(0.16), letterSpacing: "0.24em" }}
        >
          {storyData.about.tagline}
        </p>
        <p
          className="font-mono uppercase text-[#EFE9DC]/55"
          style={{
            marginTop: c(0.06),
            fontSize: c(0.14),
            letterSpacing: "0.18em",
          }}
        >
          {showSiteUrl ? storyData.siteUrl : "MOHIT FEGADE · PUNE"}
        </p>
      </div>
    </div>
  );

  const radiusStyle = {
    borderTopLeftRadius: c(CLOSED_BOOK_C.radiusRight),
    borderBottomLeftRadius: c(CLOSED_BOOK_C.radiusRight),
    borderTopRightRadius: c(CLOSED_BOOK_C.radiusLeft),
    borderBottomRightRadius: c(CLOSED_BOOK_C.radiusLeft),
  };

  const baseClasses =
    `passport-leather relative block h-full w-full overflow-hidden text-left select-none ${className}`.trim();

  if (onClose) {
    return (
      <button
        type="button"
        onClick={onClose}
        aria-label="Return to Legacy Passport front cover"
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

export default BackCover;
