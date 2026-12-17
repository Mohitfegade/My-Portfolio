import { ArrowUpRight } from "lucide-react";
import { YoutubeRightSheet } from "@/components/story/YoutubeClient";
import type { StoryData } from "@/data/story";
import { c } from "@/lib/story/stageUnits";
import type { Spread, StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export function buildYoutubeSpread(
  data: StoryData,
  items: StoryItem[],
): Spread | null {
  const usable = items
    .filter((item) => Boolean(item.id && item.title && !isTodo(item.title)))
    .slice(0, 6);

  if (usable.length === 0) {
    return null;
  }

  const subscribeHref = data.youtube.channelUrl.includes("?")
    ? `${data.youtube.channelUrl}&sub_confirmation=1`
    : `${data.youtube.channelUrl}?sub_confirmation=1`;

  return {
    id: "youtube",
    hash: "#social",
    tabLabel: "YouTube",
    tabColor: "#EA5242",
    left: {
      id: "youtube-left",
      theme: "coral",
      node: (
        <div
          className="flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.2) }}
        >
          <div className="flex items-center justify-between border-b border-[#14110F]/20 pb-[5%]">
            <p
              className="font-mono font-semibold uppercase text-[#14110F]/80"
              style={{ fontSize: c(0.15), letterSpacing: "0.18em" }}
            >
              No 02 · VIDEO LOG
            </p>
            <span
              className="font-mono text-[#14110F]/80"
              style={{ fontSize: c(0.145), letterSpacing: "0.1em" }}
            >
              {data.youtube.handle}
            </span>
          </div>

          <div className="my-auto">
            <h2
              className="font-display uppercase text-[#14110F]"
              style={{
                fontSize: c(1.42),
                lineHeight: 0.85,
                letterSpacing: "-0.02em",
              }}
            >
              WATCH.
            </h2>
            <p
              className="font-serif italic text-[#14110F]/90"
              style={{
                marginTop: c(0.2),
                fontSize: c(0.28),
                lineHeight: 1.25,
              }}
            >
              {data.chapters.youtube.note}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-[#14110F]/20 pt-[6%]">
            <a
              href={subscribeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#14110F] font-mono font-bold uppercase text-[#FFFDF8] transition-colors hover:bg-[#FFFDF8] hover:text-[#14110F]"
              style={{
                padding: `${c(0.11)} ${c(0.22)}`,
                fontSize: c(0.15),
                letterSpacing: "0.14em",
              }}
            >
              <span>Subscribe</span>
              <ArrowUpRight style={{ width: c(0.18), height: c(0.18) }} aria-hidden="true" />
            </a>

            <span
              className="font-mono uppercase text-[#14110F]/70"
              style={{ fontSize: c(0.135), letterSpacing: "0.12em" }}
            >
              16:9 CADENCE
            </span>
          </div>
        </div>
      ),
    },
    right: {
      id: "youtube-right",
      theme: "coral",
      node: <YoutubeRightSheet items={usable} />,
    },
  };
}

export default buildYoutubeSpread;
