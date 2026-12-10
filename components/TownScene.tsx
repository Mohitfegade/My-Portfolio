"use client";

import { useCallback, useMemo, useRef, type MouseEvent } from "react";
import { SCENE_VIEWBOX } from "@/data/projects";
import { useSceneCursor } from "@/hooks/useSceneCursor";
import { useScenePreset } from "@/hooks/useScenePreset";
import { useWanderers } from "@/hooks/useWanderers";
import {
  buildEveningBuildingCssVars,
  DEFAULT_TIME_OF_DAY,
  resolveBuildingState,
  type BuildingGlowState,
  type TimeOfDay,
} from "@/lib/timeOfDay";
import type { Project, WandererState } from "@/types/work";
import ProjectCard from "./ProjectCard";
import ScenePan from "./ScenePan";
import Student from "./Student";
import TownAmbient from "./TownAmbient";
import TownFar from "./TownFar";
import TownLight from "./TownLight";
import TownMid from "./TownMid";
import TownNear from "./TownNear";

export interface TownSceneProps {
  projects: Project[];
  hoveredId: string | null;
  selectedId: string | null;
  reducedMotion: boolean;
  timeOfDay?: TimeOfDay;
  buildingStates?: Record<string, BuildingGlowState>;
  onHoveredIdChange: (id: string | null) => void;
  onSelectProject: (
    project: Project,
    triggerEl: HTMLButtonElement | null,
    isTouch: boolean,
  ) => void;
}

function normalizeStudentZIndex(wanderer: WandererState): WandererState {
  if (wanderer.zIndex >= 10 && wanderer.zIndex <= 20) {
    return wanderer;
  }

  const laneSpan = Math.max(1, SCENE_VIEWBOX.laneMaxY - SCENE_VIEWBOX.laneMinY);
  const ratio = Math.min(
    1,
    Math.max(0, (wanderer.y - SCENE_VIEWBOX.laneMinY) / laneSpan),
  );

  return {
    ...wanderer,
    zIndex: 10 + Math.round(ratio * 10),
  };
}

function createFallbackWanderer(
  project: Project,
  index: number,
): WandererState {
  const laneMidY = (SCENE_VIEWBOX.laneMinY + SCENE_VIEWBOX.laneMaxY) / 2;
  return {
    id: project.id,
    x: project.building.doorX ?? project.building.x,
    y: laneMidY,
    vx: 0,
    direction: index % 2 === 0 ? 1 : -1,
    mode: "idle",
    scale: 1,
    zIndex: 15,
    stepPhase: 0,
  };
}

