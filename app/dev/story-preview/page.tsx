import { notFound } from "next/navigation";

export default async function DevStoryPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const [
    {
      FIXTURE_ROADMAP_ITEMS,
      FIXTURE_STORY_DATA,
      FIXTURE_YOUTUBE_ITEMS,
    },
    { buildAboutSpread },
    { buildYoutubeSpread },
    { buildInstagramSpread },
    { buildLinkedinSpread },
    { buildRoadmapSpread },
    { buildHelloSpread },
    { default: StoryPreviewClient },
  ] = await Promise.all([
    import("@/lib/story/fixtures"),
    import("@/components/story/AboutSpread"),
    import("@/components/story/YoutubeSpread"),
    import("@/components/story/InstagramSpread"),
    import("@/components/story/LinkedinSpread"),
    import("@/components/story/RoadmapSpread"),
    import("@/components/story/HelloSpread"),
    import("./StoryPreviewClient"),
  ]);

  const baseSpreads = [
    buildAboutSpread(FIXTURE_STORY_DATA),
    buildYoutubeSpread(FIXTURE_STORY_DATA, FIXTURE_YOUTUBE_ITEMS),
    buildInstagramSpread(FIXTURE_STORY_DATA),
    buildLinkedinSpread(FIXTURE_STORY_DATA),
    buildRoadmapSpread(
      FIXTURE_ROADMAP_ITEMS,
      FIXTURE_STORY_DATA.youtube.channelUrl,
    ),
  ].filter((s): s is NonNullable<typeof s> => s !== null);

  const chapterMetas = baseSpreads.map((s) => ({
    id: s.id,
    hash: s.hash,
    tabLabel: s.tabLabel,
    tabColor: s.tabColor,
  }));

  const helloSpread = buildHelloSpread(
    FIXTURE_STORY_DATA,
    chapterMetas,
    FIXTURE_YOUTUBE_ITEMS.length +
      FIXTURE_STORY_DATA.chapters.instagram.items.length +
      FIXTURE_STORY_DATA.chapters.linkedin.items.length,
  );

  return <StoryPreviewClient spreads={[...baseSpreads, helloSpread]} />;
}
