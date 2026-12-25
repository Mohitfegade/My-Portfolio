import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import JourneyDivider from "@/components/JourneyDivider";
import ActivitySection from "@/components/ActivitySection";
import ActivitySkeleton from "@/components/ActivitySkeleton";
import CustomCursor from "@/components/CustomCursor";
import ProjectsSection from "@/components/projects/ProjectsSection";
import { siteData } from "@/data/site";
import { SECTION_MIN_HEIGHTS } from "@/lib/layout/sectionSizes";

import StorySection from "@/components/story/StorySection";
const SkillsSection = dynamic(() => import("@/components/SkillsSection"));
const JourneySection = dynamic(() => import("@/components/JourneySection"));
const Footer = dynamic(() => import("@/components/Footer"));

function resolvePublicAsset(candidates: Array<string | undefined>, fallback: string): string {
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (!candidate.startsWith("/")) {
      return candidate;
    }

    const publicFilePath = path.join(
      process.cwd(),
      "public",
      candidate.replace(/^\/+/, ""),
    );

    if (fs.existsSync(publicFilePath)) {
      return candidate;
    }
  }

  return fallback;
}

function SectionFallback({ minHeight }: { minHeight: string }) {
  return (
    <div
      aria-hidden="true"
      className="w-full"
      style={{ minHeight }}
    />
  );
}

export default function HomePage() {
  const portraitSrc = resolvePublicAsset(
    [
      siteData.portrait.dissolvedSrc,
      siteData.portrait.src,
      siteData.portrait.fallbackSrc,
    ],
    siteData.portrait.fallbackSrc,
  );
  const customVacuumImageSrc = resolvePublicAsset(
    ["/vacuum.webp", "/vacuum.png"],
    "",
  );

  return (
    <>
      <CustomCursor />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <Hero portraitSrc={portraitSrc} />
        <div
          style={{
            contentVisibility: "auto",
            containIntrinsicBlockSize: SECTION_MIN_HEIGHTS.story,
          }}
        >
          <Suspense
            fallback={<SectionFallback minHeight={SECTION_MIN_HEIGHTS.story} />}
          >
            <StorySection />
          </Suspense>
        </div>
        <div
          style={{
            contentVisibility: "auto",
            containIntrinsicBlockSize: SECTION_MIN_HEIGHTS.skills,
          }}
        >
          <Suspense
            fallback={<SectionFallback minHeight={SECTION_MIN_HEIGHTS.skills} />}
          >
            <SkillsSection
              customVacuumImageSrc={customVacuumImageSrc || undefined}
            />
          </Suspense>
        </div>
        <div
          style={{
            contentVisibility: "auto",
            containIntrinsicBlockSize: SECTION_MIN_HEIGHTS.projects,
          }}
        >
          <Suspense
            fallback={
              <SectionFallback minHeight={SECTION_MIN_HEIGHTS.projects} />
            }
          >
            <ProjectsSection />
          </Suspense>
        </div>
        <JourneyDivider />
        <Suspense
          fallback={<SectionFallback minHeight={SECTION_MIN_HEIGHTS.journey} />}
        >
          <JourneySection />
        </Suspense>
        <div
          style={{
            contentVisibility: "auto",
            containIntrinsicBlockSize: SECTION_MIN_HEIGHTS.activity,
          }}
        >
          <Suspense
            fallback={
              <div style={{ minHeight: SECTION_MIN_HEIGHTS.activity }}>
                <ActivitySkeleton />
              </div>
            }
          >
            <ActivitySection />
          </Suspense>
        </div>
      </main>
      <div
        style={{
          contentVisibility: "auto",
          containIntrinsicBlockSize: SECTION_MIN_HEIGHTS.footer,
        }}
      >
        <Suspense
          fallback={<SectionFallback minHeight={SECTION_MIN_HEIGHTS.footer} />}
        >
          <Footer />
        </Suspense>
      </div>
    </>
  );
}
