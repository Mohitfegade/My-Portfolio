"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LayoutGrid, Map as MapIcon } from "lucide-react";
import defaultProjects from "@/data/projects";
import {
  DEFAULT_TIME_OF_DAY,
  resolveBuildingState,
  type BuildingGlowState,
  type TimeOfDay,
} from "@/lib/timeOfDay";
import { WORK_EASE } from "@/lib/workMotion";
import type { Project, WorkViewMode } from "@/types/work";
import TimeToggle from "./TimeToggle";
import "@/styles/town-theme.css";

const TownScenePlaceholder = () => (
  <div
    aria-hidden="true"
    className="h-[68svh] w-full rounded-[28px] border border-[var(--ink)]/12 bg-[var(--town-bg,var(--bg))] shadow-[0_24px_60px_-24px_rgba(20,17,15,0.14)] transition-[background-color,border-color,box-shadow] duration-700 motion-reduce:transition-none [[data-time='evening']_&]:border-[#FFFDF8]/25 [[data-time='evening']_&]:shadow-[0_24px_60px_-20px_rgba(247,166,107,0.22),0_20px_50px_-24px_rgba(27,23,48,0.5)] md:h-[clamp(480px,min(74svh,calc(100svh-240px)),720px)]"
  />
);

const TownScene = dynamic(() => import("./TownScene"), {
  ssr: false,
  loading: TownScenePlaceholder,
});
const ProjectDrawer = dynamic(() => import("./ProjectDrawer"), { ssr: false });
const ProjectList = dynamic(() => import("./ProjectList"));

export interface WorkSectionProps {
  projects?: Project[];
}

