"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { getBurstPack } from "@/data/burstPacks";
import defaultSkills from "@/data/skills";
import { useAutoLayout } from "@/hooks/useAutoLayout";
import {
  useMess,
  type KeepClearRect,
  type SpawnBurstOptions,
} from "@/hooks/useMess";
import { useVacuumClean } from "@/hooks/useVacuumClean";
import { useZeroGravity } from "@/hooks/useZeroGravity";
import { getBurstTones } from "@/lib/skillColors";
import { DEFAULT_AUTO_LAYOUT } from "@/lib/skillsConfig";
import { SKILLS_EASE } from "@/lib/skillsMotion";
import { shouldRenderTodoValue } from "@/lib/todo";
import type {
  Point2D,
  SkillColorToken,
  SkillItem,
  SkillSurpriseEvent,
  SkillTab,
  TileSlot,
} from "@/types/skills";
import BurstLayer from "./BurstLayer";
import SkillTile from "./SkillTile";
import SkillTooltip from "./SkillTooltip";
import SkillsCanvasFrame from "./SkillsCanvasFrame";
import SkillsControls from "./SkillsControls";
import SkillsHeader from "./SkillsHeader";
import SkillsList from "./SkillsList";
import Vacuum from "./Vacuum";

const TOOLTIP_OPEN_DELAY_MS = 120;
const TOOLTIP_CLOSE_DELAY_MS = 150;

interface ActiveTooltipState {
  skill: SkillItem;
  slot: TileSlot;
  anchor: Point2D;
}

export interface SkillsSectionProps {
  items?: readonly SkillItem[];
  hasCustomVacuumImage?: boolean;
  customVacuumImageSrc?: string;
}

