"use client";

import { useRef, type KeyboardEvent } from "react";
import { useBook } from "@/components/book/useFlipController";
import { preloadPageSoundOnGesture } from "@/lib/book/pageSound";
import { c } from "@/lib/story/stageUnits";
import type { SpreadId } from "@/lib/story/types";
import { play } from "@/lib/sound";

export interface EdgeTabsProps {
  mode?: "mobile" | "desktop";
  className?: string;
}

interface TabTint {
  bg: string;
  activeBg: string;
  border: string;
  notch: string;
}

const TAB_TINTS: Record<SpreadId, TabTint> = {
  about: {
    bg: "bg-[#F4E6D6] text-[#14110F]",
    activeBg: "bg-[#EED5BA] text-[#14110F]",
    border: "border-[#C9A882]",
    notch: "bg-[#FF6A13]",
  },
  youtube: {
    bg: "bg-[#F8DFDB] text-[#14110F]",
    activeBg: "bg-[#F2C6BF] text-[#14110F]",
    border: "border-[#D69B92]",
    notch: "bg-[#EA5242]",
  },
  instagram: {
    bg: "bg-[#F5E0EB] text-[#14110F]",
    activeBg: "bg-[#EDC7DC] text-[#14110F]",
    border: "border-[#CE9AB7]",
    notch: "bg-[#CC3271]",
  },
  linkedin: {
    bg: "bg-[#DCE8F4] text-[#14110F]",
    activeBg: "bg-[#C5DBF0] text-[#14110F]",
    border: "border-[#94B4D4]",
    notch: "bg-[#275CB5]",
  },
  consumption: {
    bg: "bg-[#E6ECF2] text-[#14110F]",
    activeBg: "bg-[#D1DEEB] text-[#14110F]",
    border: "border-[#9BB0C7]",
    notch: "bg-[#18294A]",
  },
  roadmap: {
    bg: "bg-[#FAF0CD] text-[#14110F]",
    activeBg: "bg-[#F6E299] text-[#14110F]",
    border: "border-[#D2B660]",
    notch: "bg-[#D99B00]",
  },
  hello: {
    bg: "bg-[#FFE7D6] text-[#14110F]",
    activeBg: "bg-[#FFD2B3] text-[#14110F]",
    border: "border-[#EAA06B]",
    notch: "bg-[#14110F]",
  },
  thankyou: {
    bg: "bg-[#E4ECFA] text-[#14110F]",
    activeBg: "bg-[#CDDCF5] text-[#14110F]",
    border: "border-[#96B0DE]",
    notch: "bg-[#154194]",
  },
};

const DEFAULT_TINT: TabTint = {
  bg: "bg-[#F2ECE3] text-[#14110F]",
  activeBg: "bg-[#E8DEC9] text-[#14110F]",
  border: "border-[#BDB3A5]",
  notch: "bg-[#FF6A13]",
};

const RIGHT_EDGE_ORDER: readonly SpreadId[] = [
  "youtube",
  "instagram",
  "linkedin",
  "consumption",
  "roadmap",
  "hello",
  "thankyou",
];

function getTint(id: SpreadId): TabTint {
  return TAB_TINTS[id] ?? DEFAULT_TINT;
}

/**
 * Tinted bookmark tabs attached to the book spine/fore-edges (desktop)
 * or stacked above the swipe/portrait book on mobile (<768px).
 */
