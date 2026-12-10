"use client";

import { useEffect, useMemo, useState, type FocusEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { socials } from "@/data/site";
import { SKILLS_COPY } from "@/data/skills";
import { getProjectsForSkill } from "@/lib/skillProjects";
import { SKILLS_EASE } from "@/lib/skillsMotion";
import {
  TODO_DEV_OUTLINE_CLASS,
  isTodo,
  shouldRenderTodoValue,
} from "@/lib/todo";
import type { Point2D, SkillItem, TileSlot } from "@/types/skills";

const CANVAS_PAD = 12;
const TILE_GAP = 10;
const TOOLTIP_MAX_WIDTH = 268;
const LABEL_LINE_HEIGHT = 18;

export interface SkillTooltipProps {
  skill: SkillItem | null;
  slot: TileSlot | null;
  anchorCenter?: Point2D | null;
  canvasWidth: number;
  canvasHeight: number;
  controlsClearanceTop?: number;
  visible: boolean;
  isDragging?: boolean;
  reducedMotion?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocusWithin?: () => void;
  onBlurWithin?: () => void;
}

interface TooltipPosition {
  left: number;
  top: number;
  placedBelow: boolean;
}

function synthesizeEffectiveSlot(
  slot: TileSlot,
  anchorCenter?: Point2D | null
): TileSlot {
  if (
    !anchorCenter ||
    !Number.isFinite(anchorCenter.x) ||
    !Number.isFinite(anchorCenter.y)
  ) {
    return slot;
  }

  const x = anchorCenter.x - slot.size / 2;
  const y = anchorCenter.y - slot.size / 2;
  const labelOffset = slot.labelY - (slot.y + slot.size);

  return {
    ...slot,
    x,
    y,
    labelY: y + slot.size + labelOffset,
  };
}

function computeTooltipPosition(
  slot: TileSlot,
  canvasWidth: number,
  canvasHeight: number,
  tooltipWidth: number,
  tooltipHeight: number,
  controlsClearanceTop?: number
): TooltipPosition {
  const usableWidth = Math.max(0, canvasWidth - CANVAS_PAD * 2);
  const usableHeight = Math.max(0, canvasHeight - CANVAS_PAD * 2);
  const clampedW = Math.min(tooltipWidth, usableWidth);
  const clampedH = Math.min(tooltipHeight, usableHeight);

  const tileCenterX = slot.x + slot.size / 2;
  const idealLeft = tileCenterX - clampedW / 2;
  const maxLeft = Math.max(CANVAS_PAD, canvasWidth - CANVAS_PAD - clampedW);
  const left = Math.min(Math.max(idealLeft, CANVAS_PAD), maxLeft);

  const maxTop = Math.max(CANVAS_PAD, canvasHeight - CANVAS_PAD - clampedH);
  const minTop = Math.min(
    maxTop,
    Math.max(CANVAS_PAD, controlsClearanceTop ?? CANVAS_PAD)
  );

  const aboveTop = slot.y - TILE_GAP - clampedH;
  const labelClearBottom =
    slot.labelY > slot.y + slot.size
      ? slot.labelY + LABEL_LINE_HEIGHT
      : slot.y + slot.size;
  const belowTop = labelClearBottom + TILE_GAP;

  const fitsAbove = aboveTop >= minTop;
  const fitsBelow = belowTop + clampedH <= canvasHeight - CANVAS_PAD;

  let placedBelow = false;
  let rawTop = aboveTop;

  if (!fitsAbove) {
    if (fitsBelow) {
      placedBelow = true;
      rawTop = belowTop;
    } else {
      const spaceAbove = slot.y - minTop;
      const spaceBelow = canvasHeight - CANVAS_PAD - labelClearBottom;
      if (spaceBelow >= spaceAbove) {
        placedBelow = true;
        rawTop = belowTop;
      }
    }
  }

  const top = Math.min(Math.max(rawTop, minTop), maxTop);

  return { left, top, placedBelow };
}

export function SkillTooltip({
  skill,
  slot,
  anchorCenter = null,
  canvasWidth,
  canvasHeight,
  controlsClearanceTop,
  visible,
  isDragging = false,
  reducedMotion,
  onMouseEnter,
  onMouseLeave,
  onFocusWithin,
  onBlurWithin,
}: SkillTooltipProps) {
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotion ?? Boolean(prefersReducedMotion);

  const [tooltipNode, setTooltipNode] = useState<HTMLDivElement | null>(null);
  const [measuredSize, setMeasuredSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!tooltipNode || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      const width = Math.ceil(tooltipNode.offsetWidth);
      const height = Math.ceil(tooltipNode.offsetHeight);
      if (width > 0 && height > 0) {
        setMeasuredSize((prev) =>
          prev && prev.width === width && prev.height === height
            ? prev
            : { width, height }
        );
      }
    });

    observer.observe(tooltipNode);
    return () => observer.disconnect();
  }, [tooltipNode]);

  const isAppTab = skill?.tab === "apps";
  const appUrl = isAppTab && skill?.link ? socials[skill.link] : undefined;
  const isAppUrlTodo = Boolean(appUrl && isTodo(appUrl));
  const isAppDevTodoCard = Boolean(
    isAppTab && skill?.link && isAppUrlTodo && shouldRenderTodoValue(appUrl)
  );
  const isAppLinkCard = Boolean(
    isAppTab && skill?.link && appUrl && !isAppUrlTodo
  );
  const shouldHideApp = Boolean(
    isAppTab &&
      (!skill?.link ||
        !appUrl ||
        (isAppUrlTodo && !shouldRenderTodoValue(appUrl)))
  );

  const canShow = Boolean(
    visible &&
      !isDragging &&
      skill &&
      slot &&
      canvasWidth > 0 &&
      canvasHeight > 0 &&
      !isTodo(skill.name) &&
      !shouldHideApp
  );

  const matches = useMemo(() => {
    if (!skill || skill.tab !== "skills") return [];
    return getProjectsForSkill(skill).filter((project) => !isTodo(project.name));
  }, [skill]);

  const maxCardWidth = Math.min(
    TOOLTIP_MAX_WIDTH,
    Math.max(120, canvasWidth - CANVAS_PAD * 2)
  );

  const appLinkLabel =
    isAppTab && skill ? skill.linkLabel ?? `Visit my ${skill.name}` : "";
  const estimatedWidth = skill
    ? Math.min(
        maxCardWidth,
        Math.max(
          156,
          skill.name.length * 8 + skill.category.length * 7 + 72,
          appLinkLabel ? appLinkLabel.length * 7.5 + 64 : 0
        )
      )
    : 200;
  const estimatedHeight = isAppTab ? 98 : matches.length > 0 ? 104 : 58;

  const effectiveWidth = measuredSize?.width ?? estimatedWidth;
  const effectiveHeight = measuredSize?.height ?? estimatedHeight;

  const effectiveSlot = useMemo(() => {
    if (!slot) return null;
    return synthesizeEffectiveSlot(slot, anchorCenter);
  }, [slot, anchorCenter]);

  const position = useMemo(() => {
    if (!effectiveSlot || canvasWidth <= 0 || canvasHeight <= 0) {
      return { left: CANVAS_PAD, top: CANVAS_PAD, placedBelow: false };
    }
    return computeTooltipPosition(
      effectiveSlot,
      canvasWidth,
      canvasHeight,
      effectiveWidth,
      effectiveHeight,
      controlsClearanceTop
    );
  }, [
    effectiveSlot,
    canvasWidth,
    canvasHeight,
    effectiveWidth,
    effectiveHeight,
    controlsClearanceTop,
  ]);

  const showCategory = Boolean(skill?.category) && !isTodo(skill?.category);
  const enterOffsetY = isReducedMotion ? 0 : position.placedBelow ? -5 : 5;
  const exitOffsetY = isReducedMotion ? 0 : position.placedBelow ? -4 : 4;
  const transition = isReducedMotion
    ? { duration: 0 }
    : { duration: 0.14, ease: SKILLS_EASE };

  const handleBlurCapture = (event: FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget;
    if (
      !(
        nextTarget instanceof Node &&
        event.currentTarget.contains(nextTarget)
      )
    ) {
      onBlurWithin?.();
    }
  };

  const cardSurfaceClass = isAppDevTodoCard
    ? TODO_DEV_OUTLINE_CLASS
    : "border-2 border-[#14110F] bg-[#FFFDF8] shadow-[0_3px_0_#14110F]";
  const pointerClass = isAppLinkCard
    ? "pointer-events-auto"
    : "pointer-events-none";

  return (
    <AnimatePresence>
      {canShow && skill && (
        <motion.div
          key="skill-tooltip"
          ref={setTooltipNode}
          role="status"
          aria-live="polite"
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          onFocusCapture={onFocusWithin}
          onBlurCapture={handleBlurCapture}
          initial={
            isReducedMotion
              ? { opacity: 1, y: 0 }
              : { opacity: 0, y: enterOffsetY }
          }
          animate={{ opacity: 1, y: 0 }}
          exit={
            isReducedMotion
              ? { opacity: 0, y: 0 }
              : { opacity: 0, y: exitOffsetY }
          }
          transition={transition}
          style={{
            left: position.left,
            top: position.top,
            maxWidth: maxCardWidth,
          }}
          className={`${pointerClass} absolute z-40 w-max rounded-[16px] px-3.5 py-2.5 ${cardSurfaceClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1">
            <span className="font-sans text-sm font-semibold leading-snug text-[#14110F]">
              {skill.name}
            </span>
            {showCategory && !isAppDevTodoCard && (
              <span className="shrink-0 rounded-full border border-[#D8D0C4] bg-[#E9E3DA] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#14110F]/75">
                {skill.category}
              </span>
            )}
          </div>

          {skill.tab === "skills" && matches.length > 0 && (
            <div className="mt-2 border-t border-[#E9E3DA] pt-2">
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#14110F]/70">
                {SKILLS_COPY.usedInLabel}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {matches.map((project) => (
                  <span
                    key={project.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C4] bg-[#FAF7F2] px-2 py-0.5 font-sans text-[11px] font-medium leading-tight text-[#14110F]"
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                    <span>{project.name}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {isAppDevTodoCard && (
            <div className="mt-2 border-t border-dashed border-[#BDB3A5] pt-2">
              <span className="inline-flex min-h-[34px] items-center rounded-full border border-dashed border-[#BDB3A5] bg-[#FAF7F2] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#14110F]/65">
                Link TODO
              </span>
            </div>
          )}

          {isAppLinkCard && appUrl && (
            <div className="mt-2 border-t border-[#E9E3DA] pt-2">
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] w-full items-center justify-between gap-2 rounded-full border-2 border-[#14110F] bg-[#FAF7F2] px-3 py-1.5 font-sans text-xs font-semibold leading-tight text-[#14110F] shadow-[0_2px_0_#14110F] transition-colors hover:bg-[#FF6A13] hover:text-[#14110F] active:translate-y-[1px] active:shadow-[0_1px_0_#14110F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
              >
                <span>{skill.linkLabel ?? `Visit my ${skill.name}`}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0"
                />
              </a>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default SkillTooltip;
