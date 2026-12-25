"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { SKILLS_COPY } from "@/data/skills";
import { TAB_PILL_SPRING } from "@/lib/skillsMotion";
import type { SkillTab } from "@/types/skills";

export interface SkillsControlsProps {
  activeTab: SkillTab;
  onTabChange: (tab: SkillTab) => void;
  autoLayout: boolean;
  onAutoLayoutChange: (next: boolean) => void;
  reducedMotion?: boolean;
  className?: string;
}

export function SkillsControls({
  activeTab,
  onTabChange,
  autoLayout,
  onAutoLayoutChange,
  reducedMotion: reducedMotionProp,
  className = "",
}: SkillsControlsProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionProp ?? Boolean(prefersReducedMotion);

  const layoutGroupId = useId();
  const switchId = useId();
  const switchLabelId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs = SKILLS_COPY.tabs;
  const hasActiveTab = tabs.some((tab) => tab.id === activeTab);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    if (!nextTab) return;

    if (nextTab.id !== activeTab) {
      onTabChange(nextTab.id);
    }
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      className={`pointer-events-auto relative z-[30] flex flex-wrap items-center justify-between gap-2.5 sm:gap-6 ${className}`.trim()}
    >
      <LayoutGroup id={layoutGroupId}>
        <div
          role="tablist"
          aria-label="Skill categories"
          className="relative inline-flex items-center rounded-full border-2 border-[#14110F] bg-[#FAF7F2] p-0.5 shadow-[0_3px_0_#14110F] sm:p-1"
        >
          {tabs.map((tab, index) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`skills-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="skills-tabpanel"
                tabIndex={isActive || (!hasActiveTab && index === 0) ? 0 : -1}
                onClick={() => {
                  if (!isActive) {
                    onTabChange(tab.id);
                  }
                }}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`relative inline-flex min-h-[32px] cursor-pointer items-center justify-center rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] select-none transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] sm:min-h-[36px] sm:px-4 sm:py-1.5 sm:text-[13px] sm:tracking-[0.14em] ${
                  isActive
                    ? "text-[#FFFDF8]"
                    : "text-[#14110F]/80 hover:text-[#14110F]"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="skills-tab-pill"
                    aria-hidden="true"
                    transition={reducedMotion ? { duration: 0 } : TAB_PILL_SPRING}
                    className="absolute inset-0 z-0 rounded-full bg-[#14110F]"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <div className="inline-flex items-center gap-2 sm:gap-3">
        <label
          id={switchLabelId}
          htmlFor={switchId}
          className={`font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#14110F] select-none sm:text-[13px] sm:tracking-[0.14em] ${
            reducedMotion ? "cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          {SKILLS_COPY.autoLayoutLabel}
        </label>
        <button
          id={switchId}
          type="button"
          role="switch"
          aria-checked={autoLayout}
          aria-labelledby={switchLabelId}
          disabled={reducedMotion}
          aria-disabled={reducedMotion || undefined}
          onClick={() => {
            if (!reducedMotion) {
              onAutoLayoutChange(!autoLayout);
            }
          }}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-[#14110F] p-[2px] shadow-[0_3px_0_#14110F] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] ${
            autoLayout ? "bg-[#FF6A13]" : "bg-[#E9E3DA]"
          } ${
            reducedMotion ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ x: autoLayout ? 22 : 0 }}
            transition={reducedMotion ? { duration: 0 } : TAB_PILL_SPRING}
            className="pointer-events-none block h-6 w-6 rounded-full border-2 border-[#14110F] bg-[#FFFDF8]"
          />
        </button>
      </div>
    </div>
  );
}

export default SkillsControls;
