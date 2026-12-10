"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { SCENE_VIEWBOX } from "@/data/projects";
import type { CharacterMood, Project, WandererState } from "@/types/work";

import type { CursorLogicalRefValue } from "./useSceneCursor";

export interface UseWanderersOptions {
  projects: Project[];
  containerRef: RefObject<HTMLElement | null>;
  cursorRef: RefObject<CursorLogicalRefValue | null>;
  getFacingWithHysteresis: (
    studentId: string,
    studentX: number,
    currentFacingRight: boolean,
    nowMs?: number
  ) => boolean;
  hoveredId: string | null;
  selectedId: string | null;
  reducedMotion?: boolean;
  studentScale?: number;
}

const SCENE_MIN_X = 195;
const SCENE_MAX_X = 1405;
const TERRITORY_HALF_WIDTH = 200;
const MIN_SEPARATION = 105;
const PAUSE_MIN_MS = 1000;
const PAUSE_MAX_MS = 4000;
const SPEED_MIN = 20;
const SPEED_MAX = 45;
const RESUME_HOLD_MS = 600;
const CURSOR_LOOK_DISTANCE = 180;
const CURSOR_WAVE_DISTANCE = 90;
const CURSOR_WAVE_STILL_MS = 700;
const REDUCED_MIN_Y = 555;
const REDUCED_MAX_Y = 595;

const LANE_MIN_Y = SCENE_VIEWBOX.laneMinY;
const LANE_MAX_Y = SCENE_VIEWBOX.laneMaxY;
const LANE_SPAN_Y = Math.max(1, LANE_MAX_Y - LANE_MIN_Y);

type AgentInternal = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  direction: 1 | -1;
  speed: number;
  targetX: number;
  targetY: number;
  pauseRemainingMs: number;
  resumeHoldMs: number;
  wasActive: boolean;
  mode: CharacterMood;
  stepPhase: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function computeDepthMetrics(y: number, studentScale: number): {
  scale: number;
  zIndex: number;
} {
  const depthRatio = clamp((y - LANE_MIN_Y) / LANE_SPAN_Y, 0, 1);
  return {
    scale: studentScale * (0.9 + depthRatio * 0.2),
    zIndex: 10 + Math.round(depthRatio * 10),
  };
}

function getTerritoryBounds(project: Project): { minX: number; maxX: number } {
  const minX = Math.max(SCENE_MIN_X, project.building.x - TERRITORY_HALF_WIDTH);
  const maxX = Math.min(SCENE_MAX_X, project.building.x + TERRITORY_HALF_WIDTH);
  return minX <= maxX
    ? { minX, maxX }
    : { minX: SCENE_MIN_X, maxX: SCENE_MAX_X };
}

function getStaggeredDoorY(index: number, count: number): number {
  if (count <= 1) {
    return (REDUCED_MIN_Y + REDUCED_MAX_Y) / 2;
  }
  const t = index / (count - 1);
  return Math.round(REDUCED_MIN_Y + t * (REDUCED_MAX_Y - REDUCED_MIN_Y));
}

function buildStationaryStates(
  projects: Project[],
  studentScale: number
): WandererState[] {
  return projects.map((project, index) => {
    const { minX, maxX } = getTerritoryBounds(project);
    const doorX = project.building.doorX ?? project.building.x;
    const x = clamp(doorX, minX, maxX);
    const y = getStaggeredDoorY(index, projects.length);
    const { scale, zIndex } = computeDepthMetrics(y, studentScale);

    return {
      id: project.id,
      x,
      y,
      vx: 0,
      direction: index % 2 === 0 ? 1 : -1,
      mode: "idle",
      scale,
      zIndex,
      stepPhase: 0,
    };
  });
}

function createAgent(
  project: Project,
  index: number,
  count: number,
  randomizeTargets: boolean
): AgentInternal {
  const { minX, maxX } = getTerritoryBounds(project);
  const doorX = project.building.doorX ?? project.building.x;
  const x = clamp(doorX, minX, maxX);
  const y = getStaggeredDoorY(index, count);

  return {
    id: project.id,
    x,
    y,
    vx: 0,
    vy: 0,
    minX,
    maxX,
    direction: index % 2 === 0 ? 1 : -1,
    speed: randomizeTargets ? randomRange(SPEED_MIN, SPEED_MAX) : 30,
    targetX: randomizeTargets ? pickNextTargetX(x, minX, maxX) : x,
    targetY: randomizeTargets ? pickNextTargetY(y) : y,
    pauseRemainingMs: randomizeTargets ? randomRange(200, 1400) : 0,
    resumeHoldMs: 0,
    wasActive: false,
    mode: "idle",
    stepPhase: 0,
  };
}