export function SkillsSection({
  items = defaultSkills,
  hasCustomVacuumImage = false,
  customVacuumImageSrc,
}: SkillsSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = Boolean(useReducedMotion());

  const [activeTab, setActiveTab] = useState<SkillTab>("skills");
  const [autoLayout, setAutoLayout] = useState<boolean>(DEFAULT_AUTO_LAYOUT);
  const effectiveAutoLayout = reducedMotion || autoLayout;

  const [hasDraggedOnce, setHasDraggedOnce] = useState<boolean>(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipState | null>(
    null
  );
  const [isTooltipVisible, setIsTooltipVisible] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState(0);

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const activeTooltipIdRef = useRef<string | null>(null);
  const queuedBurstRef = useRef<SpawnBurstOptions[]>([]);

  useEffect(() => {
    activeTooltipIdRef.current = activeTooltip?.skill.id ?? null;
  }, [activeTooltip]);

  const cancelOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const cancelCloseTimerOnly = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelOpenTimer();
      cancelCloseTimerOnly();
    };
  }, [cancelCloseTimerOnly, cancelOpenTimer]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 0.9", "center 0.55"],
  });

  const safeItems = useMemo(
    () => items.filter((item) => shouldRenderTodoValue(item.name)),
    [items]
  );

  const visibleSkills = useMemo(
    () => safeItems.filter((item) => item.tab === activeTab),
    [safeItems, activeTab]
  );

  const resetAll = useCallback(() => {
    setResetSignal((n) => n + 1);
  }, []);

  const layout = useAutoLayout(canvasRef, visibleSkills);
  const isMobile = layout.breakpoint === "mobile";

  const keepClear = useMemo<KeepClearRect>(() => {
    const vacW =
      layout.canvasWidth < 640 ? 120 : layout.canvasWidth < 1024 ? 160 : 200;
    const vacH = Math.round(vacW * (2 / 3));
    return {
      x: Math.max(16, layout.canvasWidth - 24 - vacW - 16),
      y: Math.max(
        layout.controlsClearanceTop,
        layout.canvasHeight - 6 - vacH - 44 - 16
      ),
      width: vacW + 32,
      height: vacH + 60,
    };
  }, [layout.canvasHeight, layout.canvasWidth, layout.controlsClearanceTop]);

  const slotById = useMemo(() => {
    const map = new Map<string, TileSlot>();
    for (const slot of layout.slots) {
      map.set(slot.id, slot);
    }
    return map;
  }, [layout.slots]);

  const zeroGravTiles = useMemo(
    () =>
      visibleSkills
        .map((skill, index) => {
          const slot = slotById.get(skill.id) ?? layout.slots[index];
          if (!slot) return null;
          return {
            id: skill.id,
            slot: {
              x: slot.x + slot.size / 2,
              y: slot.y + slot.size / 2,
            },
          };
        })
        .filter((tile): tile is NonNullable<typeof tile> => tile !== null),
    [layout.slots, slotById, visibleSkills]
  );

  const playBounds = useMemo(
    () => ({
      minX: 12,
      maxX: Math.max(200, layout.canvasWidth - 12),
      minY: layout.controlsClearanceTop,
      maxY: Math.max(200, layout.messTop - 16),
    }),
    [layout.canvasWidth, layout.controlsClearanceTop, layout.messTop]
  );

  const tileRadius =
    layout.breakpoint === "desktop"
      ? 38
      : layout.breakpoint === "tablet"
        ? 34
        : 28;

  const { bind, getCenter, setHovered, snapToLayout } = useZeroGravity({
    containerRef: canvasRef,
    tiles: zeroGravTiles,
    mode: effectiveAutoLayout ? "layout" : "float",
    bounds: playBounds,
    enabled: !reducedMotion,
    tileSize: layout.tileSize,
    tileRadius,
  });

  const cancelCloseTimer = useCallback(() => {
    cancelCloseTimerOnly();
    if (activeTooltipIdRef.current) {
      setHovered(activeTooltipIdRef.current);
    }
  }, [cancelCloseTimerOnly, setHovered]);

  const scheduleTooltipClose = useCallback(() => {
    cancelOpenTimer();
    cancelCloseTimerOnly();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsTooltipVisible(false);
      setHovered(null);
    }, TOOLTIP_CLOSE_DELAY_MS);
  }, [cancelCloseTimerOnly, cancelOpenTimer, setHovered]);

  const closeTooltipImmediately = useCallback(() => {
    cancelOpenTimer();
    cancelCloseTimerOnly();
    setIsTooltipVisible(false);
    setHovered(null);
  }, [cancelCloseTimerOnly, cancelOpenTimer, setHovered]);

  const {
    items: messItems,
    rings,
    spawn,
    removeItems,
    clear,
    registerItemElement,
  } = useMess({
    maxTags: isMobile ? 150 : 500,
    reducedMotion,
  });

  const handleQueuedBurst = useCallback(
    (origin: Point2D, color?: SkillColorToken) => {
      const queued = queuedBurstRef.current.shift();
      if (queued) {
        spawn(origin, queued);
        return;
      }
      const fallbackId = color ?? "accent";
      spawn(origin, {
        id: fallbackId,
        pack: getBurstPack(fallbackId),
        tones: getBurstTones(fallbackId),
        canvas: { w: layout.canvasWidth, h: layout.canvasHeight },
        keepClear,
        isMobile,
      });
    },
    [isMobile, keepClear, layout.canvasHeight, layout.canvasWidth, spawn]
  );

  const handleEnableAutoLayout = useCallback(() => {
    setAutoLayout(true);
    snapToLayout();
  }, [snapToLayout]);

  const {
    vacuumState,
    wheelSpinDeg,
    intakePulseCount,
    bubbleText,
    showBubble,
    showVacuumForMess,
    startClean,
    requestBurst,
  } = useVacuumClean({
    items: messItems,
    canvasWidth: layout.canvasWidth,
    messTop: layout.messTop,
    messHeight: layout.messHeight,
    containerRef: canvasRef,
    reducedMotion,
    onRemoveItems: removeItems,
    onClearAllItems: clear,
    onResetTiles: resetAll,
    onEnableAutoLayout: handleEnableAutoLayout,
    onCleaned: handleEnableAutoLayout,
    onQueuedBurst: handleQueuedBurst,
  });

  const activeTooltipSkill = activeTooltip?.skill ?? null;
  const activeTooltipSlot = activeTooltip
    ? (slotById.get(activeTooltip.skill.id) ?? activeTooltip.slot)
    : null;

  const tooltipAnchor = useMemo<Point2D | null>(() => {
    if (!activeTooltip || !activeTooltipSlot) return null;
    if (effectiveAutoLayout) {
      return {
        x: activeTooltipSlot.x + activeTooltipSlot.size / 2,
        y: activeTooltipSlot.y + activeTooltipSlot.size / 2,
      };
    }
    return activeTooltip.anchor;
  }, [activeTooltip, activeTooltipSlot, effectiveAutoLayout]);

  const handleTabChange = useCallback(
    (tab: SkillTab) => {
      cancelOpenTimer();
      cancelCloseTimerOnly();
      setActiveTab(tab);
      setActiveTooltip(null);
      setIsTooltipVisible(false);
      setDraggingId(null);
      setHovered(null);
    },
    [cancelCloseTimerOnly, cancelOpenTimer, setHovered]
  );

  const handleAutoLayoutChange = useCallback(
    (next: boolean) => {
      if (reducedMotion) return;
      setAutoLayout(next);
      if (next) {
        snapToLayout();
      }
    },
    [reducedMotion, snapToLayout]
  );

  const handleDragStart = useCallback(
    (skillId: string) => {
      cancelOpenTimer();
      cancelCloseTimerOnly();
      setDraggingId(skillId);
      setHasDraggedOnce(true);
      setIsTooltipVisible(false);
      setHovered(null);
    },
    [cancelCloseTimerOnly, cancelOpenTimer, setHovered]
  );

  const handleDragEnd = useCallback(
    (skillId: string) => {
      setDraggingId((prev) => (prev === skillId ? null : prev));
      if (!reducedMotion && (!effectiveAutoLayout || messItems.length > 0)) {
        showVacuumForMess();
      }
    },
    [effectiveAutoLayout, messItems.length, reducedMotion, showVacuumForMess]
  );

  const handleSurprise = useCallback(
    (event: SkillSurpriseEvent) => {
      const { x, y, skill } = event;
      if (skill) {
        const slot = slotById.get(skill.id);
        if (slot) {
          cancelOpenTimer();
          cancelCloseTimerOnly();
          const anchor = getCenter(skill.id);
          setActiveTooltip({
            skill,
            slot,
            anchor:
              Number.isFinite(anchor.x) && Number.isFinite(anchor.y)
                ? anchor
                : { x, y },
          });
          setIsTooltipVisible(true);
        }
      }
      if (reducedMotion) return;

      const skillId = event.skillId ?? event.id ?? skill?.id ?? "";
      const skillName = skill?.name;
      const colorToken: SkillColorToken = skill?.color ?? "accent";
      const origin: Point2D = { x, y };
      const burstOptions: SpawnBurstOptions = {
        id: skillId,
        pack: getBurstPack(skillId, skillName),
        tones: getBurstTones(skillId),
        canvas: { w: layout.canvasWidth, h: layout.canvasHeight },
        keepClear,
        isMobile,
        appName: skillName,
      };

      const allowed = requestBurst(origin, colorToken);
      if (allowed) {
        spawn(origin, burstOptions);
        showVacuumForMess();
      } else {
        queuedBurstRef.current.push(burstOptions);
      }
    },
    [
      cancelCloseTimerOnly,
      cancelOpenTimer,
      getCenter,
      isMobile,
      keepClear,
      layout.canvasHeight,
      layout.canvasWidth,
      reducedMotion,
      requestBurst,
      showVacuumForMess,
      slotById,
      spawn,
    ]
  );

  const handleHoverStart = useCallback(
    (skill: SkillItem, slot: TileSlot, isTouch = false) => {
      if (draggingId !== null) return;
      cancelCloseTimerOnly();
      setHovered(skill.id);

      if (isTouch) {
        cancelOpenTimer();
        setActiveTooltip({
          skill,
          slot,
          anchor: getCenter(skill.id),
        });
        setIsTooltipVisible(true);
        return;
      }

      if (activeTooltipIdRef.current === skill.id && isTooltipVisible) {
        return;
      }

      cancelOpenTimer();
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        setActiveTooltip({
          skill,
          slot,
          anchor: getCenter(skill.id),
        });
        setIsTooltipVisible(true);
      }, TOOLTIP_OPEN_DELAY_MS);
    },
    [
      cancelCloseTimerOnly,
      cancelOpenTimer,
      draggingId,
      getCenter,
      isTooltipVisible,
      setHovered,
    ]
  );

  const handleHoverEnd = useCallback(() => {
    scheduleTooltipClose();
  }, [scheduleTooltipClose]);

  const handleFocusSkill = useCallback(
    (skill: SkillItem, slot: TileSlot) => {
      if (draggingId !== null) return;
      cancelOpenTimer();
      cancelCloseTimerOnly();
      setHovered(skill.id);
      setActiveTooltip({
        skill,
        slot,
        anchor: getCenter(skill.id),
      });
      setIsTooltipVisible(true);
    },
    [cancelCloseTimerOnly, cancelOpenTimer, draggingId, getCenter, setHovered]
  );

  const handleBlurSkill = useCallback(() => {
    scheduleTooltipClose();
  }, [scheduleTooltipClose]);

  const handleCanvasKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape" && isTooltipVisible) {
        closeTooltipImmediately();
      }
    },
    [closeTooltipImmediately, isTooltipVisible]
  );

  return (
    <section
      ref={sectionRef}
      id="skills"
      aria-labelledby="skills-heading"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-[var(--bg)] pt-[calc(var(--section-pad-y)*0.5)] pb-0 text-[var(--ink)]"
    >
      <div
        className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8"
        onKeyDown={handleCanvasKeyDown}
      >
        <SkillsHeader />

        <SkillsCanvasFrame
          canvasRef={canvasRef}
          hasDraggedOnce={hasDraggedOnce}
          showDivider={false}
          controls={
            <SkillsControls
              activeTab={activeTab}
              onTabChange={handleTabChange}
              autoLayout={effectiveAutoLayout}
              onAutoLayoutChange={handleAutoLayoutChange}
              reducedMotion={reducedMotion}
            />
          }
          className="mt-5 md:mt-6 min-h-[clamp(520px,72svh,640px)] md:min-h-[clamp(460px,62svh,560px)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none w-full"
            style={{ height: layout.canvasHeight }}
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              id="skills-tabpanel"
              role="tabpanel"
              aria-labelledby={`skills-tab-${activeTab}`}
              className="absolute inset-0"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0, transition: { duration: 0.01 } }
                  : { opacity: 0, scale: 0.88, transition: { duration: 0.2 } }
              }
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.2, ease: SKILLS_EASE }
              }
            >
              {visibleSkills.map((skill, index) => {
                const slot = slotById.get(skill.id) ?? layout.slots[index];
                if (!slot) return null;
                const isTooltipTarget = activeTooltipSkill?.id === skill.id;
                return (
                  <Fragment key={skill.id}>
                    <SkillTile
                      skill={skill}
                      index={index}
                      slot={slot}
                      autoLayout={effectiveAutoLayout}
                      binding={bind(skill.id)}
                      getCenter={getCenter}
                      setHovered={setHovered}
                      scrollProgress={scrollYProgress}
                      dragConstraintsRef={canvasRef}
                      canvasWidth={layout.canvasWidth}
                      controlsClearanceTop={layout.controlsClearanceTop}
                      messTop={layout.messTop}
                      resetSignal={resetSignal}
                      reducedMotion={reducedMotion}
                      isDragging={draggingId === skill.id}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                      onSurprise={handleSurprise}
                      onHoverStart={handleHoverStart}
                      onHoverEnd={handleHoverEnd}
                      onFocusSkill={handleFocusSkill}
                      onBlurSkill={handleBlurSkill}
                    />
                    {isTooltipTarget ? (
                      <SkillTooltip
                        skill={activeTooltipSkill}
                        slot={activeTooltipSlot}
                        anchorCenter={tooltipAnchor}
                        canvasWidth={layout.canvasWidth}
                        canvasHeight={layout.canvasHeight}
                        controlsClearanceTop={layout.controlsClearanceTop}
                        visible={isTooltipVisible}
                        isDragging={draggingId === skill.id}
                        reducedMotion={reducedMotion}
                        onMouseEnter={cancelCloseTimer}
                        onMouseLeave={scheduleTooltipClose}
                        onFocusWithin={cancelCloseTimer}
                        onBlurWithin={scheduleTooltipClose}
                      />
                    ) : null}
                  </Fragment>
                );
              })}
            </motion.div>
          </AnimatePresence>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[25]"
          >
            <BurstLayer
              rings={reducedMotion ? [] : rings}
              items={reducedMotion ? [] : messItems}
              registerItemElement={registerItemElement}
              reducedMotion={reducedMotion}
            />
          </div>

          <Vacuum
            state={reducedMotion ? "hidden" : vacuumState}
            intakePulseCount={intakePulseCount}
            wheelSpinDeg={wheelSpinDeg}
            bubbleText={bubbleText}
            showBubble={!reducedMotion && showBubble}
            imageSrc={
              customVacuumImageSrc ??
              (hasCustomVacuumImage ? "/vacuum.webp" : undefined)
            }
            reducedMotion={reducedMotion}
            onClean={startClean}
          />
        </SkillsCanvasFrame>

        <SkillsList items={safeItems} reducedMotionStatic={reducedMotion} />
      </div>
    </section>
  );
}

export default SkillsSection;
