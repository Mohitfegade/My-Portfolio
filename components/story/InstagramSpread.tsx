import { ArrowUpRight } from "lucide-react";
import { InstagramRightTicket } from "@/components/story/InstagramClient";
import type { StoryData } from "@/data/story";
import { c } from "@/lib/story/stageUnits";
import type { Spread, StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export function buildInstagramSpread(data: StoryData): Spread | null {
  const { instagram } = data.chapters;
  if (!instagram.handle || isTodo(instagram.handle) || isTodo(instagram.profileUrl)) {
    return null;
  }

  const usableItems = instagram.items
    .filter(
      (item) =>
        Boolean(item.id && item.title && item.url && item.coverSrc) &&
        !isTodo(item.title) &&
        !isTodo(item.url) &&
        !isTodo(item.coverSrc),
    )
    .slice(0, 6);

  const usableStories: StoryItem[] = instagram.stories
    .filter(
      (story) =>
        Boolean(story.id && story.title && story.coverSrc) &&
        !isTodo(story.title) &&
        !isTodo(story.coverSrc) &&
        story.frames.some((f) => Boolean(f.src) && !isTodo(f.src)),
    )
    .map((story) => ({
      id: story.id,
      platform: "instagram",
      kind: "story",
      title: story.title,
      coverSrc: story.coverSrc,
      url: instagram.profileUrl,
      ...(story.frames ? { frames: story.frames } : {}),
    })) as StoryItem[];

  if (usableItems.length === 0 && usableStories.length === 0) {
    return null;
  }

  return {
    id: "instagram",
    hash: "#story-instagram",
    tabLabel: "Instagram",
    tabColor: "#275CB5",
    left: {
      id: "instagram-left",
      theme: "paper",
      node: (
        <div
          className="flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.18) }}
        >
          <div className="flex items-center justify-between border-b border-[#14110F]/15 pb-[4%]">
            <p
              className="font-mono font-semibold uppercase text-[#14110F]/70"
              style={{ fontSize: c(0.145), letterSpacing: "0.18em" }}
            >
              No 03 · INSTAGRAM
            </p>
            <span
              className="font-mono text-[#14110F]/70"
              style={{ fontSize: c(0.145), letterSpacing: "0.08em" }}
            >
              {instagram.handle}
            </span>
          </div>

          <div>
            <p
              className="font-display tabular-nums text-[#275CB5]"
              style={{ fontSize: c(1.32), lineHeight: 0.85 }}
            >
              {usableItems.length > 0 ? usableItems.length : usableStories.length}
            </p>
            <p
              className="font-serif italic text-[#14110F]"
              style={{ marginTop: c(0.09), fontSize: c(0.27), lineHeight: 1.25 }}
            >
              {usableItems.length > 0
                ? "reels and visual notes shared on Instagram."
                : "story highlights archived so far."}
            </p>
            <p
              className="font-sans text-[#14110F]/75"
              style={{ marginTop: c(0.09), fontSize: c(0.17), lineHeight: 1.4 }}
            >
              {instagram.note}
            </p>
          </div>

          {usableStories.length > 0 ? (
            <div className="border-t border-[#14110F]/15 pt-[5%]">
              <p
                className="font-display tabular-nums text-[#275CB5]"
                style={{ fontSize: c(0.7), lineHeight: 0.9 }}
              >
                {usableStories.length}
              </p>
              <p
                className="font-serif italic text-[#14110F]/85"
                style={{ fontSize: c(0.21), marginTop: c(0.05) }}
              >
                story highlights curated inside the pass.
              </p>
            </div>
          ) : null}

          <div className="border-t border-[#14110F]/15 pt-[5%]">
            <a
              href={instagram.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#14110F] font-mono font-bold uppercase text-[#FFFDF8] transition-colors hover:bg-[#275CB5]"
              style={{
                padding: `${c(0.1)} ${c(0.2)}`,
                fontSize: c(0.145),
                letterSpacing: "0.14em",
              }}
            >
              <span>Follow {instagram.handle}</span>
              <ArrowUpRight style={{ width: c(0.18), height: c(0.18) }} aria-hidden="true" />
            </a>
          </div>
        </div>
      ),
    },
    right: {
      id: "instagram-right",
      theme: "paper",
      node: (
        <InstagramRightTicket
          items={usableItems}
          stories={usableStories}
        />
      ),
    },
  };
}

export default buildInstagramSpread;
