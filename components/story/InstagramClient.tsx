"use client";

import { useState } from "react";
import { Flag, Layers, X } from "lucide-react";
import { getPeoplesPickId } from "@/components/story/PeoplesPick";
import { ReelCard } from "@/components/story/ReelCard";
import { StoryPolaroids } from "@/components/story/StoryPolaroids";
import { StampChapterProvider, useChapterStamps } from "@/components/story/useStamps";
import { c } from "@/lib/story/stageUnits";
import type { StoryItem } from "@/lib/story/types";

function InstagramGridInner({ items }: { items: StoryItem[] }) {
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
        <ReelCard
          key={item.id}
          item={item}
          isPeoplesPick={pickId === item.id}
        />
      ))}
    </div>
  );
}

/**
 * Reference 4 right ticket card + drawer for Instagram Reels & Story highlights.
 */
export function InstagramRightTicket({
  items,
  stories,
}: {
  items: StoryItem[];
  stories: StoryItem[];
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const visibleReels = items.slice(0, 6);

  return (
    <StampChapterProvider itemIds={visibleReels.map((i) => i.id)}>
      <div className="relative flex h-full flex-col justify-between text-[#14110F]">
        <div
          className="relative overflow-hidden rounded-[14px] border-[1.5px] border-[#14110F] bg-[#FFFDF8] shadow-[0_2px_6px_rgba(20,17,15,0.12)]"
          style={{ transform: "rotate(-1.6deg)" }}
        >
          <div
            className="flex items-center justify-between border-b border-[#14110F]/20 bg-[#B8E3C6]"
            style={{ padding: `${c(0.11)} ${c(0.18)}` }}
          >
            <span
              className="font-mono font-bold uppercase text-[#14110F]"
              style={{ fontSize: c(0.135), letterSpacing: "0.16em" }}
            >
              ADMIT ONE · REELS PASS
            </span>
            <span
              className="font-mono uppercase text-[#14110F]/70"
              style={{ fontSize: c(0.13), letterSpacing: "0.12em" }}
            >
              NO. 03
            </span>
          </div>

          <div style={{ padding: `${c(0.18)} ${c(0.2)}` }}>
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p
                  className="font-display tabular-nums text-[#14110F]"
                  style={{ fontSize: c(0.72), lineHeight: 0.9 }}
                >
                  {visibleReels.length}
                </p>
                <p
                  className="font-mono uppercase text-[#14110F]/65"
                  style={{ fontSize: c(0.135), letterSpacing: "0.14em", marginTop: c(0.05) }}
                >
                  FEATURED REELS · READY
                </p>
              </div>

              {visibleReels.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#14110F] font-mono uppercase text-[#FFFDF8] transition-colors hover:bg-[#275CB5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
                  style={{
                    padding: `${c(0.09)} ${c(0.16)}`,
                    fontSize: c(0.135),
                    letterSpacing: "0.12em",
                  }}
                >
                  <Layers style={{ width: c(0.16), height: c(0.16) }} aria-hidden="true" />
                  <span>Open Reels</span>
                </button>
              ) : null}
            </div>

            {stories.length > 0 ? (
              <div className="mt-3 border-t border-dashed border-[#14110F]/18 pt-2.5">
                <p
                  className="mb-1.5 font-mono uppercase text-[#14110F]/65"
                  style={{ fontSize: c(0.13), letterSpacing: "0.14em" }}
                >
                  STORY POLAROIDS
                </p>
                <StoryPolaroids stories={stories} />
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-auto pt-3" style={{ paddingBottom: c(0.08) }}>
          <div
            className="mb-1.5 flex items-center justify-between font-mono uppercase text-[#14110F]/70"
            style={{ fontSize: c(0.13), letterSpacing: "0.14em" }}
          >
            <span>HIGHLIGHT TRACK</span>
            <span>{stories.length} PINNED</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-[2px] flex-1 border-b-2 border-dashed border-[#14110F]/45" />
            <span
              className="inline-flex items-center justify-center rounded-full border border-[#14110F]/30 bg-[#FFFDF8] p-1.5 text-[#14110F]"
              aria-hidden="true"
            >
              <Flag style={{ width: c(0.2), height: c(0.2) }} />
            </span>
          </div>
        </div>

        {visibleReels.length > 0 ? (
          <div
            data-no-flip="true"
            className={`absolute inset-0 z-20 flex flex-col justify-between overflow-y-auto rounded-[16px] border-[1.5px] border-[#14110F] bg-[#F4EFE4] p-3 shadow-[0_2px_6px_rgba(20,17,15,0.16)] transition-[transform,opacity] duration-300 ${
              drawerOpen
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none translate-y-2 opacity-0"
            }`}
            inert={!drawerOpen || undefined}
            aria-hidden={!drawerOpen || undefined}
          >
            <div className="mb-2 flex items-center justify-between border-b border-[#14110F]/15 pb-1.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
                INSTAGRAM REELS ({visibleReels.length})
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close reels drawer"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[#14110F]/25 text-[#14110F] hover:bg-[#14110F] hover:text-[#FFFDF8]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <InstagramGridInner items={visibleReels} />
          </div>
        ) : null}
      </div>
    </StampChapterProvider>
  );
}
