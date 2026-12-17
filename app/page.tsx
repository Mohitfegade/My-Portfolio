import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import SectionDivider from "@/components/SectionDivider";
import JourneyDivider from "@/components/JourneyDivider";
import ActivitySection from "@/components/ActivitySection";
import ActivitySkeleton from "@/components/ActivitySkeleton";
import CustomCursor from "@/components/CustomCursor";
import { siteData } from "@/data/site";
import defaultProjects from "@/data/projects";
import type { Project } from "@/types/work";

import StorySection from "@/components/story/StorySection";
const SkillsSection = dynamic(() => import("@/components/SkillsSection"));
const WorkSection = dynamic(() => import("@/components/WorkSection"));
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

function resolveProjects(): Project[] {
  return defaultProjects.map((project) => ({
    ...project,
    character: {
      ...project.character,
      sprite: resolvePublicAsset(
        [project.character.sprite, project.character.placeholderSprite],
        project.character.placeholderSprite,
      ),
    },
  }));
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
  const resolvedProjects = resolveProjects();
  const customVacuumImageSrc = resolvePublicAsset(
    ["/vacuum.webp", "/vacuum.png"],
    "",
  );

  return (
    <>
      <CustomCursor />
      <Navbar />
      <main>
        <Hero portraitSrc={portraitSrc} />
        <Suspense fallback={null}>
          <StorySection />
        </Suspense>
        <SkillsSection
          customVacuumImageSrc={customVacuumImageSrc || undefined}
        />
        <SectionDivider variant="skills-to-projects" />
        <WorkSection projects={resolvedProjects} />
        <JourneyDivider />
        <JourneySection />
        <Suspense fallback={<ActivitySkeleton />}>
          <ActivitySection />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
