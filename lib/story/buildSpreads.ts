import { buildAboutSpread } from "@/components/story/AboutSpread";
import { buildHelloSpread } from "@/components/story/HelloSpread";
import { buildInstagramSpread } from "@/components/story/InstagramSpread";
import { buildLinkedinSpread } from "@/components/story/LinkedinSpread";
import { buildRoadmapSpread } from "@/components/story/RoadmapSpread";
import { buildYoutubeSpread } from "@/components/story/YoutubeSpread";
import type { UploadDayPoint } from "@/components/book/art/SideCard";
import { roadmapItems } from "@/data/roadmap";
import { storyData } from "@/data/story";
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
  const [youtubeResult] = await Promise.allSettled([getStoryYoutubeData()]);
  const youtubeItems: StoryItem[] =
    youtubeResult.status === "fulfilled" && Array.isArray(youtubeResult.value.items)
      ? youtubeResult.value.items
      : [];
  const youtubeUploadDays: UploadDayPoint[] =
    youtubeResult.status === "fulfilled" &&
    Array.isArray(youtubeResult.value.uploadDays)
      ? youtubeResult.value.uploadDays
      : [];

  const candidateSpreads: Array<Spread | null> = [
    buildAboutSpread(storyData),
    buildYoutubeSpread(storyData, youtubeItems),
    buildInstagramSpread(storyData),
    buildLinkedinSpread(storyData),
    buildRoadmapSpread(roadmapItems, storyData.youtube.channelUrl),
  ];

  const activeSpreads = candidateSpreads.filter(
    (spread): spread is Spread => spread !== null,
  );

  const chapterMetas: StoryChapterMeta[] = activeSpreads.map((spread) => ({
    id: spread.id,
    hash: spread.hash,
    tabLabel: spread.tabLabel,
    tabColor: spread.tabColor,
  }));

  const stampableCount =
    youtubeItems.length +
    storyData.chapters.instagram.items.length +
    storyData.chapters.linkedin.items.length;

  const helloSpread = buildHelloSpread(storyData, chapterMetas, stampableCount);
  const spreads = helloSpread ? [...activeSpreads, helloSpread] : activeSpreads;

  return { spreads, youtubeUploadDays };
}

/**
 * Compatibility helper returning spreads directly.
 */
export async function buildSpreads(): Promise<Spread[]> {
  const { spreads } = await buildStorySceneData();
  return spreads;
}
