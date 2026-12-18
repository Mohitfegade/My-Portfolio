"use client";

import { useState } from "react";
import Image from "next/image";
import { Sparkles } from "lucide-react";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";
import { openStoryViewer } from "@/components/story/StoryViewer";

export interface StoryPolaroidsProps {
  stories: StoryItem[];
  className?: string;
}

function readString(obj: object, key: string): string {
  if (key in obj) {
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === "string") return val;
  }
  return "";
}

function getStoryLabel(story: StoryItem): string {
  return (
    readString(story, "title") ||
    readString(story, "label") ||
    readString(story, "name") ||
    "Story"
  );
}

function getStoryCover(story: StoryItem): string {
  const direct =
    readString(story, "coverSrc") ||
    readString(story, "thumbnailSrc") ||
    readString(story, "cover");
  if (direct && !isTodo(direct)) return direct;

  if ("frames" in story && Array.isArray((story as Record<string, unknown>).frames)) {
    const frames = (story as Record<string, unknown>).frames as unknown[];
    for (const frame of frames) {
      if (frame && typeof frame === "object") {
        const src = readString(frame, "src");
        if (src && !isTodo(src)) return src;
      }
    }
  }
  return "";
}

function getStoryKey(story: StoryItem, index: number): string {
  return readString(story, "id") || `${getStoryLabel(story)}-${index}`;
}

/**
 * Renders a row of circular story-highlight polaroid buttons (`h-16 w-16`)
 * that launch the full-screen StoryViewer on click.
 */
export function StoryPolaroids({ stories, className = "" }: StoryPolaroidsProps) {
  const [failedKeys, setFailedKeys] = useState<Record<string, true>>({});

  if (stories.length === 0) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label="Instagram story highlights"
      className={`flex flex-wrap items-start gap-3.5 ${className}`.trim()}
    >
      {stories.map((story, index) => {
        const key = getStoryKey(story, index);
        const label = getStoryLabel(story);
        const coverSrc = getStoryCover(story);
        const showImage = Boolean(coverSrc) && !failedKeys[key];

        return (
          <button
            key={key}
            type="button"
            data-cursor="view"
            onClick={(event) =>
              openStoryViewer(stories, index, event.currentTarget)
            }
            aria-label={`Open story highlight: ${label}`}
            className="group flex w-[72px] shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            <span className="rounded-full bg-gradient-to-tr from-[#D63A7A] via-[#FF6A13] to-[#F7B267] p-[2.5px] shadow-sm transition-transform duration-200 group-hover:scale-105">
              <span className="relative block h-16 w-16 overflow-hidden rounded-full border-2 border-[#FAF7F2] bg-[#FAF7F2]">
                {showImage ? (
                  <Image
                    src={coverSrc}
                    alt={label}
                    fill
                    sizes="64px"
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setFailedKeys((prev) =>
                        prev[key] ? prev : { ...prev, [key]: true },
                      )
                    }
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-[#F4DCE6] text-[#D63A7A]">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
              </span>
            </span>

            <span className="w-full truncate font-mono text-[10px] font-medium tracking-[0.04em] text-[#14110F]/80 transition-opacity group-hover:opacity-100 group-hover:text-[#D63A7A]">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default StoryPolaroids;
