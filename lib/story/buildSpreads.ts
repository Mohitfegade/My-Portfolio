import { buildAboutSpread } from "@/components/story/AboutSpread";
import { buildConsumptionSpread } from "@/components/story/ConsumptionSpread";
import { buildInstagramSpread } from "@/components/story/InstagramSpread";
import { buildLinkedinSpread } from "@/components/story/LinkedinSpread";
import { buildThankYouSpread } from "@/components/story/ThankYouSpread";
import { buildYoutubeSpread } from "@/components/story/YoutubeSpread";
import type { UploadDayPoint } from "@/components/book/art/SideCard";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";
import { storyData } from "@/data/story";
import {
  getConsumptionData,
  type ConsumptionFeedData,
} from "@/lib/story/consumptionFeed";
import type { Spread, StoryChapterMeta, StoryItem } from "@/lib/story/types";
import { getStoryYoutubeData } from "@/lib/story/youtubeFeed";

export type { StoryChapterMeta };

export interface StorySceneData {
  spreads: Spread[];
  youtubeUploadDays: UploadDayPoint[];
}

/**
 * Fetches dynamic chapter feeds and returns the ordered spreads plus YouTube heat-strip data.
 */
export async function buildStorySceneData(): Promise<StorySceneData> {
  const [youtubeResult, consumptionResult] = await Promise.allSettled([
    getStoryYoutubeData(),
    getConsumptionData(),
  ]);
  const consumption: ConsumptionFeedData | null =
    consumptionResult.status === "fulfilled" ? consumptionResult.value : null;
  const youtubeItems: StoryItem[] =
    youtubeResult.status === "fulfilled" && Array.isArray(youtubeResult.value.items)
      ? youtubeResult.value.items
      : [];
  const youtubeUploadDays: UploadDayPoint[] =
    youtubeResult.status === "fulfilled" &&
    Array.isArray(youtubeResult.value.uploadDays)
      ? youtubeResult.value.uploadDays
      : [];

  const youtubeChannel =
    youtubeResult.status === "fulfilled" ? youtubeResult.value.channel : undefined;

  const candidateSpreads: Array<Spread | null> = [
    buildAboutSpread(storyData, {
      projectsCount: projects.length,
      skillsCount: skills.length,
    }),
    buildYoutubeSpread(storyData, youtubeItems, youtubeChannel),
    buildInstagramSpread(storyData),
    buildLinkedinSpread(storyData),
    consumption ? buildConsumptionSpread(consumption) : null,
  ];

  const activeSpreads = candidateSpreads.filter(
    (spread): spread is Spread => spread !== null,
  );

  const thankYouSpread = buildThankYouSpread();
  const spreads = [...activeSpreads, thankYouSpread];

  return { spreads, youtubeUploadDays };
}

/**
 * Compatibility helper returning spreads directly.
 */
export async function buildSpreads(): Promise<Spread[]> {
  const { spreads } = await buildStorySceneData();
  return spreads;
}
