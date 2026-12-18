"use client";

import { useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { openStoryLightbox } from "@/components/story/Lightbox";
import { PeoplesPickBadge } from "@/components/story/PeoplesPick";
import { StampButton } from "@/components/story/StampButton";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export interface VideoCardProps {
  item: StoryItem;
  isPeoplesPick?: boolean;
}

function formatVideoDate(raw?: string): string {
  if (!raw || isTodo(raw)) return "";
  const parsed = Date.parse(raw);
  if (Number.isNaN(parsed)) return raw;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function VideoCard({ item, isPeoplesPick = false }: VideoCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const dateLabel = formatVideoDate(item.dateISO);
  const hasCover = Boolean(item.coverSrc && !isTodo(item.coverSrc) && !imgFailed);

  const openVideo = (targetEl?: HTMLElement | null) => {
    openStoryLightbox(item, targetEl);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openVideo(event.currentTarget);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      data-cursor="view"
      onClick={(e) => openVideo(e.currentTarget)}
      onKeyDown={handleKeyDown}
      aria-label={`Watch YouTube video: ${item.title}`}
      className="group relative flex cursor-pointer flex-col justify-between rounded-xl border border-[#D8D0C4] bg-[#FFFDF8] p-2 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#14110F] hover:shadow-[0_2px_6px_rgba(20,17,15,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
    >
      {isPeoplesPick ? (
        <div className="pointer-events-none absolute -top-3 -right-3 z-20">
          <PeoplesPickBadge />
        </div>
      ) : null}

      <div>
        {/* Thumbnail with subtle postage-stamp notch feel */}
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-dashed border-[#14110F]/20 bg-[#14110F]/90">
          {hasCover && item.coverSrc ? (
            <Image
              src={item.coverSrc}
              alt={item.title}
              fill
              sizes="(min-width: 1024px) 160px, 45vw"
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#231E1B] text-[#FFFDF8]/70">
              <Play className="h-5 w-5" aria-hidden="true" />
            </div>
          )}

          {item.pinned ? (
            <span className="absolute top-1.5 left-1.5 rounded bg-[#FF6A13] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#14110F] shadow-xs">
              Pinned
            </span>
          ) : null}

          {item.durationLabel ? (
            <span className="absolute right-1.5 bottom-1.5 rounded bg-[#14110F]/85 px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-[#FFFDF8]">
              {item.durationLabel}
            </span>
          ) : null}
        </div>

        <h3 className="mt-1.5 line-clamp-2 font-sans text-[12px] font-bold leading-[1.22] text-[#14110F] group-hover:text-[#D0372A]">
          {item.title}
        </h3>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-1.5 pt-1">
        <span className="truncate font-mono text-[10px] text-[#14110F]/60">
          {dateLabel || "YouTube"}
        </span>

        <StampButton itemId={item.id} title={item.title} />
      </div>
    </article>
  );
}

export default VideoCard;