export function EdgeTabs({ mode = "desktop", className = "" }: EdgeTabsProps) {
  const { spreads, openIndex, goTo } = useBook();
  const desktopButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const mobileButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  const entries = spreads.map((spread, index) => ({
    spread,
    spreadIndex: index + 1,
  }));

  if (entries.length === 0) return null;

  const isClosed = openIndex === 0;
  const isBackCover = openIndex > spreads.length;
  const activeSpreadId =
    openIndex > 0 && openIndex <= spreads.length
      ? spreads[openIndex - 1]?.id ?? null
      : null;
  const isYoutube = activeSpreadId === "youtube";

  const leftEntries = entries.filter((entry) => entry.spread.id === "about");
  const rightEntries = entries
    .filter((entry) => entry.spread.id !== "about")
    .sort((a, b) => {
      const aRank = RIGHT_EDGE_ORDER.indexOf(a.spread.id);
      const bRank = RIGHT_EDGE_ORDER.indexOf(b.spread.id);
      return (
        (aRank === -1 ? Number.MAX_SAFE_INTEGER : aRank) -
        (bRank === -1 ? Number.MAX_SAFE_INTEGER : bRank)
      );
    });

  const desktopOrderedEntries = [...leftEntries, ...rightEntries];
  const hasActive = entries.some((entry) => entry.spreadIndex === openIndex);
  const focusableSpreadIndex = hasActive ? openIndex : entries[0].spreadIndex;

  const handleSelect = (spreadIndex: number) => {
    preloadPageSoundOnGesture();
    play("velvetindex", { volume: 0.45 });
    goTo(spreadIndex);
  };

  const handleRovingKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    orderedList: typeof entries,
    currentSpreadIndex: number,
    refsMap: Map<number, HTMLButtonElement>,
  ) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (orderedList.length <= 1) return;

    event.preventDefault();
    event.stopPropagation();

    const currentPos = orderedList.findIndex(
      (item) => item.spreadIndex === currentSpreadIndex,
    );
    if (currentPos === -1) return;

    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextPos =
      (currentPos + delta + orderedList.length) % orderedList.length;
    refsMap.get(orderedList[nextPos].spreadIndex)?.focus();
  };

  const focusRingClass =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]";

  if (mode === "mobile") {
    return (
      <nav
        aria-label="Passport chapters"
        className={`mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden ${className}`}
      >
        {entries.map(({ spread, spreadIndex }) => {
          const isActive = openIndex === spreadIndex;
          const tint = getTint(spread.id);
          return (
            <button
              key={`mobile-${spread.id}`}
              ref={(el) => {
                if (el) mobileButtonRefs.current.set(spreadIndex, el);
                else mobileButtonRefs.current.delete(spreadIndex);
              }}
              type="button"
              onClick={() => handleSelect(spreadIndex)}
              onKeyDown={(event) =>
                handleRovingKeyDown(
                  event,
                  entries,
                  spreadIndex,
                  mobileButtonRefs.current,
                )
              }
              tabIndex={spreadIndex === focusableSpreadIndex ? 0 : -1}
              aria-current={isActive ? "page" : undefined}
              aria-label={`Open ${spread.tabLabel} chapter`}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-t-md rounded-b-sm border px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider motion-safe:transition-transform motion-safe:duration-200 ${focusRingClass} ${tint.border} ${
                isActive
                  ? `${tint.activeBg} -translate-y-0.5 shadow-sm ring-1 ring-[#14110F]/15`
                  : `${tint.bg} opacity-90 hover:opacity-100`
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${tint.notch} ${
                  isActive ? "opacity-100" : "opacity-60"
                }`}
              />
              <span>{spread.tabLabel}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <>
      {leftEntries.length > 0 && !isClosed && !isBackCover ? (
        <nav
          aria-label="Passport left spine bookmarks"
          className="pointer-events-auto absolute right-full z-[25] hidden flex-col items-end md:flex"
          style={{ top: c(0.65), gap: c(0.08) }}
        >
          {leftEntries.map(({ spread, spreadIndex }) => {
            const isActive = openIndex === spreadIndex;
            const tint = getTint(spread.id);
            return (
              <button
                key={`left-${spread.id}`}
                ref={(el) => {
                  if (el) desktopButtonRefs.current.set(spreadIndex, el);
                  else desktopButtonRefs.current.delete(spreadIndex);
                }}
                type="button"
                onClick={() => handleSelect(spreadIndex)}
                onKeyDown={(event) =>
                  handleRovingKeyDown(
                    event,
                    desktopOrderedEntries,
                    spreadIndex,
                    desktopButtonRefs.current,
                  )
                }
                tabIndex={spreadIndex === focusableSpreadIndex ? 0 : -1}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Open ${spread.tabLabel} chapter`}
                style={{
                  padding: `${c(0.09)} ${c(0.17)}`,
                  fontSize: c(0.15),
                  letterSpacing: "0.14em",
                  borderTopLeftRadius: c(0.11),
                  borderBottomLeftRadius: c(0.11),
                }}
                className={`group inline-flex cursor-pointer items-center gap-1.5 border border-r-0 font-mono font-semibold uppercase whitespace-nowrap motion-safe:transition-transform motion-safe:duration-200 ${focusRingClass} ${tint.border} ${
                  isActive
                    ? `${tint.activeBg} -translate-x-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.2)]`
                    : `${tint.bg} translate-x-0 opacity-92 hover:-translate-x-1 hover:opacity-100`
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`rounded-full ${tint.notch} ${
                    isActive ? "opacity-100" : "opacity-60"
                  }`}
                  style={{ width: c(0.06), height: c(0.14) }}
                />
                <span>{spread.tabLabel}</span>
              </button>
            );
          })}
        </nav>
      ) : null}

      {rightEntries.length > 0 && !isClosed && !isBackCover ? (
        <nav
          aria-label="Passport right edge bookmarks"
          className="pointer-events-auto absolute z-[25] hidden flex-col items-start transition-[left] duration-300 md:flex"
          style={{
            left: isYoutube ? `calc(100% + ${c(4.29)})` : "100%",
            top: c(0.5),
            gap: c(0.08),
          }}
        >
          {rightEntries.map(({ spread, spreadIndex }) => {
            const isActive = openIndex === spreadIndex;
            const tint = getTint(spread.id);
            return (
              <button
                key={`right-${spread.id}`}
                ref={(el) => {
                  if (el) desktopButtonRefs.current.set(spreadIndex, el);
                  else desktopButtonRefs.current.delete(spreadIndex);
                }}
                type="button"
                onClick={() => handleSelect(spreadIndex)}
                onKeyDown={(event) =>
                  handleRovingKeyDown(
                    event,
                    desktopOrderedEntries,
                    spreadIndex,
                    desktopButtonRefs.current,
                  )
                }
                tabIndex={spreadIndex === focusableSpreadIndex ? 0 : -1}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Open ${spread.tabLabel} chapter`}
                style={{
                  padding: `${c(0.09)} ${c(0.17)}`,
                  fontSize: c(0.15),
                  letterSpacing: "0.14em",
                  borderTopRightRadius: c(0.11),
                  borderBottomRightRadius: c(0.11),
                }}
                className={`group inline-flex cursor-pointer items-center gap-1.5 border border-l-0 font-mono font-semibold uppercase whitespace-nowrap motion-safe:transition-transform motion-safe:duration-200 ${focusRingClass} ${tint.border} ${
                  isActive
                    ? `${tint.activeBg} translate-x-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.2)]`
                    : `${tint.bg} translate-x-0 opacity-92 hover:translate-x-1 hover:opacity-100`
                }`}
              >
                <span>{spread.tabLabel}</span>
                <span
                  aria-hidden="true"
                  className={`rounded-full ${tint.notch} ${
                    isActive ? "opacity-100" : "opacity-60"
                  }`}
                  style={{ width: c(0.06), height: c(0.14) }}
                />
              </button>
            );
          })}
        </nav>
      ) : null}
    </>
  );
}

export default EdgeTabs;
