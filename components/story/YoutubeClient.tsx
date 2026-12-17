"use client";

import { useState } from "react";
import { Film, X } from "lucide-react";
import { getPeoplesPickId } from "@/components/story/PeoplesPick";
import { StampChapterProvider, useChapterStamps } from "@/components/story/useStamps";
import { VideoCard } from "@/components/story/VideoCard";
import { c } from "@/lib/story/stageUnits";
import type { StoryItem } from "@/lib/story/types";

function YoutubeGridInner({ items }: { items: StoryItem[] }) {
  const { stamps, enabled } = useChapterStamps();
  const visible = items.slice(0, 6);
  const pickId = enabled
    ? getPeoplesPickId(
        stamps,
        visible.map((item) => item.id),
      )
    : null;

  return (
    <div className="grid flex-1 grid-cols-2 gap-2">
      {visible.map((item) => (
        <VideoCard
          key={item.id}
          item={item}
          isPeoplesPick={pickId === item.id}
        />
      ))}
    </div>
  );
}

/**
 * Interactive YouTube right sheet matching Reference 3:
 * Count box + bottom watch seal, plus an interactive hover/focus/click cream drawer
 * holding clickable VideoCards & StampButtons.
 */
export function YoutubeRightSheet({ items }: { items: StoryItem[] }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoverDismissed, setHoverDismissed] = useState(false);
  const visible = items.slice(0, 6);

  return (
    <StampChapterProvider itemIds={visible.map((i) => i.id)}>
      <div
        onMouseLeave={() => setHoverDismissed(false)}
        className={`group youtube-right-hover-zone relative flex h-full flex-col justify-between text-[#14110F] ${
          hoverDismissed ? "is-dismissed" : ""
        }`}
      >
        <div
          className="border border-[#14110F]/55"
          style={{ padding: c(0.24) }}
        >
          <p
            className="font-mono uppercase text-[#14110F]/75"
            style={{ fontSize: c(0.145), letterSpacing: "0.18em" }}
          >
            FEATURED VIDEOS
          </p>
          {visible.length > 0 ? (
            <p
              className="font-display tabular-nums text-[#14110F]"
              style={{
                marginTop: c(0.08),
                fontSize: c(1.05),
                lineHeight: 0.88,
              }}
            >
              {visible.length}
            </p>
          ) : null}
          <p
            className="font-serif italic text-[#14110F]/85"
            style={{ marginTop: c(0.12), fontSize: c(0.23) }}
          >
            Long-form devlogs, project breakdowns &amp; college sprints.
          </p>

          <button
            type="button"
            onClick={() => {
              setHoverDismissed(false);
              setDrawerOpen(true);
            }}
            aria-expanded={drawerOpen}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#14110F] font-mono uppercase text-[#FFFDF8] transition-colors hover:bg-[#FFFDF8] hover:text-[#14110F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14110F]"
            style={{
              padding: `${c(0.09)} ${c(0.18)}`,
              fontSize: c(0.145),
              letterSpacing: "0.14em",
            }}
          >
            <Film style={{ width: c(0.18), height: c(0.18) }} aria-hidden="true" />
            <span>Open Video Rack →</span>
          </button>
        </div>

        <div className="mt-auto flex items-end justify-between pt-3">
          <p
            className="font-mono uppercase text-[#14110F]/75"
            style={{ fontSize: c(0.135), letterSpacing: "0.14em" }}
          >
            HOVER OR CLICK TO WATCH &amp; STAMP
          </p>

          <svg
            viewBox="0 0 110 110"
            aria-hidden="true"
            style={{ width: c(1.45), height: c(1.45), transform: "rotate(-10deg)" }}
          >
            <circle cx="55" cy="55" r="50" fill="none" stroke="#14110F" strokeWidth="1.8" />
            <circle
              cx="55"
              cy="55"
              r="42"
              fill="none"
              stroke="#14110F"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x="55"
              y="48"
              textAnchor="middle"
              fill="#14110F"
              fontSize="10"
              fontWeight="700"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                letterSpacing: "0.14em",
              }}
            >
              WATCH LOG
            </text>
            <text
              x="55"
              y="66"
              textAnchor="middle"
              fill="#14110F"
              fontSize="16"
              fontWeight="700"
              style={{
                fontFamily: "var(--font-anton), Georgia, serif",
                letterSpacing: "0.08em",
              }}
            >
              2026
            </text>
          </svg>
        </div>

        <div
          data-youtube-drawer="true"
          data-no-flip="true"
          className={`absolute inset-0 z-20 flex flex-col justify-between overflow-y-auto rounded-[16px] border-[1.5px] border-[#14110F] bg-[#F4EFE4] p-3 text-[#14110F] shadow-xl transition-all duration-300 ${
            drawerOpen
              ? "pointer-events-auto translate-y-0 opacity-100"
              : hoverDismissed
                ? "pointer-events-none translate-y-2 opacity-0"
                : "pointer-events-none translate-y-2 opacity-0 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100"
          }`}
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#14110F]/15 pb-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
              LATEST UPLOADS ({visible.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setHoverDismissed(true);
              }}
              aria-label="Close video rack"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[#14110F]/25 text-[#14110F] hover:bg-[#14110F] hover:text-[#FFFDF8]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <YoutubeGridInner items={visible} />
        </div>
      </div>
    </StampChapterProvider>
  );
}