export function WorkSection({ projects = defaultProjects }: WorkSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion ?? false;

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [viewMode, setViewMode] = useState<WorkViewMode>("scene");
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(DEFAULT_TIME_OF_DAY);
  const [announcement, setAnnouncement] = useState<string>("");
  const [shouldMountScene, setShouldMountScene] = useState(false);

  const selectedId = selectedProject?.id ?? null;

  const buildingStates = useMemo<Record<string, BuildingGlowState>>(() => {
    const next: Record<string, BuildingGlowState> = {};
    for (const project of projects) {
      next[project.id] = resolveBuildingState(
        project.id,
        hoveredId,
        selectedId,
      );
    }
    return next;
  }, [projects, hoveredId, selectedId]);

  const sectionRef = useRef<HTMLElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (shouldMountScene) return;

    const activate = () => setShouldMountScene(true);

    if (
      typeof window !== "undefined" &&
      (window.scrollY > 24 || window.location.hash === "#projects")
    ) {
      const rafId = window.requestAnimationFrame(activate);
      return () => window.cancelAnimationFrame(rafId);
    }

    const sectionEl = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (sectionEl && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry && entry.isIntersecting && entry.intersectionRatio >= 0.05) {
            activate();
            observer?.disconnect();
          }
        },
        { threshold: [0, 0.05], rootMargin: "0px" },
      );
      observer.observe(sectionEl);
    }

    const handleScroll = () => {
      if (window.scrollY > 24) {
        activate();
      }
    };
    const handleHashChange = () => {
      if (window.location.hash === "#projects") {
        activate();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("hashchange", handleHashChange, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [shouldMountScene]);

  const handleViewModeChange = useCallback(
    (nextMode: WorkViewMode) => {
      if (nextMode === viewMode) return;
      setViewMode(nextMode);
      setHoveredId(null);
      if (nextMode === "scene") {
        setShouldMountScene(true);
      }
      setAnnouncement(
        nextMode === "scene"
          ? "Switched to scene view."
          : "Switched to list view.",
      );
    },
    [viewMode],
  );

  const handleTimeOfDayChange = useCallback(
    (nextTime: TimeOfDay) => {
      if (nextTime === timeOfDay) return;
      setTimeOfDay(nextTime);
      setAnnouncement(
        nextTime === "evening"
          ? "Switched to evening view."
          : "Switched to day view.",
      );
    },
    [timeOfDay],
  );

  const handleSelectFromScene = useCallback(
    (project: Project, triggerEl: HTMLButtonElement | null, isTouch: boolean) => {
      if (isTouch && hoveredId !== project.id) {
        setHoveredId(project.id);
        setAnnouncement(
          `${project.name}: ${project.oneLiner}. Tap again to open details.`,
        );
        return;
      }

      returnFocusRef.current = triggerEl;
      setSelectedProject(project);
      setHoveredId(null);
      setAnnouncement(`Selected ${project.name}. Project details opened.`);
    },
    [hoveredId],
  );

  const handleListSelect = useCallback(
    (project: Project, triggerEl: HTMLElement | null) => {
      returnFocusRef.current = triggerEl;
      setSelectedProject(project);
      setHoveredId(null);
      setAnnouncement(`Selected ${project.name}. Project details opened.`);
    },
    [],
  );

  const handleCloseDrawer = useCallback(() => {
    if (selectedProject) {
      setAnnouncement(`Closed ${selectedProject.name} project details.`);
    }
    setSelectedProject(null);
  }, [selectedProject]);

  const viewTransition = reducedMotion
    ? { duration: 0.01 }
    : { duration: 0.24, ease: WORK_EASE };

  return (
    <section
      ref={sectionRef}
      id="projects"
      aria-labelledby="projects-heading"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-6 pb-4 text-[var(--ink)] md:pt-8 md:pb-6"
    >
      <div className="mx-auto mb-5 flex max-w-[1320px] flex-wrap items-end justify-between gap-4 px-4 sm:px-6 md:mb-6">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.22em] text-[var(--ink)]/75">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
            />
            <span>PROJECTS</span>
          </p>
          <h2
            id="projects-heading"
            className="mt-1 font-display text-[clamp(2rem,3.6vw,3.15rem)] leading-[0.95] tracking-tight text-[var(--ink)]"
          >
            Projects
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <TimeToggle
            time={timeOfDay}
            onChange={handleTimeOfDayChange}
            reducedMotion={reducedMotion}
          />

          <div
            role="group"
            aria-label="Projects view mode"
            className="inline-flex items-center rounded-full border border-[var(--ink)]/15 bg-[var(--surface)] p-1 shadow-xs"
          >
            <button
              type="button"
              aria-pressed={viewMode === "scene"}
              onClick={() => handleViewModeChange("scene")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                viewMode === "scene"
                  ? "bg-[var(--ink)] text-[var(--surface)]"
                  : "text-[var(--ink)]/70 hover:text-[var(--ink)]"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scene view</span>
            </button>

            <button
              type="button"
              aria-pressed={viewMode === "list"}
              onClick={() => handleViewModeChange("list")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                viewMode === "list"
                  ? "bg-[var(--ink)] text-[var(--surface)]"
                  : "text-[var(--ink)]/70 hover:text-[var(--ink)]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List view</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1320px] px-3 sm:px-6">
        <AnimatePresence initial={false} mode="wait">
          {viewMode === "scene" ? (
            <motion.div
              key="scene"
              data-time={timeOfDay}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={viewTransition}
              className={`transition-shadow duration-700 motion-reduce:transition-none lg:rounded-[28px] ${
                timeOfDay === "evening"
                  ? "lg:shadow-[0_0_56px_-12px_rgba(247,166,107,0.22),0_24px_64px_-24px_rgba(27,23,48,0.35)]"
                  : ""
              }`}
            >
              {shouldMountScene ? (
                <TownScene
                  projects={projects}
                  hoveredId={hoveredId}
                  selectedId={selectedId}
                  reducedMotion={reducedMotion}
                  timeOfDay={timeOfDay}
                  buildingStates={buildingStates}
                  onHoveredIdChange={setHoveredId}
                  onSelectProject={handleSelectFromScene}
                />
              ) : (
                <TownScenePlaceholder />
              )}
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={viewTransition}
            >
              <ProjectList
                projects={projects}
                onSelect={handleListSelect}
                selectedId={selectedProject?.id ?? null}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="relative z-[60]">
        <ProjectDrawer
          project={selectedProject}
          onClose={handleCloseDrawer}
          returnFocusRef={returnFocusRef}
        />
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </section>
  );
}

export default WorkSection;
