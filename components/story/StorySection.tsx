import FlipBook from "@/components/book/FlipBook";
import { LightboxHost } from "@/components/story/Lightbox";
import { StoryFonts } from "@/components/story/StoryFonts";
import { StoryViewerHost } from "@/components/story/StoryViewer";
import { buildStorySceneData } from "@/lib/story/buildSpreads";

export async function StorySection() {
  const { spreads, youtubeUploadDays } = await buildStorySceneData();

  return (
    <section
      id="story"
      aria-label="Legacy Passport"
      className="relative min-h-[max(100vh,640px)] w-full overflow-x-clip bg-[var(--bg)] text-[var(--ink)]"
    >
      <span
        id="about"
        aria-hidden="true"
        className="pointer-events-none block h-0 scroll-mt-0"
      />
      <span
        id="social"
        aria-hidden="true"
        className="pointer-events-none block h-0 scroll-mt-0"
      />
      <StoryFonts>
        <FlipBook spreads={spreads} youtubeUploadDays={youtubeUploadDays} />
        <LightboxHost />
        <StoryViewerHost />
      </StoryFonts>
    </section>
  );
}

export default StorySection;
