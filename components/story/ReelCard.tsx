"use client";

import { useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { openStoryLightbox } from "@/components/story/Lightbox";
import { PeoplesPickBadge } from "@/components/story/PeoplesPick";
import { StampButton } from "@/components/story/StampButton";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export interface ReelCardProps {
  item: StoryItem;
  isPeoplesPick?: boolean;
}

export function ReelCard({ item, isPeoplesPick = false }: ReelCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasCover = Boolean(item.coverSrc && !isTodo(item.coverSrc) && !imgFailed);

  const openReel = (targetEl?: HTMLElement | null) => {
    openStoryLightbox(item, targetEl);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openReel(event.currentTarget);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      data-cursor="view"
      onClick={(e) => openReel(e.currentTarget)}
      onKeyDown={handleKeyDown}
      aria-label={`View Instagram reel: ${item.title}`}
      className="group relative flex cursor-pointer flex-col justify-between rounded-xl border border-[#D8D0C4] bg-[#FFFDF8] p-2 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#14110F] hover:shadow-[0_2px_6px_rgba(20,17,15,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
    >
      {isPeoplesPick ? (
        <div className="pointer-events-none absolute -top-3 -right-3 z-20">
          <PeoplesPickBadge />
        </div>
      ) : null}

      <div className="relative aspect-[9/14] w-full overflow-hidden rounded-lg bg-[#23191E]">
        {hasCover && item.coverSrc ? (
          <Image
            src={item.coverSrc}
            alt={item.title}
            fill
            sizes="(min-width: 1024px) 150px, 42vw"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#32212B] text-[#FFFDF8]/70">
            <Play className="h-6 w-6" aria-hidden="true" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14110F]/75 via-transparent to-transparent"
        />

        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-[#14110F]/55 text-[#FFFDF8] transition-transform group-hover:scale-110"
        >
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>

        <p className="pointer-events-none absolute inset-x-2 bottom-2 line-clamp-2 font-sans text-[11px] font-semibold leading-tight text-[#FFFDF8]">
          {item.title}
        </p>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-1 pt-0.5">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#14110F]/60">
          REEL
        </span>
        <StampButton itemId={item.id} title={item.title} />
      </div>
    </article>
  );
}

export default ReelCard;
