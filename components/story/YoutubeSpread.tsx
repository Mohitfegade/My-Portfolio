import {
  YoutubeLeftBlueprint,
  YoutubeRightSheet,
} from "@/components/story/YoutubeClient";
import type { StoryData } from "@/data/story";
import type { StoryYoutubeChannelStats } from "@/lib/story/youtubeFeed";
import type { Spread, StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

export function buildYoutubeSpread(
  data: StoryData,
  items: StoryItem[],
  channel?: StoryYoutubeChannelStats,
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
        <YoutubeLeftBlueprint
          handle={data.youtube.handle}
          channelUrl={data.youtube.channelUrl}
          channel={channel}
          items={usable}
        />
      ),
    },
    right: {
      id: "youtube-right",
      theme: "coral",
      node: (
        <YoutubeRightSheet
          items={usable}
          note={data.chapters.youtube.note}
          handle={data.youtube.handle}
          subscribeHref={subscribeHref}
        />
      ),
    },
  };
}

export default buildYoutubeSpread;
