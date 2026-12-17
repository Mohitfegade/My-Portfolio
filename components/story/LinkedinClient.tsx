"use client";

import { useState } from "react";
import { openStoryLightbox } from "@/components/story/Lightbox";
import { getPeoplesPickId } from "@/components/story/PeoplesPick";
import { PostCard } from "@/components/story/PostCard";
import { StampChapterProvider, useChapterStamps } from "@/components/story/useStamps";
import { c } from "@/lib/story/stageUnits";
import type { StoryItem } from "@/lib/story/types";

export function LinkedinStampDial({ items }: { items: StoryItem[] }) {
  const visible = items.slice(0, 4);
  if (visible.length === 0) return null;

  return (
    <div
      className="relative flex flex-col items-center justify-center rounded-2xl border border-[#FFFDF8]/25 bg-[#1C4793]/55"
      style={{ padding: `${c(0.2)} ${c(0.18)}` }}
    >
      <svg
        viewBox="0 0 260 132"
        className="w-full"
        style={{ maxWidth: c(3.6) }}
        aria-hidden="true"
      >
        <path
          d="M 24 114 A 106 106 0 0 1 236 114"
          fill="none"
          stroke="rgba(255,253,248,0.28)"
          strokeWidth="2"
        />
        <path
          d="M 44 114 A 86 86 0 0 1 216 114"
          fill="none"
          stroke="#F4CA3A"
          strokeWidth="2"
          strokeDasharray="4 4"
        />

        {visible.map((item, i) => {
          const angleDeg =
            visible.length === 1 ? -90 : -155 + (i * 130) / (visible.length - 1);
          const rad = (angleDeg * Math.PI) / 180;
          const x = 130 + 96 * Math.cos(rad);
          const y = 114 + 96 * Math.sin(rad);
          return (
            <g key={item.id}>
              <line
                x1="130"
                y1="114"
                x2={x}
                y2={y}
                stroke={i === 0 ? "#F4CA3A" : "rgba(255,253,248,0.45)"}
                strokeWidth={i === 0 ? "2.4" : "1.2"}
              />
              <circle
                cx={x}
                cy={y}
                r="10"
                fill={i === 0 ? "#F4CA3A" : "#FFFDF8"}
                stroke="#14110F"
                strokeWidth="1.5"
              />
              <text
                x={x}
                y={y + 3.5}
                textAnchor="middle"
                fill="#14110F"
                fontSize="9.5"
                fontWeight="700"
                style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
              >
                {i + 1}
              </text>
            </g>
          );
        })}

        <circle cx="130" cy="114" r="7" fill="#F4CA3A" stroke="#14110F" strokeWidth="1.5" />
      </svg>

      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {visible.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={(e) => openStoryLightbox(item, e.currentTarget)}
            className="cursor-pointer rounded-full border border-[#FFFDF8]/30 bg-[#FFFDF8]/12 px-2 py-0.5 font-mono text-[#FFFDF8] transition-colors hover:border-[#F4CA3A] hover:bg-[#F4CA3A] hover:text-[#14110F]"
            style={{ fontSize: c(0.13), letterSpacing: "0.08em" }}
          >
            {idx + 1}. {item.topic ?? "POST"}
          </button>
        ))}
      </div>
    </div>
  );
}

function LinkedinListInner({ items }: { items: StoryItem[] }) {
  const { stamps, enabled } = useChapterStamps();
  const [showAll, setShowAll] = useState(false);

  const sorted = [...items].sort((a, b) => {
    const aCount = stamps[a.id]?.count ?? 0;
    const bCount = stamps[b.id]?.count ?? 0;
    return bCount - aCount;
  });

  const displayItems = showAll ? sorted.slice(0, 5) : sorted.slice(0, 3);
  const pickId = enabled
    ? getPeoplesPickId(
        stamps,
        displayItems.map((item) => item.id),
      )
    : null;

  return (
    <div className="flex flex-1 flex-col justify-between gap-2">
      <div className="flex flex-1 flex-col justify-center gap-2">
        {displayItems.map((item) => (
          <PostCard
            key={item.id}
            item={item}
            isPeoplesPick={pickId === item.id}
          />
        ))}
      </div>

      {sorted.length > 3 ? (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="self-start cursor-pointer font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#275CB5] underline underline-offset-4 hover:text-[#14110F]"
        >
          {showAll ? "Show top 3" : `+ Show all ${sorted.length} dispatches`}
        </button>
      ) : null}
    </div>
  );
}

export function LinkedinRightList({ items }: { items: StoryItem[] }) {
  const visible = items.slice(0, 5);
  return (
    <StampChapterProvider itemIds={visible.map((i) => i.id)}>
      <LinkedinListInner items={visible} />
    </StampChapterProvider>
  );
}
