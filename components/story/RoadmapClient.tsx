"use client";

import type { MouseEvent } from "react";
import { Play } from "lucide-react";
import { RubberStamp } from "@/components/book/art";
import { openStoryLightbox } from "@/components/story/Lightbox";
import type { RoadmapItem } from "@/data/roadmap";
import type { StoryItem } from "@/lib/story/types";

const KIND_LABELS: Record<RoadmapItem["kind"], string> = {
  plan: "PLAN",
  vlog: "VLOG",
  book: "BOOK",
};

const KIND_CHIP_STYLES: Record<RoadmapItem["kind"], string> = {
  plan: "border-[#FF6A13]/40 bg-[#FF6A13]/12 text-[#14110F]",
  vlog: "border-[#2458B8]/35 bg-[#2458B8]/10 text-[#14110F]",
  book: "border-[#2F855A]/35 bg-[#2F855A]/12 text-[#14110F]",
};

function buildShippedStoryItem(
  item: RoadmapItem,
  videoId: string,
): StoryItem {
  const encodedId = encodeURIComponent(videoId);
  return {
    id: item.id,
    platform: "youtube",
    kind: "video",
    title: item.title,
    coverSrc: `https://i.ytimg.com/vi/${encodedId}/hqdefault.jpg`,
    url: `https://www.youtube.com/watch?v=${encodedId}`,
    videoId,
    dateISO: item.dateLabel,
    topic: KIND_LABELS[item.kind],
  };
}

export function ShippedRoadmapButton({
  item,
  videoId,
}: {
  item: RoadmapItem;
  videoId: string;
}) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    openStoryLightbox(
      buildShippedStoryItem(item, videoId),
      event.currentTarget,
    );
  };

  return (
    <button
      type="button"
      data-cursor="view"
      onClick={handleClick}
      aria-label={`Watch ${item.title} (${item.dateLabel})`}
      className="group relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#2F855A]/35 bg-[#FFFDF8] p-3 text-left transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#2F855A] hover:shadow-[0_6px_16px_-8px_rgba(20,17,15,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#14110F]/75">
            {item.dateLabel}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] ${KIND_CHIP_STYLES[item.kind]}`}
          >
            {KIND_LABELS[item.kind]}
          </span>
        </div>

        <p className="font-sans text-sm font-semibold leading-snug text-[#14110F] group-hover:text-[#2F855A]">
          {item.title}
        </p>

        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2F855A]">
          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
          <span>Watch video</span>
        </span>
      </div>

      <div className="shrink-0">
        <RubberStamp
          text="SHIPPED"
          color="#2F855A"
          id={item.id}
          inkTexture={false}
          className="h-auto w-24 sm:w-28"
        />
      </div>
    </button>
  );
}