function pickNextTargetX(currentX: number, minX: number, maxX: number): number {
  const span = maxX - minX;
  if (span <= 10) return (minX + maxX) / 2;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = randomRange(minX, maxX);
    if (Math.abs(candidate - currentX) >= Math.min(55, span * 0.35)) {
      return candidate;
    }
  }

  return currentX - minX > maxX - currentX
    ? randomRange(minX, minX + span * 0.4)
    : randomRange(maxX - span * 0.4, maxX);
}

function pickNextTargetY(currentY: number): number {
  const candidate = currentY + randomRange(-38, 38);
  return clamp(candidate, LANE_MIN_Y, LANE_MAX_Y);
}

function agentToWandererState(
  agent: AgentInternal,
  studentScale: number
): WandererState {
  const { scale, zIndex } = computeDepthMetrics(agent.y, studentScale);
  return {
    id: agent.id,
    x: agent.x,
    y: agent.y,
    vx: agent.vx,
    direction: agent.direction,
    mode: agent.mode,
    scale,
    zIndex,
    stepPhase: agent.stepPhase,
  };
}

export function useWanderers({
  projects,
  containerRef,
  cursorRef,
  getFacingWithHysteresis,
  hoveredId,
  selectedId,
  reducedMotion = false,
  studentScale = 1,
}: UseWanderersOptions): WandererState[] {
  const [liveStates, setLiveStates] = useState<WandererState[]>(() =>
    buildStationaryStates(projects, studentScale)
  );

  const agentsRef = useRef<AgentInternal[]>([]);
  const interactionRef = useRef({
    cursorRef,
    getFacingWithHysteresis,
    hoveredId,
    selectedId,
    studentScale,
  });

  useEffect(() => {
    interactionRef.current = {
      cursorRef,
      getFacingWithHysteresis,
      hoveredId,
      selectedId,
      studentScale,
    };
  }, [cursorRef, getFacingWithHysteresis, hoveredId, selectedId, studentScale]);

  const stationaryStates = useMemo(
    () => buildStationaryStates(projects, studentScale),
    [projects, studentScale]
  );

  useEffect(() => {
    if (reducedMotion || projects.length === 0) {
      agentsRef.current = [];
      return;
    }

    const prevById = new Map(agentsRef.current.map((agent) => [agent.id, agent]));
    agentsRef.current = projects.map((project, index) => {
      const existing = prevById.get(project.id);
      const { minX, maxX } = getTerritoryBounds(project);
      if (existing) {
        existing.minX = minX;
        existing.maxX = maxX;
        existing.x = clamp(existing.x, minX, maxX);
        existing.targetX = clamp(existing.targetX, minX, maxX);
        existing.y = clamp(existing.y, LANE_MIN_Y, LANE_MAX_Y);
        existing.targetY = clamp(existing.targetY, LANE_MIN_Y, LANE_MAX_Y);
        return existing;
      }
      return createAgent(project, index, projects.length, true);
    });

    const containerEl = containerRef.current;
    const hasObserver = Boolean(containerEl && typeof IntersectionObserver !== "undefined");
    let rafId: number | null = null;
    let lastTimestamp: number | null = null;
    let isIntersecting = !hasObserver;
    let isTabVisible =
      typeof document === "undefined"
        ? true
        : document.visibilityState !== "hidden";
    let disposed = false;

    const stepSimulation = (dtSeconds: number, nowMs: number) => {
      const dtMs = dtSeconds * 1000;
      const agents = agentsRef.current;
      const {
        cursorRef: activeCursorRef,
        getFacingWithHysteresis: resolveFacing,
        hoveredId: currentHoveredId,
        selectedId: currentSelectedId,
        studentScale: currentScale,
      } = interactionRef.current;

      const cursor = activeCursorRef.current;
      const stillMs = cursor?.stillMs ?? 0;

      const lockedSet = new Set<string>();

      for (const agent of agents) {
        const isHovered = currentHoveredId === agent.id;
        const isSelected = currentSelectedId === agent.id;
        const isActive = isHovered || isSelected;

        if (isActive) {
          agent.wasActive = true;
          agent.resumeHoldMs = RESUME_HOLD_MS;
        } else if (agent.wasActive) {
          agent.resumeHoldMs = Math.max(0, agent.resumeHoldMs - dtMs);
          if (agent.resumeHoldMs === 0) {
            agent.wasActive = false;
            agent.pauseRemainingMs = 0;
            // Ensure a clean, gentle walk target on resume
            if (Math.abs(agent.targetX - agent.x) < 12) {
              agent.targetX = pickNextTargetX(agent.x, agent.minX, agent.maxX);
              agent.targetY = pickNextTargetY(agent.y);
            }
            agent.speed = randomRange(SPEED_MIN, SPEED_MAX);
          }
        }

        let cursorDist = Infinity;
        let cursorDx = 0;
        if (cursor) {
          cursorDx = cursor.x - agent.x;
          // Measure distance around the character's torso/foot region
          const cursorDy = cursor.y - (agent.y - 45);
          cursorDist = Math.hypot(cursorDx, cursorDy);
        }

        const isWaving =
          cursor !== null &&
          cursorDist <= CURSOR_WAVE_DISTANCE &&
          stillMs >= CURSOR_WAVE_STILL_MS &&
          !isSelected;

        const isHoldingAfterInteraction = !isActive && agent.resumeHoldMs > 0;
        const isPausedForInteraction =
          isActive || isHoldingAfterInteraction || isWaving;

        if (isPausedForInteraction) {
          lockedSet.add(agent.id);
        }

        let desiredVx = 0;
        let desiredVy = 0;

        if (!isPausedForInteraction) {
          if (agent.pauseRemainingMs > 0) {
            agent.pauseRemainingMs = Math.max(0, agent.pauseRemainingMs - dtMs);
            if (agent.pauseRemainingMs === 0) {
              agent.speed = randomRange(SPEED_MIN, SPEED_MAX);
              agent.targetX = pickNextTargetX(agent.x, agent.minX, agent.maxX);
              agent.targetY = pickNextTargetY(agent.y);
            }
          } else {
            const dx = agent.targetX - agent.x;
            const dy = agent.targetY - agent.y;

            if (Math.abs(dx) <= 4) {
              agent.pauseRemainingMs = randomRange(PAUSE_MIN_MS, PAUSE_MAX_MS);
            } else {
              desiredVx = Math.sign(dx) * agent.speed;
              if (Math.abs(dy) > 2) {
                desiredVy = Math.sign(dy) * Math.min(10, Math.abs(dy) * 0.6);
              }
            }
          }
        }

        const velocitySmoothing = 1 - Math.exp(-8 * dtSeconds);
        agent.vx += (desiredVx - agent.vx) * velocitySmoothing;
        agent.vy += (desiredVy - agent.vy) * velocitySmoothing;

        if (desiredVx === 0 && Math.abs(agent.vx) < 0.6) {
          agent.vx = 0;
        }
        if (desiredVy === 0 && Math.abs(agent.vy) < 0.4) {
          agent.vy = 0;
        }

        agent.x = clamp(agent.x + agent.vx * dtSeconds, agent.minX, agent.maxX);
        agent.y = clamp(agent.y + agent.vy * dtSeconds, LANE_MIN_Y, LANE_MAX_Y);

        if (Math.abs(agent.vx) > 2) {
          agent.direction = agent.vx > 0 ? 1 : -1;
        }

        // Cursor proximity look override (40px hysteresis + 600ms cooldown)
        if (cursor !== null && cursorDist <= CURSOR_LOOK_DISTANCE) {
          const nextFacingRight = resolveFacing(
            agent.id,
            agent.x,
            agent.direction === 1,
            nowMs
          );
          agent.direction = nextFacingRight ? 1 : -1;
        }

        if (isWaving) {
          agent.mode = "wave";
        } else if (isActive) {
          agent.mode = "hover";
        } else if (
          isHoldingAfterInteraction ||
          agent.pauseRemainingMs > 0 ||
          Math.abs(agent.vx) < 2
        ) {
          agent.mode = "idle";
        } else {
          agent.mode = "walking";
        }

        if (agent.mode === "walking" && Math.abs(agent.vx) >= 2) {
          agent.stepPhase =
            (agent.stepPhase + Math.abs(agent.vx) * dtSeconds * 0.14) %
            (Math.PI * 2);
        } else {
          agent.stepPhase *= Math.max(0, 1 - 10 * dtSeconds);
          if (agent.stepPhase < 0.01) {
            agent.stepPhase = 0;
          }
        }
      }

      // Simple horizontal separation so students never overlap each other
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < agents.length; i += 1) {
          for (let j = i + 1; j < agents.length; j += 1) {
            const a = agents[i];
            const b = agents[j];
            const dx = b.x - a.x;
            const absDx = Math.abs(dx);
            if (absDx >= MIN_SEPARATION) continue;

            const overlap = MIN_SEPARATION - absDx;
            const pushDir = dx === 0 ? 1 : Math.sign(dx);
            const aLocked = lockedSet.has(a.id);
            const bLocked = lockedSet.has(b.id);

            if (aLocked && !bLocked) {
              b.x = clamp(b.x + pushDir * overlap, b.minX, b.maxX);
              if (Math.sign(b.vx) === -pushDir) {
                b.targetX = clamp(b.x + pushDir * 120, b.minX, b.maxX);
              }
            } else if (!aLocked && bLocked) {
              a.x = clamp(a.x - pushDir * overlap, a.minX, a.maxX);
              if (Math.sign(a.vx) === pushDir) {
                a.targetX = clamp(a.x - pushDir * 120, a.minX, a.maxX);
              }
            } else {
              const prevAx = a.x;
              const prevBx = b.x;
              a.x = clamp(a.x - pushDir * overlap * 0.5, a.minX, a.maxX);
              b.x = clamp(b.x + pushDir * overlap * 0.5, b.minX, b.maxX);

              const movedA = Math.abs(a.x - prevAx);
              const movedB = Math.abs(b.x - prevBx);
              const remaining = overlap - (movedA + movedB);
              if (remaining > 0.5) {
                if (movedA < overlap * 0.5) {
                  b.x = clamp(b.x + pushDir * remaining, b.minX, b.maxX);
                } else {
                  a.x = clamp(a.x - pushDir * remaining, a.minX, a.maxX);
                }
              }

              if (Math.sign(a.vx) === pushDir) {
                a.targetX = clamp(a.x - pushDir * 110, a.minX, a.maxX);
              }
              if (Math.sign(b.vx) === -pushDir) {
                b.targetX = clamp(b.x + pushDir * 110, b.minX, b.maxX);
              }
            }
          }
        }
      }

      setLiveStates(
        agents.map((agent) => agentToWandererState(agent, currentScale))
      );
    };

    const tick = (now: number) => {
      if (disposed) return;

      if (lastTimestamp === null) {
        lastTimestamp = now;
      } else {
        const dtSeconds = Math.min(
          0.05,
          Math.max(0, (now - lastTimestamp) / 1000)
        );
        lastTimestamp = now;
        if (dtSeconds > 0) {
          stepSimulation(dtSeconds, now);
        }
      }

      if (isIntersecting && isTabVisible && !disposed) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTimestamp = null;
      }
    };

    const syncLoop = () => {
      if (disposed) return;
      const shouldRun = isIntersecting && isTabVisible;
      if (shouldRun && rafId === null) {
        lastTimestamp = null;
        rafId = window.requestAnimationFrame(tick);
      } else if (!shouldRun && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
        lastTimestamp = null;
      }
    };

    let observer: IntersectionObserver | null = null;
    if (hasObserver && containerEl) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isIntersecting = entry ? entry.isIntersecting : true;
          syncLoop();
        },
        { threshold: 0 }
      );
      observer.observe(containerEl);
    }

    const handleVisibilityChange = () => {
      isTabVisible = document.visibilityState !== "hidden";
      syncLoop();
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    syncLoop();

    return () => {
      disposed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (observer) {
        observer.disconnect();
      }
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
      }
    };
  }, [projects, containerRef, reducedMotion]);

  return useMemo(() => {
    if (reducedMotion) {
      return stationaryStates;
    }

    return liveStates.map((state) => {
      const { scale, zIndex } = computeDepthMetrics(state.y, studentScale);
      if (scale === state.scale && zIndex === state.zIndex) {
        return state;
      }
      return { ...state, scale, zIndex };
    });
  }, [reducedMotion, stationaryStates, liveStates, studentScale]);
}

export default useWanderers;
