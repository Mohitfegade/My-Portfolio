"use client";

import { useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { openStoryLightbox } from "@/components/story/Lightbox";
import { PeoplesPickBadge } from "@/components/story/PeoplesPick";
import { StampButton } from "@/components/story/StampButton";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export interface PostCardProps {
  item: StoryItem;
  isPeoplesPick?: boolean;
}

function formatPostDate(raw?: string): string {
  if (!raw || isTodo(raw)) return "";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (isoMatch) {
    const dt = new Date(
      Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])),
    );
    if (!Number.isNaN(dt.getTime())) {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(dt);
    }
  }
  return raw;
}

export function PostCard({ item, isPeoplesPick = false }: PostCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasCover = Boolean(item.coverSrc && !isTodo(item.coverSrc) && !imgFailed);
  const dateLabel = formatPostDate(item.dateISO);

  const openPost = (targetEl?: HTMLElement | null) => {
    openStoryLightbox(item, targetEl);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPost(event.currentTarget);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      data-cursor="view"
      onClick={(e) => openPost(e.currentTarget)}
      onKeyDown={handleKeyDown}
      aria-label={`Read LinkedIn post: ${item.title}`}
      className="group relative flex cursor-pointer items-center gap-3 rounded-xl border border-[#D8D0C4] bg-[#FFFDF8] p-2.5 text-left transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#2458B8] hover:shadow-[0_8px_20px_-10px_rgba(20,17,15,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
    >
      {isPeoplesPick ? (
        <div className="pointer-events-none absolute -top-3 -right-3 z-20">
          <PeoplesPickBadge />
        </div>
      ) : null}

      {hasCover && item.coverSrc ? (
        <div className="relative h-[68px] w-[88px] shrink-0 overflow-hidden rounded-lg border border-[#14110F]/12 bg-[#E9E3DA]">
          <Image
            src={item.coverSrc}
            alt=""
            fill
            sizes="88px"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.topic && !isTodo(item.topic) ? (
            <span className="rounded-full border border-[#2458B8]/30 bg-[#2458B8]/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#1E4794]">
              {item.topic}
            </span>
          ) : null}
          {dateLabel ? (
            <span className="font-mono text-[10px] text-[#14110F]/60">
              {dateLabel}
            </span>
          ) : null}
        </div>

        <h3 className="mt-1 truncate font-sans text-[13px] font-bold leading-snug text-[#14110F] group-hover:text-[#2458B8]">
          {item.title}
        </h3>

        {item.excerpt && !isTodo(item.excerpt) ? (
          <p className="mt-0.5 line-clamp-1 font-sans text-[11.5px] leading-snug text-[#14110F]/72">
            {item.excerpt}
          </p>
        ) : null}
      </div>

      <div className="shrink-0">
        <StampButton itemId={item.id} title={item.title} />
      </div>
    </article>
  );
}

export default PostCard;
