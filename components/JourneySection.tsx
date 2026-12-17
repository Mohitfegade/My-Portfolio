"use client";

import { useMemo, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import journeyChapters from "@/data/journey";
import { useJourneyMode } from "@/hooks/useJourneyMode";
import { JourneyContext, useJourneyProgress } from "@/hooks/useJourneyProgress";
import {
  getVisibleJourneyChapters,
  shouldRenderJourneySection,
} from "@/lib/journeyConfig";
import { isDevMode } from "@/lib/todo";
import type { Chapter } from "@/types/journey";
import JourneyStage from "./JourneyStage";
import JourneyStatic from "./JourneyStatic";
import SectionDivider from "./SectionDivider";

export interface JourneySectionProps {
  chapters?: readonly Chapter[];
}

export function JourneySection({
  chapters = journeyChapters,
}: JourneySectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const mode = useJourneyMode();
  const devMode = isDevMode();

  const shouldRender = shouldRenderJourneySection(chapters, devMode);
  const visibleChapters = useMemo(
    () => getVisibleJourneyChapters(chapters, devMode),
    [chapters, devMode],
  );

  const isScrollMode = shouldRender && mode === "scroll" && !reducedMotion;
  const journeyContextValue = useJourneyProgress(
    sectionRef,
    stageRef,
    visibleChapters,
    isScrollMode,
  );

  if (!shouldRender || visibleChapters.length === 0) {
    return null;
  }

  const count = visibleChapters.length;

  return (
    <section
      ref={sectionRef}
      id="journey"
      aria-labelledby="journey-heading"
      className={`relative w-full bg-[var(--bg)] text-[var(--ink)] ${
        isScrollMode ? "scroll-mt-0" : "scroll-mt-24 pt-2 pb-0"
      }`.trim()}
    >
      <h2 id="journey-heading" className="sr-only">
        My Journey
      </h2>

      {isScrollMode ? (
        <div
          className="relative w-full"
          style={{ height: `${Math.max(2, count) * 100}svh` }}
        >
          <JourneyContext.Provider value={journeyContextValue}>
            <JourneyStage
              stageRef={stageRef}
              totalDefinedChapters={chapters.length}
            />
          </JourneyContext.Provider>
        </div>
      ) : (
        <JourneyStatic
          chapters={visibleChapters}
          totalDefinedChapters={chapters.length}
          reducedMotion={reducedMotion}
        />
      )}

      <SectionDivider variant="about-to-skills" />
    </section>
  );
}

export default JourneySection;
