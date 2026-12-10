"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { SCENE_VIEWBOX } from "@/data/projects";
import type { Project, ScenePreset } from "@/types/work";

export interface ScenePanProps {
  projects: Project[];
  preset: ScenePreset;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  children: ReactNode;
}

export default function ScenePan({
  projects,
  preset,
  activeIndex,
  onActiveIndexChange,
  children,
}: ScenePanProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const clearProgrammaticTimerRef = useRef<number | null>(null);
  const lastSyncedIndexRef = useRef<number>(activeIndex);
  const programmaticTargetRef = useRef<number | null>(null);

  const getTargetScrollLeft = useCallback(
    (index: number): number => {
      const scroller = scrollerRef.current;
      const stage = stageRef.current;
      const project = projects[index];
      if (!scroller || !stage || !project) return 0;

      const stageWidth = stage.offsetWidth;
      const viewportWidth = scroller.clientWidth;
      const maxScroll = Math.max(0, stageWidth - viewportWidth);
      const buildingCenterX =
        (project.building.x / SCENE_VIEWBOX.width) * stageWidth;

      return Math.max(
        0,
        Math.min(maxScroll, buildingCenterX - viewportWidth / 2),
      );
    },
    [projects],
  );

  const scrollToBuilding = useCallback(
    (index: number, notifyParent: boolean) => {
      const scroller = scrollerRef.current;
      if (!scroller || index < 0 || index >= projects.length) return;

      const targetLeft = getTargetScrollLeft(index);
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      lastSyncedIndexRef.current = index;
      if (notifyParent) {
        onActiveIndexChange(index);
      }

      if (clearProgrammaticTimerRef.current !== null) {
        window.clearTimeout(clearProgrammaticTimerRef.current);
      }

      if (prefersReducedMotion) {
        programmaticTargetRef.current = null;
        scroller.scrollTo({ left: targetLeft, behavior: "auto" });
        return;
      }

      programmaticTargetRef.current = index;
      clearProgrammaticTimerRef.current = window.setTimeout(() => {
        programmaticTargetRef.current = null;
        clearProgrammaticTimerRef.current = null;
      }, 700);

      scroller.scrollTo({ left: targetLeft, behavior: "smooth" });
    },
    [getTargetScrollLeft, onActiveIndexChange, projects.length],
  );

  const syncActiveIndexFromScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller || projects.length === 0) return;

    const currentScrollLeft = scroller.scrollLeft;

    if (programmaticTargetRef.current !== null) {
      const targetLeft = getTargetScrollLeft(programmaticTargetRef.current);
      if (Math.abs(currentScrollLeft - targetLeft) <= 4) {
        programmaticTargetRef.current = null;
        if (clearProgrammaticTimerRef.current !== null) {
          window.clearTimeout(clearProgrammaticTimerRef.current);
          clearProgrammaticTimerRef.current = null;
        }
      } else {
        return;
      }
    }

    let closestIndex = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < projects.length; i += 1) {
      const targetLeft = getTargetScrollLeft(i);
      const distance = Math.abs(currentScrollLeft - targetLeft);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = i;
      }
    }

    if (closestIndex !== lastSyncedIndexRef.current) {
      lastSyncedIndexRef.current = closestIndex;
      onActiveIndexChange(closestIndex);
    }
  }, [getTargetScrollLeft, onActiveIndexChange, projects.length]);

  const handleScroll = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      syncActiveIndexFromScroll();
    });
  }, [syncActiveIndexFromScroll]);

  const cancelProgrammaticTarget = useCallback(() => {
    programmaticTargetRef.current = null;
    if (clearProgrammaticTimerRef.current !== null) {
      window.clearTimeout(clearProgrammaticTimerRef.current);
      clearProgrammaticTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!preset.isSwipeable) return;
    if (activeIndex === lastSyncedIndexRef.current) return;
    scrollToBuilding(activeIndex, false);
  }, [activeIndex, preset.isSwipeable, scrollToBuilding]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
      if (clearProgrammaticTimerRef.current !== null) {
        window.clearTimeout(clearProgrammaticTimerRef.current);
      }
    };
  }, []);

  if (!preset.isSwipeable) {
    return (
      <div
        className="relative h-full w-full overflow-hidden rounded-[28px]"
        style={{ containerType: "size" }}
      >
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2"
          style={{
            width: "max(100cqw, calc(100cqh * 1600 / 700))",
            height: "max(100cqh, calc(100cqw * 700 / 1600))",
          }}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        onTouchStart={cancelProgrammaticTarget}
        onPointerDown={cancelProgrammaticTarget}
        className="relative h-[68svh] w-full overflow-x-auto overflow-y-hidden rounded-[28px] border border-[var(--gray-light,var(--ink))]/70 bg-[var(--bg)] shadow-[0_24px_60px_-24px_rgba(20,17,15,0.14)] snap-x snap-mandatory touch-pan-x touch-pan-y scrollbar-none [&::-webkit-scrollbar]:hidden"
        style={{
          containerType: "size",
          touchAction: "pan-x pan-y",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        <div
          ref={stageRef}
          className="relative shrink-0"
          style={{
            width: `max(${preset.sceneWidth}, calc(100cqh * 1600 / 700))`,
            height: `max(100cqh, calc(${preset.sceneWidth} * 700 / 1600))`,
            minHeight: "100%",
          }}
        >
          {children}

          {projects.map((project) => {
            const leftPct = (project.building.x / SCENE_VIEWBOX.width) * 100;
            return (
              <div
                key={project.id}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-px -translate-x-1/2 snap-center"
                style={{ left: `${leftPct}%` }}
              />
            );
          })}
        </div>
      </div>

      <nav
        aria-label="Project building navigation"
        className="mt-3 flex items-center justify-center gap-1"
      >
        {projects.map((project, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={project.id}
              type="button"
              onClick={() => scrollToBuilding(index, true)}
              aria-label={`Focus ${project.name} building`}
              aria-current={isActive ? "true" : undefined}
              className="group flex items-center justify-center rounded-full p-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <span
                className={`block h-2 rounded-full transition-all duration-200 motion-reduce:transition-none ${
                  isActive
                    ? "w-6 bg-[var(--accent)]"
                    : "w-2 bg-[var(--ink)]/25 group-hover:bg-[var(--ink)]/45"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
