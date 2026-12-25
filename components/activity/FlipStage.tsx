"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  FLIP_EASING,
  FLIP_TOTAL_MS,
  MOBILE_HEIGHT_DURATION_MS,
  REDUCED_MOTION_FADE_MS,
  scaleMs,
} from "@/lib/activity/flipTimeline";
import type { PanelModel } from "@/lib/activity/types";
import TabSwitcher from "@/components/TabSwitcher";
import PanelFrame from "@/components/activity/PanelFrame";

export interface FlipStageProps {
  panels: PanelModel[];
  sectionId?: string;
  title?: string;
  showSwitcher?: boolean;
  slowMotion?: boolean;
  onActiveTabChange?: (panelId: string) => void;
}

interface FlipState {
  selectedId: string;
  current: PanelModel | null;
  incoming: PanelModel | null;
  runId: number;
  isFlipping: boolean;
}

function renderTitle(title: string) {
  if (title.endsWith(".")) {
    return (
      <>
        {title.slice(0, -1)}
        <span className="text-[#FF6A13]">.</span>
      </>
    );
  }
  return title;
}

export function FlipStage({
  panels,
  sectionId = "activity",
  title,
  showSwitcher = true,
  slowMotion = false,
  onActiveTabChange,
}: FlipStageProps) {
  const initialPanel = panels[0] ?? null;

  const [flipState, setFlipState] = useState<FlipState>(() => ({
    selectedId: initialPanel?.id ?? "",
    current: initialPanel,
    incoming: null,
    runId: 0,
    isFlipping: false,
  }));
  const [observedInView, setObservedInView] = useState(false);
  const [mobileHeight, setMobileHeight] = useState<number | null>(null);
  const [mediaReducedMotion, setMediaReducedMotion] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const hasHandledInitialHashRef = useRef(false);

  const flipStateRef = useRef<FlipState>({
    selectedId: initialPanel?.id ?? "",
    current: initialPanel,
    incoming: null,
    runId: 0,
    isFlipping: false,
  });

  const onActiveTabChangeRef = useRef(onActiveTabChange);
  useEffect(() => {
    onActiveTabChangeRef.current = onActiveTabChange;
  }, [onActiveTabChange]);

  const framerReducedMotion = useReducedMotion();

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setMediaReducedMotion(mq.matches);
    };

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        sync();
      }
    });

    mq.addEventListener?.("change", sync);
    return () => {
      cancelled = true;
      mq.removeEventListener?.("change", sync);
    };
  }, []);

  const reducedMotion = Boolean(framerReducedMotion) || mediaReducedMotion;
  const speedFactor = slowMotion && !reducedMotion ? 4 : 1;
  const inView = observedInView || reducedMotion;

  const clearFlipTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearFlipTimer();
    };
  }, [clearFlipTimer]);

  useEffect(() => {
    if (observedInView || reducedMotion) {
      return;
    }

    const element = stageRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) {
          setObservedInView(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setObservedInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "200px 0px" },
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [observedInView, reducedMotion]);

  const selectTab = useCallback(
    (id: string, options?: { immediate?: boolean }) => {
      const nextPanel = panels.find((panel) => panel.id === id);
      if (!nextPanel) return;

      const prev = flipStateRef.current;

      if (options?.immediate) {
        clearFlipTimer();
        const immediateState: FlipState = {
          selectedId: nextPanel.id,
          current: nextPanel,
          incoming: null,
          runId: prev.runId,
          isFlipping: false,
        };
        flipStateRef.current = immediateState;
        setFlipState(immediateState);
        setMobileHeight(null);
        if (prev.selectedId !== nextPanel.id) {
          onActiveTabChangeRef.current?.(nextPanel.id);
        }
        return;
      }

      if (!prev.isFlipping && prev.current?.id === nextPanel.id) {
        return;
      }

      clearFlipTimer();

      const committed =
        prev.isFlipping && prev.incoming ? prev.incoming : prev.current;

      if (prev.isFlipping && committed && nextPanel.id === committed.id) {
        const settledState: FlipState = {
          selectedId: committed.id,
          current: committed,
          incoming: null,
          runId: prev.runId,
          isFlipping: false,
        };
        flipStateRef.current = settledState;
        setFlipState(settledState);
        setMobileHeight(null);
        if (prev.selectedId !== committed.id) {
          onActiveTabChangeRef.current?.(committed.id);
        }
        return;
      }

      if (
        typeof window !== "undefined" &&
        window.innerWidth < 768 &&
        !reducedMotion
      ) {
        const startHeight =
          cardRef.current?.getBoundingClientRect().height ??
          innerRef.current?.getBoundingClientRect().height ??
          0;
        if (startHeight > 0) {
          setMobileHeight(Math.ceil(startHeight));
        }
      } else {
        setMobileHeight(null);
      }

      const nextRunId = prev.runId + 1;
      const flippingState: FlipState = {
        selectedId: nextPanel.id,
        current: committed ?? nextPanel,
        incoming: nextPanel,
        runId: nextRunId,
        isFlipping: true,
      };
      flipStateRef.current = flippingState;
      setFlipState(flippingState);

      if (prev.selectedId !== nextPanel.id) {
        onActiveTabChangeRef.current?.(nextPanel.id);
      }

      const durationMs = scaleMs(
        reducedMotion ? REDUCED_MOTION_FADE_MS : FLIP_TOTAL_MS,
        speedFactor,
      );

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        const latest = flipStateRef.current;
        if (!latest.isFlipping || !latest.incoming) return;

        const completedState: FlipState = {
          selectedId: latest.incoming.id,
          current: latest.incoming,
          incoming: null,
          runId: latest.runId,
          isFlipping: false,
        };
        flipStateRef.current = completedState;
        setFlipState(completedState);
        setMobileHeight(null);
      }, durationMs);
    },
    [clearFlipTimer, panels, reducedMotion, speedFactor],
  );

  useEffect(() => {
    if (!flipState.isFlipping || reducedMotion) {
      return;
    }

    if (
      typeof window === "undefined" ||
      window.innerWidth >= 768 ||
      typeof ResizeObserver === "undefined"
    ) {
      return;
    }

    const innerEl = innerRef.current;
    if (!innerEl) return;

    let rafId = 0;

    const measureInner = () => {
      if (window.innerWidth >= 768) {
        setMobileHeight(null);
        return;
      }
      const nextHeight = Math.ceil(innerEl.getBoundingClientRect().height);
      if (nextHeight > 0) {
        setMobileHeight((prev) => (prev === nextHeight ? prev : nextHeight));
      }
    };

    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureInner);
    });

    observer.observe(innerEl);
    rafId = window.requestAnimationFrame(measureInner);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [flipState.isFlipping, flipState.runId, reducedMotion]);

  useEffect(() => {
    if (mobileHeight === null || typeof window === "undefined") {
      return;
    }

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileHeight(null);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileHeight]);

  const scrollToSection = useCallback(() => {
    if (typeof window === "undefined") return;
    const target = document.getElementById(sectionId) ?? stageRef.current;
    if (!target) return;
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [reducedMotion, sectionId]);

  useEffect(() => {
    if (typeof window === "undefined" || panels.length === 0) {
      return;
    }

    const findMatchingPanel = (rawHash: string): PanelModel | undefined => {
      const normalized = rawHash.replace(/^#/, "").toLowerCase();
      if (!normalized) return undefined;
      return panels.find((panel) => panel.id.toLowerCase() === normalized);
    };

    if (!hasHandledInitialHashRef.current) {
      hasHandledInitialHashRef.current = true;
      const initialMatch = findMatchingPanel(window.location.hash);
      if (initialMatch) {
        queueMicrotask(() => {
          selectTab(initialMatch.id, { immediate: true });
          scrollToSection();
        });
      }
    }

    const handleHashChange = () => {
      const matched = findMatchingPanel(window.location.hash);
      if (!matched) return;
      selectTab(matched.id);
      scrollToSection();
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;

      const href = anchor.getAttribute("href");
      if (!href || !href.includes("#")) return;

      if (!href.startsWith("#")) {
        try {
          const url = new URL(anchor.href, window.location.href);
          if (
            url.origin !== window.location.origin ||
            url.pathname !== window.location.pathname
          ) {
            return;
          }
        } catch {
          return;
        }
      }

      const hashIndex = href.indexOf("#");
      const matched = findMatchingPanel(href.slice(hashIndex));
      if (!matched) return;

      event.preventDefault();
      const targetHash = `#${matched.id}`;
      if (window.location.hash.toLowerCase() !== targetHash.toLowerCase()) {
        window.history.pushState(null, "", targetHash);
      }

      selectTab(matched.id);
      scrollToSection();
    };

    window.addEventListener("hashchange", handleHashChange);
    document.addEventListener("click", handleDocumentClick);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [panels, scrollToSection, selectTab]);

  const getTabId = useCallback(
    (id: string) => `${sectionId}-tab-${id}`,
    [sectionId],
  );
  const getPanelId = useCallback(
    (id: string) => `${sectionId}-panel-${id}`,
    [sectionId],
  );

  const currentPanel =
    (flipState.current &&
      panels.find((panel) => panel.id === flipState.current?.id)) ??
    flipState.current ??
    panels[0] ??
    null;

  const incomingPanel = flipState.incoming
    ? (panels.find((panel) => panel.id === flipState.incoming?.id) ??
      flipState.incoming)
    : null;

  const selectedId =
    panels.find((panel) => panel.id === flipState.selectedId)?.id ??
    currentPanel?.id ??
    "";

  const activePanel =
    panels.find((panel) => panel.id === selectedId) ??
    incomingPanel ??
    currentPanel;

  if (!currentPanel || !activePanel) {
    return null;
  }

  const hasTabs = showSwitcher && panels.length > 1;

  const cardStyle =
    mobileHeight !== null
      ? {
          height: `${mobileHeight}px`,
          transition:
            flipState.isFlipping && !reducedMotion
              ? `height ${scaleMs(MOBILE_HEIGHT_DURATION_MS, speedFactor)}ms ${FLIP_EASING}`
              : undefined,
        }
      : undefined;

  return (
    <div ref={stageRef} className="w-full scroll-mt-24">
      {title ? (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2
            id={`${sectionId}-heading`}
            className="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[0.95] tracking-tight text-[#14110F]"
          >
            {renderTitle(title)}
          </h2>
        </div>
      ) : null}

      {hasTabs ? (
        <TabSwitcher
          panels={panels}
          activeId={selectedId}
          onSelect={selectTab}
          getTabId={getTabId}
          getPanelId={getPanelId}
        />
      ) : null}

      <div
        ref={cardRef}
        role={hasTabs ? "tabpanel" : undefined}
        id={hasTabs ? getPanelId(selectedId) : undefined}
        aria-labelledby={hasTabs ? getTabId(selectedId) : undefined}
        style={cardStyle}
        className={`relative w-full md:h-[760px] lg:h-[540px] ${
          mobileHeight !== null ? "overflow-hidden" : ""
        }`}
      >
        <div ref={innerRef} className="w-full md:h-full">
          <PanelFrame
            current={currentPanel}
            incoming={incomingPanel}
            runId={flipState.runId}
            isFlipping={flipState.isFlipping}
            inView={inView}
            reducedMotion={reducedMotion}
            speedFactor={speedFactor}
          />
        </div>
      </div>

      <div aria-live="polite" className="sr-only">
        Showing {activePanel.label} stats
      </div>
    </div>
  );
}

export default FlipStage;
