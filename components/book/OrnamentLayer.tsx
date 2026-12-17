"use client";

import EdgeTabs from "@/components/book/EdgeTabs";
import {
  DotText,
  GoldSeal,
  LeftTab,
  NameTag,
  Postcard,
  PunchHoles,
  SideCard,
  SpineStitches,
  type UploadDayPoint,
} from "@/components/book/art";
import { CLOSED_BOOK_C, OPEN_SPREAD_C, c } from "@/lib/story/stageUnits";
import type { SpreadId } from "@/lib/story/types";

export interface OrnamentLayerProps {
  /** "under" renders tucked items behind StPageFlip (top postcard, peeking cover stickers); "over" renders foreground tabs/stickers. */
  placement: "under" | "over";
  openIndex: number;
  totalSpreads: number;
  activeSpreadId: SpreadId | null;
  isTurning: boolean;
  youtubeUploadDays: UploadDayPoint[];
  onGoToAbout: () => void;
}

/**
 * Floating ornament layer anchored around the visible book bounds (SPEC 3 item 8):
 * Split into under-book (postcard tab, cover peek seal/nametag) and over-book (EdgeTabs,
 * LeftTab, PunchHoles, SpineStitches, DotText, corner stickers, YouTube SideCard).
 */
export function OrnamentLayer({
  placement,
  openIndex,
  totalSpreads,
  activeSpreadId,
  isTurning,
  youtubeUploadDays,
  onGoToAbout,
}: OrnamentLayerProps) {
  const isClosed = openIndex === 0;
  const isBackCover = openIndex > totalSpreads;
  const isSingle = isClosed || isBackCover;
  const isYoutube = activeSpreadId === "youtube";

  const widthExpr = isSingle
    ? c(CLOSED_BOOK_C.width)
    : c(OPEN_SPREAD_C.spreadWidth);
  const heightExpr = isSingle
    ? c(CLOSED_BOOK_C.height)
    : c(OPEN_SPREAD_C.pageHeight);

  const ornamentsVisible = !isTurning;

  if (placement === "under") {
    return (
      <div
        className="pointer-events-none relative"
        style={{ width: widthExpr, height: heightExpr }}
      >
        {/* Top-tucked "Greetings from Pune" postcard behind book top edge */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute hidden transition-opacity duration-300 md:block ${
            ornamentsVisible ? "opacity-100" : "opacity-0"
          }`}
          style={{
            left: isClosed ? c(0.65) : isBackCover ? c(3.6) : c(7.85),
            top: c(-0.56),
            width: c(2.2),
          }}
        >
          <Postcard city="Pune" greeting="Greetings from" className="w-full" />
        </div>

        {/* Closed cover right-edge peeking stickers behind cover edge */}
        {isClosed ? (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 hidden transition-opacity duration-200 md:block ${
              ornamentsVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              style={{
                position: "absolute",
                right: c(-0.46),
                top: "40%",
                width: c(1.18),
                height: c(1.18),
                transform: "rotate(12deg)",
              }}
            >
              <GoldSeal
                id="cover-peek-seal"
                text="PEOPLE'S PICK"
                className="h-full w-full"
              />
            </div>

            <div
              style={{
                position: "absolute",
                right: c(-0.62),
                bottom: "10%",
                width: c(1.75),
                transform: "rotate(6deg)",
              }}
            >
              <NameTag
                id="cover-peek-hello"
                name="MOHIT"
                color="#EA5242"
                inkColor="#14110F"
                rotate={0}
                className="w-full"
              />
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  if (isSingle) return null;

  return (
    <div
      className={`pointer-events-none relative transition-opacity duration-200 ${
        ornamentsVisible ? "opacity-100" : "opacity-0"
      }`}
      style={{
        width: widthExpr,
        height: heightExpr,
      }}
    >
      <EdgeTabs mode="desktop" />
      <LeftTab visible={!isYoutube} onClick={onGoToAbout} />
      <PunchHoles visible={!isYoutube} />
      <SpineStitches variant={isYoutube ? "ink" : "light"} />
      <DotText tone="dark" />

      {/* About spread bottom-right corner HELLO name tag (clear of full-width bio) */}
      {activeSpreadId === "about" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute hidden md:block"
          style={{
            right: c(-1.18),
            bottom: c(-0.36),
            width: c(2.05),
            transform: "rotate(-8deg)",
            filter: "drop-shadow(0 8px 14px rgba(0, 0, 0, 0.22))",
          }}
        >
          <NameTag
            id="about-hello-tag"
            name="MOHIT"
            color="#EA5242"
            inkColor="#14110F"
            rotate={0}
            className="w-full"
          />
        </div>
      ) : null}

      {/* LinkedIn spread top-right edge postcard sticker */}
      {activeSpreadId === "linkedin" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute hidden md:block"
          style={{
            right: c(-0.55),
            top: c(-0.22),
            width: c(1.65),
            transform: "rotate(7deg)",
            filter: "drop-shadow(0 6px 12px rgba(0, 0, 0, 0.18))",
          }}
        >
          <Postcard id="linkedin-edge-postcard" city="Pune" className="w-full" />
        </div>
      ) : null}

      {/* Roadmap spread rotated yellow GOAL 2027 sticker */}
      {activeSpreadId === "roadmap" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute hidden items-center justify-center rounded-full border-[1.5px] border-[#14110F] bg-[#F4CA3A] text-center shadow-md md:flex"
          style={{
            right: c(-0.48),
            bottom: c(0.7),
            width: c(1.32),
            height: c(1.32),
            transform: "rotate(-12deg)",
          }}
        >
          <div className="leading-tight">
            <span
              className="block font-mono font-bold uppercase text-[#14110F]"
              style={{ fontSize: c(0.12), letterSpacing: "0.12em" }}
            >
              GOAL
            </span>
            <span
              className="block font-display text-[#14110F]"
              style={{ fontSize: c(0.34), lineHeight: 0.95 }}
            >
              2027
            </span>
            <span
              className="block font-mono uppercase text-[#14110F]/80"
              style={{ fontSize: c(0.11), letterSpacing: "0.1em" }}
            >
              1/MO
            </span>
          </div>
        </div>
      ) : null}

      {/* YouTube archive slip card sliding out cleanly from behind the right page */}
      <div
        inert={!isYoutube || undefined}
        aria-hidden={!isYoutube || undefined}
        data-no-flip="true"
        className="pointer-events-auto absolute top-1/2 hidden -translate-y-1/2 transition-all duration-300 md:block"
        style={{
          left: `calc(100% + ${c(0.14)})`,
          width: c(4.15),
          height: c(8.6),
          opacity: isYoutube && ornamentsVisible ? 1 : 0,
          transform:
            isYoutube && ornamentsVisible
              ? "translate3d(0, 0, 0)"
              : `translate3d(${c(-0.8)}, 0, 0)`,
          pointerEvents: isYoutube && ornamentsVisible ? "auto" : "none",
        }}
      >
        <SideCard uploadDays={youtubeUploadDays} year={2026} />
      </div>
    </div>
  );
}

export default OrnamentLayer;
