import {
  ConsumptionLeftBlueprint,
  ConsumptionRightBlueprint,
} from "@/components/story/ConsumptionClient";
import { consumptionData } from "@/data/consumption";
import type { ConsumptionFeedData } from "@/lib/story/consumptionFeed";
import type { Spread } from "@/lib/story/types";

export function buildConsumptionSpread(feed: ConsumptionFeedData): Spread {
  return {
    id: "consumption",
    hash: "#consumption",
    tabLabel: "Consuming",
    tabColor: "#18294A",
    left: {
      id: "consumption-left",
      theme: "paper",
      node: (
        <ConsumptionLeftBlueprint
          eyebrow={consumptionData.eyebrow}
          headlineTop={consumptionData.headlineTop}
          headlineBottom={consumptionData.headlineBottom}
          intro={consumptionData.intro}
          tagline={consumptionData.tagline}
          booksSubtitle={consumptionData.booksSubtitle}
          books={consumptionData.books}
        />
      ),
    },
    right: {
      id: "consumption-right",
      theme: "paper",
      node: (
        <ConsumptionRightBlueprint
          videosSubtitle={consumptionData.videosSubtitle}
          videos={feed.videos}
          podcastsSubtitle={consumptionData.podcastsSubtitle}
          podcasts={feed.podcasts}
          musicSubtitle={consumptionData.musicSubtitle}
          music={feed.music}
          comedySubtitle={consumptionData.comedySubtitle}
          comedy={feed.comedy}
        />
      ),
    },
  };
}