export default function TownScene({
  projects,
  hoveredId,
  selectedId,
  reducedMotion,
  timeOfDay = DEFAULT_TIME_OF_DAY,
  buildingStates,
  onHoveredIdChange,
  onSelectProject,
}: TownSceneProps) {
  const resolvedBuildingStates = useMemo(() => {
    if (buildingStates) return buildingStates;
    const map: Record<string, BuildingGlowState> = {};
    for (const p of projects) {
      map[p.id] = resolveBuildingState(p.id, hoveredId, selectedId);
    }
    return map;
  }, [buildingStates, hoveredId, projects, selectedId]);

  const eveningCssVars = useMemo(
    () => (timeOfDay === "evening" ? buildEveningBuildingCssVars() : undefined),
    [timeOfDay],
  );
  const sceneRef = useRef<HTMLDivElement | null>(null);

  const { preset, activeIndex, setActiveIndex } = useScenePreset();
  const { cursorRef, getFacingWithHysteresis, isTouch } = useSceneCursor({
    containerRef: sceneRef,
    reducedMotion,
  });

  const wanderers = useWanderers({
    projects,
    containerRef: sceneRef,
    cursorRef,
    getFacingWithHysteresis,
    hoveredId,
    selectedId,
    reducedMotion,
    studentScale: preset.studentScale,
  });

  const projectById = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  );

  const wandererById = useMemo(
    () =>
      new Map(
        wanderers.map((wanderer) => [
          wanderer.id,
          normalizeStudentZIndex(wanderer),
        ]),
      ),
    [wanderers],
  );

  const hoveredProject = hoveredId ? (projectById.get(hoveredId) ?? null) : null;
  const hoveredWanderer = hoveredId
    ? (wandererById.get(hoveredId) ?? null)
    : null;

  const handleHoverStart = useCallback(
    (id: string) => {
      if (isTouch) return;
      onHoveredIdChange(id);
    },
    [isTouch, onHoveredIdChange],
  );

  const handleHoverEnd = useCallback(
    (id: string) => {
      if (isTouch) return;
      if (hoveredId === id) {
        onHoveredIdChange(null);
      }
    },
    [hoveredId, isTouch, onHoveredIdChange],
  );

  const handleStudentSelect = useCallback(
    (project: Project, triggerEl: HTMLButtonElement | null) => {
      onSelectProject(project, triggerEl, isTouch);
    },
    [isTouch, onSelectProject],
  );

  const handleSceneBackgroundClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (
        event.target instanceof Element &&
        event.target.closest("button, a, [role='button']")
      ) {
        return;
      }
      onHoveredIdChange(null);
    },
    [onHoveredIdChange],
  );

  return (
    <div
      data-time={timeOfDay}
      style={eveningCssVars}
      className={
        preset.isSwipeable
          ? "w-full"
          : `relative h-[clamp(480px,min(74svh,calc(100svh-240px)),720px)] w-full overflow-hidden rounded-[28px] border transition-shadow duration-700 ${
              timeOfDay === "evening"
                ? "border-[#FFFDF8]/25 bg-[var(--town-bg,#2B2A55)] shadow-[0_24px_60px_-20px_rgba(247,166,107,0.22),0_20px_50px_-24px_rgba(27,23,48,0.5)]"
                : "border-[var(--ink)]/12 bg-[var(--bg)] shadow-[0_24px_60px_-24px_rgba(20,17,15,0.14)]"
            }`
      }
    >
      <ScenePan
        projects={projects}
        preset={preset}
        activeIndex={activeIndex}
        onActiveIndexChange={setActiveIndex}
      >
        <div
          ref={sceneRef}
          data-town-scene="true"
          data-time={timeOfDay}
          onClick={handleSceneBackgroundClick}
          className="relative h-full w-full overflow-hidden bg-[var(--town-bg,var(--bg))]"
        >
          <div className="pointer-events-none absolute inset-0 z-0">
            <TownFar timeOfDay={timeOfDay} reducedMotion={reducedMotion} />
          </div>

          <div className="pointer-events-none absolute inset-0 z-[5]">
            <TownMid
              projects={projects}
              timeOfDay={timeOfDay}
              buildingStates={resolvedBuildingStates}
              litProjectId={hoveredId ?? selectedId ?? null}
              reducedMotion={reducedMotion}
            />
          </div>

          <TownLight timeOfDay={timeOfDay} reducedMotion={reducedMotion} />

          <TownAmbient timeOfDay={timeOfDay} reducedMotion={reducedMotion} />

          {projects.map((project, index) => {
            const wanderer =
              wandererById.get(project.id) ??
              createFallbackWanderer(project, index);

            return (
              <Student
                key={project.id}
                project={project}
                wanderer={wanderer}
                facing={wanderer.direction >= 0}
                index={index}
                isHovered={hoveredId === project.id}
                isSelected={selectedId === project.id}
                timeOfDay={timeOfDay}
                buildingState={resolvedBuildingStates[project.id] ?? "idle"}
                isTouch={isTouch}
                reducedMotion={reducedMotion}
                onHoverStart={handleHoverStart}
                onHoverEnd={handleHoverEnd}
                onSelect={handleStudentSelect}
              />
            );
          })}

          <TownNear timeOfDay={timeOfDay} reducedMotion={reducedMotion} />

          <div className="pointer-events-none absolute inset-0 z-[40]">
            <ProjectCard
              project={hoveredProject}
              anchorX={hoveredWanderer?.x ?? 0}
              anchorY={hoveredWanderer?.y ?? 0}
              sceneWidth={SCENE_VIEWBOX.width}
              sceneHeight={SCENE_VIEWBOX.height}
              isTouch={isTouch}
              visible={Boolean(hoveredProject && !selectedId)}
            />
          </div>
        </div>
      </ScenePan>
    </div>
  );
}
