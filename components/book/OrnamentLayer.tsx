"use client";

import { memo, useEffect, useRef } from "react";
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

function syncFadeElement(
  el: HTMLElement | null,
  turning: boolean,
  durationMs: number,
  timerMap: Map<HTMLElement, number>,
): void {
  if (!el) return;
  const existing = timerMap.get(el);
  if (existing !== undefined) {
    window.clearTimeout(existing);
    timerMap.delete(el);
  }

  if (turning) {
    el.style.opacity = "0";
    const timer = window.setTimeout(() => {
      timerMap.delete(el);
      if (el.style.opacity === "0") {
        el.style.visibility = "hidden";
      }
    }, durationMs + 40);
    timerMap.set(el, timer);
  } else {
    el.style.visibility = "visible";
    el.style.opacity = "1";
  }
}

/**
 * Floating ornament layer anchored around the visible book bounds (SPEC 3 item 8):
 * Split into under-book (postcard tab, cover peek seal/nametag) and over-book (EdgeTabs,
 * LeftTab, PunchHoles, SpineStitches, DotText, corner stickers, YouTube SideCard).
 * Fades via pure GPU `opacity` + `visibility: hidden` driven by `[data-book-turning]`
 * without triggering React re-renders during turns.
 */
function OrnamentLayerInner({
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

  const rootRef = useRef<HTMLDivElement | null>(null);
  const postcardRef = useRef<HTMLDivElement | null>(null);
  const peekRef = useRef<HTMLDivElement | null>(null);
  const overRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const anchor = rootRef.current ?? overRef.current;
    if (!anchor || typeof window === "undefined") return;

    const timerMap = new Map<HTMLElement, number>();
    const bookRoot = anchor.closest("[data-book-turning]");

    const readTurning = () =>
      isTurning ||
      bookRoot?.getAttribute("data-book-turning") === "true";

    const applyAll = () => {
      const turning = readTurning();
      if (placement === "under") {
        syncFadeElement(postcardRef.current, turning, 300, timerMap);
        syncFadeElement(peekRef.current, turning, 200, timerMap);
      } else {
        syncFadeElement(overRef.current, turning, 200, timerMap);
      }
    };

    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.propertyName !== "opacity") return;
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (
        target !== postcardRef.current &&
        target !== peekRef.current &&
        target !== overRef.current
      ) {
        return;
      }
      if (readTurning()) {
        const timer = timerMap.get(target);
        if (timer !== undefined) {
          window.clearTimeout(timer);
          timerMap.delete(target);
        }
        target.style.visibility = "hidden";
      }
    };

    const targets = [postcardRef.current, peekRef.current, overRef.current].filter(
      (el): el is HTMLDivElement => el !== null,
    );
    for (const el of targets) {
      el.addEventListener("transitionend", handleTransitionEnd);
    }

    applyAll();

    let observer: MutationObserver | null = null;
    if (bookRoot && typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        applyAll();
      });
      observer.observe(bookRoot, {
        attributes: true,
        attributeFilter: ["data-book-turning"],
      });
    }

    return () => {
      observer?.disconnect();
      for (const el of targets) {
        el.removeEventListener("transitionend", handleTransitionEnd);
      }
      for (const timer of timerMap.values()) {
        window.clearTimeout(timer);
      }
      timerMap.clear();
    };
  }, [placement, isTurning, isClosed, isSingle]);

  if (placement === "under") {
    return (
      <div
        ref={rootRef}
        className="pointer-events-none relative"
        style={{ width: widthExpr, height: heightExpr }}
      >
        {/* Top-tucked "Greetings from the web" postcard behind book top edge */}
        <div
          ref={postcardRef}
          aria-hidden="true"
          className="pointer-events-none absolute hidden md:block"
          style={{
            left: isClosed ? c(0.65) : isBackCover ? c(3.6) : c(7.85),
            top: c(-0.56),
            width: c(2.2),
            transitionProperty: "opacity",
            transitionDuration: "300ms",
            transitionTimingFunction: "ease-out",
            opacity: isTurning ? 0 : 1,
            visibility: isTurning ? "hidden" : "visible",
          }}
        >
          <Postcard id="postcard-web" city="the web" greeting="Greetings from" stampCode="WEB" className="w-full" />
        </div>

        {/* Closed cover right-edge peeking stickers behind cover edge */}
        {isClosed ? (
          <div
            ref={peekRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden md:block"
            style={{
              transitionProperty: "opacity",
              transitionDuration: "200ms",
              transitionTimingFunction: "ease-out",
              opacity: isTurning ? 0 : 1,
              visibility: isTurning ? "hidden" : "visible",
            }}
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
      ref={overRef}
      className="pointer-events-none relative"
      style={{
        width: widthExpr,
        height: heightExpr,
        transitionProperty: "opacity",
        transitionDuration: "200ms",
        transitionTimingFunction: "ease-out",
        opacity: isTurning ? 0 : 1,
        visibility: isTurning ? "hidden" : "visible",
      }}
    >
      <EdgeTabs mode="desktop" />
      <LeftTab visible={!isYoutube} onClick={onGoToAbout} />
      <PunchHoles visible={!isYoutube} />
      <SpineStitches variant={isYoutube ? "ink" : "light"} />
      <DotText tone="dark" />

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
        className="pointer-events-auto absolute top-1/2 hidden -translate-y-1/2 transition-[opacity,transform] duration-300 md:block"
        style={{
          left: `calc(100% + ${c(0.14)})`,
          width: c(4.15),
          height: c(8.6),
          opacity: isYoutube ? 1 : 0,
          transform: isYoutube
            ? "translate3d(0, 0, 0)"
            : `translate3d(${c(-0.8)}, 0, 0)`,
          pointerEvents: isYoutube ? "auto" : "none",
        }}
      >
        <SideCard uploadDays={youtubeUploadDays} year={2026} />
      </div>
    </div>
  );
}

export const OrnamentLayer = memo(OrnamentLayerInner);

export default OrnamentLayer;
