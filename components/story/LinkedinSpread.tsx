import { ArrowUpRight } from "lucide-react";
import {
  LinkedinRightList,
  LinkedinStampDial,
} from "@/components/story/LinkedinClient";
import type { StoryData } from "@/data/story";
import { c } from "@/lib/story/stageUnits";
import type { Spread } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

/**
 * Chapter 04 LinkedIn spread matching Reference 6 (cobalt blue left + cream most-stamped list).
 * Overlapping postcard sticker is rendered cleanly in OrnamentLayer.
 */
export function buildLinkedinSpread(data: StoryData): Spread | null {
  const { linkedin } = data.chapters;
  if (!linkedin.profileUrl || isTodo(linkedin.profileUrl)) {
    return null;
  }

  const usable = linkedin.items
    .filter(
      (item) =>
        Boolean(item.id && item.title && item.url) &&
        !isTodo(item.title) &&
        !isTodo(item.url),
    )
    .slice(0, 5);

  if (usable.length === 0) {
    return null;
  }

  return {
    id: "linkedin",
    hash: "#story-linkedin",
    tabLabel: "LinkedIn",
    tabColor: "#275CB5",
    left: {
      id: "linkedin-left",
      theme: "blue",
      node: (
        <div
          className="flex h-full flex-col justify-between text-[#FFFDF8]"
          style={{ gap: c(0.18) }}
        >
          <div className="flex items-center justify-between border-b border-[#FFFDF8]/25 pb-[4%]">
            <p
              className="font-mono font-semibold uppercase text-[#FFFDF8]/85"
              style={{ fontSize: c(0.145), letterSpacing: "0.18em" }}
            >
              No 04 · LINKEDIN
            </p>
            <span
              className="font-mono uppercase text-[#FFFDF8]/80"
              style={{ fontSize: c(0.145), letterSpacing: "0.12em" }}
            >
              {usable.length} DISPATCHES
            </span>
          </div>

          <div>
            <h2
              className="font-serif text-[#FFFDF8]"
              style={{ fontSize: c(0.7), lineHeight: 0.94 }}
            >
              Posts
              <span className="block italic text-[#F4CA3A]">worth a stamp.</span>
            </h2>
            <p
              className="font-sans text-[#FFFDF8]/85"
              style={{ marginTop: c(0.12), fontSize: c(0.17), lineHeight: 1.4 }}
            >
              {linkedin.note}
            </p>
          </div>

          <LinkedinStampDial items={usable} />

          <div className="border-t border-[#FFFDF8]/25 pt-[5%]">
            <a
              href={linkedin.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF8] font-mono font-bold uppercase text-[#14110F] transition-colors hover:bg-[#F4CA3A]"
              style={{
                padding: `${c(0.1)} ${c(0.2)}`,
                fontSize: c(0.145),
                letterSpacing: "0.14em",
              }}
            >
              <span>View LinkedIn</span>
              <ArrowUpRight style={{ width: c(0.18), height: c(0.18) }} aria-hidden="true" />
            </a>
          </div>
        </div>
      ),
    },
    right: {
      id: "linkedin-right",
      theme: "paper",
      node: (
        <div
          className="relative flex h-full flex-col justify-between text-[#14110F]"
          style={{ gap: c(0.15) }}
        >
          <div className="border-b border-[#D8D0C4] pb-[4%]">
            <h3
              className="font-display uppercase text-[#14110F]"
              style={{ fontSize: c(0.45), lineHeight: 0.95 }}
            >
              Most stamped
            </h3>
            <p
              className="font-mono uppercase text-[#14110F]/60"
              style={{ fontSize: c(0.135), letterSpacing: "0.14em", marginTop: c(0.04) }}
            >
              PITCHES · HACKATHONS · AWARDS
            </p>
          </div>

          <LinkedinRightList items={usable} />
        </div>
      ),
    },
  };
}

export default buildLinkedinSpread;
