"use client";

import { CLOSED_BOOK_C, OPEN_SPREAD_C, c } from "@/lib/story/stageUnits";

export interface BookLightingProps {
  /** Whether the book is settled/transitioning as a single cover (`openIndex 0` or `backCover`). */
  isSingleCover: boolean;
  /** Number of left stacked pages (0..N+1) relative to total. */
  leftStackRatio: number;
  /** Number of right stacked pages relative to total. */
  rightStackRatio: number;
  /** True while a leaf turn / drag is active so cast shadow & dynamic crease show. */
  isTurnActive: boolean;
  /** Page direction: 1 = forward (shadow sweeps right -> left), -1 = backward. */
  dir?: 1 | -1;
  isPortrait?: boolean;
}

/**
 * Driven by CSS variables (`--edge-x`, `--shadow-w`, `--shadow-o`, `--crease-o`) updated once
 * per frame on `.passport-book-shell` without triggering React re-renders (Workstream E3).
 */
export function BookLighting({
  isSingleCover,
  leftStackRatio,
  rightStackRatio,
  isTurnActive,
  isPortrait = false,
}: BookLightingProps) {
  const leftThicknessPx =
    isPortrait ? 0 : Math.min(14, Math.round(leftStackRatio * 14));
  const rightThicknessPx =
    isPortrait ? 0 : Math.min(14, Math.round(rightStackRatio * 14));

  const shadowWidth = isSingleCover
    ? c(CLOSED_BOOK_C.width)
    : c(OPEN_SPREAD_C.spreadWidth);
  const shadowHeight = isSingleCover
    ? c(CLOSED_BOOK_C.height)
    : c(OPEN_SPREAD_C.pageHeight);

  return (
    <>
      {/* Ground contact shadow + shifting page-stack thickness beneath the book */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center overflow-visible"
      >
        <div
          className="passport-contact-shadow transition-[width,height,border-radius] duration-700 ease-[cubic-bezier(.45,0,.2,1)]"
          style={{
            width: shadowWidth,
            height: shadowHeight,
            borderRadius: `${isSingleCover ? 28 : 30}px`,
            position: "relative",
          }}
        >
          {leftThicknessPx > 0 ? (
            <div
              className="passport-stack-edge-left absolute inset-y-[3%] left-0 -translate-x-full transition-[width] duration-300"
              style={{ width: `${leftThicknessPx}px` }}
            />
          ) : null}

          {rightThicknessPx > 0 ? (
            <div
              className="passport-stack-edge-right absolute inset-y-[3%] right-0 translate-x-full transition-[width] duration-300"
              style={{ width: `${rightThicknessPx}px` }}
            />
          ) : null}
        </div>
      </div>

      {/* Receiving-page cast shadow + central spine crease overlay on open spread */}
      {!isSingleCover && !isPortrait ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[22] overflow-hidden"
          style={{ borderRadius: "30px" }}
        >
          {/* Darker 60px contact crease along the spine on BOTH static pages */}
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2"
            style={{
              width: "60px",
              background:
                "linear-gradient(to right, rgba(20,17,15,0) 0%, rgba(20,17,15,1) 50%, rgba(20,17,15,0) 100%)",
              opacity: "var(--crease-o, 0.3)",
            }}
          />

          {/* Projected free-edge blurred cast shadow across receiving page */}
          {isTurnActive ? (
            <div
              className="passport-cast-shadow absolute inset-y-[-16px]"
              style={{
                left: "50%",
                width: "var(--shadow-w, 160px)",
                transform:
                  "translate3d(calc(var(--edge-x, 0px) - var(--shadow-w, 160px) * 0.5), 0, 0)",
                background:
                  "radial-gradient(closest-side, rgba(10, 16, 12, 0.72) 0%, rgba(10, 16, 12, 0.35) 55%, rgba(10, 16, 12, 0) 100%)",
                opacity: "var(--shadow-o, 0)",
                filter: "blur(24px)",
              }}
            />
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default BookLighting;
