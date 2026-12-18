"use client";

import {
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from "react";
import { getQualityLevel, type QualityLevel } from "@/lib/book/quality";
import { CLOSED_BOOK_C, OPEN_SPREAD_C, c } from "@/lib/story/stageUnits";

const CAST_SHADOW_BASE_W = 240;
const subscribeNoop = () => () => {};
const getServerQualityLevel = (): QualityLevel => "HIGH";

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
  /** Scoped ref for per-frame CSS vars (`--edge-x`, `--shadow-w`, `--shadow-o`, `--crease-o`). */
  lightingRef?: RefObject<HTMLDivElement | null>;
  /** Optional quality level override (`HIGH` | `MED` | `LOW`). */
  quality?: QualityLevel;
  /** Optional override for pre-rendered soft radial cast shadow (`false` on MED/LOW). */
  softCastShadow?: boolean;
}

const SOFT_CONTACT_GRADIENT =
  "radial-gradient(closest-side, rgba(0, 0, 0, 0.44) 0%, rgba(0, 0, 0, 0.3) 52%, rgba(0, 0, 0, 0.12) 78%, rgba(0, 0, 0, 0) 100%), linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 55%, rgba(0, 0, 0, 0) 100%)";

const SIMPLE_CONTACT_GRADIENT =
  "linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.26) 45%, rgba(0, 0, 0, 0.16) 75%, rgba(0, 0, 0, 0) 100%)";

const SOFT_CAST_GRADIENT =
  "radial-gradient(closest-side, rgba(10, 16, 12, 0.62) 0%, rgba(10, 16, 12, 0.4) 34%, rgba(10, 16, 12, 0.16) 66%, rgba(10, 16, 12, 0.04) 86%, rgba(10, 16, 12, 0) 100%)";

const SIMPLE_CAST_GRADIENT =
  "linear-gradient(to right, rgba(10, 16, 12, 0) 0%, rgba(10, 16, 12, 0.42) 50%, rgba(10, 16, 12, 0) 100%)";

/**
 * Driven by CSS variables (`--edge-x`, `--shadow-w`, `--shadow-o`, `--crease-o`) scoped
 * directly on `lightingRef` so frame updates never invalidate `.passport-book-shell`.
 * Uses pre-rendered CSS radial/linear gradients instead of live blur/box-shadow passes.
 */
export function BookLighting({
  isSingleCover,
  leftStackRatio,
  rightStackRatio,
  isTurnActive,
  isPortrait = false,
  lightingRef,
  quality,
  softCastShadow,
}: BookLightingProps) {
  const detectedQuality = useSyncExternalStore(
    subscribeNoop,
    getQualityLevel,
    getServerQualityLevel,
  );

  const resolvedQuality: QualityLevel = quality ?? detectedQuality;
  const useSoftCastShadow = softCastShadow ?? resolvedQuality === "HIGH";

  void leftStackRatio;
  void rightStackRatio;

  const shadowWidth = isSingleCover
    ? c(CLOSED_BOOK_C.width)
    : c(OPEN_SPREAD_C.spreadWidth);
  const shadowHeight = isSingleCover
    ? c(CLOSED_BOOK_C.height)
    : c(OPEN_SPREAD_C.pageHeight);

  return (
    <>
      {/* Ground contact shadow (pre-rendered CSS gradient, zero live box-shadow blur) */}
      <div
        aria-hidden="true"
        data-quality={resolvedQuality}
        className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center overflow-visible"
      >
        <div
          className="transition-[width,height,border-radius] duration-700 ease-[cubic-bezier(.45,0,.2,1)]"
          style={{
            width: shadowWidth,
            height: shadowHeight,
            borderRadius: `${isSingleCover ? 28 : 30}px`,
            position: "relative",
          }}
        >
          <div
            className="pointer-events-none absolute"
            style={{
              top: "-10px",
              right: "-28px",
              bottom: "-38px",
              left: "-28px",
              borderRadius: `${isSingleCover ? 42 : 44}px`,
              background: useSoftCastShadow
                ? SOFT_CONTACT_GRADIENT
                : SIMPLE_CONTACT_GRADIENT,
            }}
          />
        </div>
      </div>

      {/* Receiving-page cast shadow + central spine crease overlay on open spread */}
      {!isSingleCover && !isPortrait ? (
        <div
          ref={lightingRef}
          aria-hidden="true"
          data-quality={resolvedQuality}
          data-soft-shadow={useSoftCastShadow ? "1" : "0"}
          className="passport-lighting-scope pointer-events-none absolute inset-0 z-[22] overflow-hidden"
          style={
            {
              borderRadius: "30px",
              "--edge-x": "0px",
              "--shadow-sx": "0.6667",
              "--shadow-o": "0",
              "--crease-o": "0.3",
            } as CSSProperties
          }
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

          {/* Pre-rendered CSS gradient cast shadow across receiving page (fixed width + scaleX transform ONLY, zero layout) */}
          {isTurnActive ? (
            <div
              className={`passport-cast-shadow absolute ${
                useSoftCastShadow
                  ? "passport-cast-shadow-soft inset-y-[-32px]"
                  : "passport-cast-shadow-simple inset-y-0"
              }`}
              style={{
                left: "50%",
                width: `${CAST_SHADOW_BASE_W}px`,
                marginLeft: `${-CAST_SHADOW_BASE_W / 2}px`,
                transformOrigin: "50% 50%",
                transform:
                  "translate3d(var(--edge-x, 0px), 0, 0) scaleX(var(--shadow-sx, 0.6667))",
                background: useSoftCastShadow
                  ? SOFT_CAST_GRADIENT
                  : SIMPLE_CAST_GRADIENT,
                opacity: "var(--shadow-o, 0)",
                willChange: "transform, opacity",
              }}
            />
          ) : null}
        </div>
      ) : null}
    </>
  );
}

export default BookLighting;
