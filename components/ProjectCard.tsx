"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { MOTION_EASE } from "@/lib/motion";
import type { Project } from "@/types/work";

export interface ProjectCardProps {
  project: Project | null;
  anchorX: number;
  anchorY: number;
  sceneWidth: number;
  sceneHeight: number;
  isTouch?: boolean;
  visible: boolean;
}

const TOP_EDGE_THRESHOLD = 320;
const HORIZONTAL_EDGE_THRESHOLD = 360;
const SAFE_HORIZONTAL_INSET = 136;
const DEFAULT_HEAD_OFFSET = 198;
const CARD_GAP_PX = 14;

type HorizontalAlign = "left" | "center" | "right";

function computeCardPlacement(
  anchorX: number,
  anchorY: number,
  sceneWidth: number,
  sceneHeight: number,
  headOffset: number
) {
  const safeWidth = sceneWidth > 0 ? sceneWidth : 1600;
  const safeHeight = sceneHeight > 0 ? sceneHeight : 700;

  const clampedX = Math.max(
    SAFE_HORIZONTAL_INSET,
    Math.min(safeWidth - SAFE_HORIZONTAL_INSET, anchorX)
  );
  const clampedY = Math.max(48, Math.min(safeHeight - 24, anchorY));

  const flipBelow = clampedY - headOffset < TOP_EDGE_THRESHOLD - 140;

  let horizontalAlign: HorizontalAlign = "center";
  if (anchorX < HORIZONTAL_EDGE_THRESHOLD) {
    horizontalAlign = "left";
  } else if (anchorX > safeWidth - HORIZONTAL_EDGE_THRESHOLD) {
    horizontalAlign = "right";
  }

  const targetY = flipBelow ? clampedY : Math.max(96, clampedY - headOffset);
  const leftPct = (clampedX / safeWidth) * 100;
  const topPct = (targetY / safeHeight) * 100;

  const translateX =
    horizontalAlign === "left"
      ? "0%"
      : horizontalAlign === "right"
        ? "-100%"
        : "-50%";

  const translateY = flipBelow
    ? `${CARD_GAP_PX}px`
    : `calc(-100% - ${CARD_GAP_PX}px)`;

  return {
    leftPct,
    topPct,
    translateX,
    translateY,
  };
}

export default function ProjectCard({
  project,
  anchorX,
  anchorY,
  sceneWidth,
  sceneHeight,
  isTouch = false,
  visible,
}: ProjectCardProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  const headOffset = project?.character?.size?.height
    ? project.character.size.height * 1.2
    : DEFAULT_HEAD_OFFSET;
  const placement = computeCardPlacement(
    anchorX,
    anchorY,
    sceneWidth,
    sceneHeight,
    headOffset
  );

  const visibleStack = project ? project.stack.slice(0, 4) : [];

  return (
    <AnimatePresence>
      {visible && project ? (
        <motion.div
          key={project.id}
          role="status"
          aria-live="polite"
          initial={
            shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }
          }
          animate={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
          }
          exit={
            shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.01 }
              : { duration: 0.13, ease: MOTION_EASE }
          }
          style={{
            left: `${placement.leftPct}%`,
            top: `${placement.topPct}%`,
            transformOrigin: "0 0",
          }}
          className="pointer-events-none absolute z-40 h-0 w-0"
        >
          <div
            style={{
              transform: `translate(${placement.translateX}, ${placement.translateY})`,
            }}
            className="w-[252px] overflow-hidden rounded-2xl border border-[#14110F]/20 bg-[#FFFDF8] text-[#14110F] shadow-[0_18px_40px_-14px_rgba(20,17,15,0.32),0_2px_8px_rgba(20,17,15,0.12)] sm:w-[272px]"
          >
            <div
              aria-hidden="true"
              className="h-1 w-full"
              style={{ backgroundColor: project.color }}
            />
            <div className="p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-sans text-sm font-semibold leading-snug tracking-tight text-[#14110F]">
                  {project.name}
                </p>
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-[#FF6A13]"
                />
              </div>

              <p className="mt-1 font-sans text-xs leading-relaxed text-[#14110F]/80">
                {project.oneLiner}
              </p>

              {visibleStack.length > 0 ? (
                <ul
                  aria-label="Tech stack"
                  className="mt-2.5 flex flex-wrap gap-1.5"
                >
                  {visibleStack.map((tech, index) => (
                    <li
                      key={`${project.id}-stack-${index}`}
                      className="rounded-full border border-[#14110F]/12 bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] leading-tight text-[#14110F]/85"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-3 flex items-center justify-between border-t border-[#14110F]/10 pt-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#FF6A13]">
                  {isTouch ? "Tap again to open" : "Click to open"}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[#FF6A13]"
                />
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
