"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AUTO_OPEN_DELAY_MS,
  AUTO_OPEN_THRESHOLD,
  REDUCED_MOTION_FADE_MS,
  clamp,
} from "@/components/book/bookMotion";
import type { Spread, SpreadId } from "@/lib/story/types";
import {
  getVisitedChapters,
  recordVisitedChapter,
} from "@/lib/story/visitorPassport";

const SESSION_AUTO_OPEN_KEY = "legacy_passport_auto_opened_v3";

export interface TurnRequest {
  toOpenIndex: number;
  isUserInitiated: boolean;
  isTabChain: boolean;
}

export interface BookContextValue {
  spreads: readonly Spread[];
  openIndex: number;
  targetIndex: number;
  totalSpreads: number;
  activeSpread: Spread | null;
  activeSpreadId: SpreadId | null;
  visitedSpreadIds: ReadonlySet<SpreadId>;
  isTurning: boolean;
  hasInteracted: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  mobilePageIndex: number;
  registerBookRoot: (node: HTMLDivElement | null) => void;
  registerTurnExecutor: (fn: ((req: TurnRequest) => void) | null) => void;
  commitSettledIndex: (settledOpenIndex: number) => void;
  setTurningActive: (turning: boolean, pendingTarget?: number) => void;
  markInteracted: () => void;
  setMobilePageIndex: (pageIndex: number) => void;
  goTo: (index: number, options?: { instant?: boolean }) => void;
  goToId: (id: SpreadId, options?: { instant?: boolean }) => void;
  next: () => void;
  prev: () => void;
}

const BookContext = createContext<BookContextValue | null>(null);

export interface BookProviderProps {
  spreads: readonly Spread[];
  initialOpenIndex?: number;
  children: ReactNode;
}

function useFlipBookController(
  spreads: readonly Spread[],
  initialOpenIndex = 0,
): BookContextValue {
  const totalSpreads = spreads.length;
  const maxOpenIndex = totalSpreads > 0 ? totalSpreads + 1 : 0;
  const clampedInitialOpen = clamp(initialOpenIndex, 0, maxOpenIndex);

  const [openIndex, setOpenIndex] = useState<number>(clampedInitialOpen);
  const [targetIndex, setTargetIndex] = useState<number>(clampedInitialOpen);
  const [isTurning, setIsTurning] = useState<boolean>(false);
  const [hasInteracted, setHasInteracted] = useState<boolean>(
    clampedInitialOpen > 0,
  );
  const [visitedSpreadIds, setVisitedSpreadIds] = useState<Set<SpreadId>>(
    () => new Set(),
  );
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [mobilePageIndex, setMobilePageIndexState] = useState<number>(() =>
    clampedInitialOpen > 0 && clampedInitialOpen <= totalSpreads
      ? (clampedInitialOpen - 1) * 2
      : 0,
  );
  const [bookRootEl, setBookRootEl] = useState<HTMLDivElement | null>(null);

  const turnExecutorRef = useRef<((req: TurnRequest) => void) | null>(null);
  const openIndexRef = useRef<number>(clampedInitialOpen);
  const targetIndexRef = useRef<number>(clampedInitialOpen);
  const hasInteractedRef = useRef<boolean>(clampedInitialOpen > 0);
  const hasAutoOpenedRef = useRef<boolean>(clampedInitialOpen > 0);
  const reducedTimerRef = useRef<number | null>(null);
  const autoOpenTimerRef = useRef<number | null>(null);

  const registerBookRoot = useCallback((node: HTMLDivElement | null) => {
    setBookRootEl((prev) => (prev === node ? prev : node));
  }, []);

  const registerTurnExecutor = useCallback(
    (fn: ((req: TurnRequest) => void) | null) => {
      turnExecutorRef.current = fn;
    },
    [],
  );

  useEffect(() => {
    const existing = getVisitedChapters();
    if (existing.length > 0) {
      queueMicrotask(() => setVisitedSpreadIds(new Set(existing)));
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      setIsMobile(mqMobile.matches);
      setReducedMotion(mqReduced.matches);
    };

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) sync();
    });

    mqMobile.addEventListener?.("change", sync);
    mqReduced.addEventListener?.("change", sync);
    return () => {
      cancelled = true;
      mqMobile.removeEventListener?.("change", sync);
      mqReduced.removeEventListener?.("change", sync);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (reducedTimerRef.current !== null) {
        window.clearTimeout(reducedTimerRef.current);
      }
      if (autoOpenTimerRef.current !== null) {
        window.clearTimeout(autoOpenTimerRef.current);
      }
    };
  }, []);

  const markVisited = useCallback(
    (index: number) => {
      if (index <= 0 || index > spreads.length) return;
      const spread = spreads[index - 1];
      if (!spread) return;
      const updated = recordVisitedChapter(spread.id);
      setVisitedSpreadIds(new Set(updated));
    },
    [spreads],
  );

  useEffect(() => {
    if (clampedInitialOpen > 0) {
      queueMicrotask(() => markVisited(clampedInitialOpen));
    }
  }, [clampedInitialOpen, markVisited]);

  const markInteracted = useCallback(() => {
    if (hasInteractedRef.current) return;
    hasInteractedRef.current = true;
    setHasInteracted(true);
    if (autoOpenTimerRef.current !== null) {
      window.clearTimeout(autoOpenTimerRef.current);
      autoOpenTimerRef.current = null;
    }
  }, []);

  const commitSettledIndex = useCallback(
    (settled: number) => {
      const clamped = clamp(settled, 0, maxOpenIndex);
      openIndexRef.current = clamped;
      targetIndexRef.current = clamped;
      setOpenIndex(clamped);
      setTargetIndex(clamped);
      setIsTurning(false);
      if (clamped > 0 && clamped <= totalSpreads) {
        setMobilePageIndexState((clamped - 1) * 2);
        markVisited(clamped);
      }
    },
    [markVisited, maxOpenIndex, totalSpreads],
  );

  const setTurningActive = useCallback((turning: boolean, pendingTarget?: number) => {
    setIsTurning(turning);
    if (typeof pendingTarget === "number") {
      targetIndexRef.current = pendingTarget;
      setTargetIndex(pendingTarget);
    }
  }, []);

  const setMobilePageIndex = useCallback(
    (pageIdx: number) => {
      const totalMobilePages = Math.max(1, totalSpreads * 2);
      const clampedPage = clamp(pageIdx, 0, totalMobilePages - 1);
      setMobilePageIndexState(clampedPage);
      const spreadIdx = Math.floor(clampedPage / 2) + 1;
      if (spreadIdx >= 1 && spreadIdx <= totalSpreads) {
        openIndexRef.current = spreadIdx;
        targetIndexRef.current = spreadIdx;
        setOpenIndex(spreadIdx);
        setTargetIndex(spreadIdx);
        markVisited(spreadIdx);
      }
    },
    [markVisited, totalSpreads],
  );

  const internalGoTo = useCallback(
    (
      rawIndex: number,
      options?: { instant?: boolean; fromAutoOpen?: boolean },
    ) => {
      const nextOpen = clamp(Math.round(rawIndex), 0, maxOpenIndex);
      const isUser = !options?.fromAutoOpen;

      if (isUser) {
        markInteracted();
      }
      hasAutoOpenedRef.current = true;

      if (nextOpen === targetIndexRef.current && nextOpen === openIndexRef.current) {
        if (nextOpen > 0 && nextOpen <= totalSpreads) {
          markVisited(nextOpen);
        }
        return;
      }

      if (options?.instant || isMobile || reducedMotion) {
        if (reducedTimerRef.current !== null) {
          window.clearTimeout(reducedTimerRef.current);
          reducedTimerRef.current = null;
        }
        openIndexRef.current = nextOpen;
        targetIndexRef.current = nextOpen;
        setOpenIndex(nextOpen);
        setTargetIndex(nextOpen);
        if (nextOpen > 0 && nextOpen <= totalSpreads) {
          setMobilePageIndexState((nextOpen - 1) * 2);
          markVisited(nextOpen);
        }
        if (reducedMotion && !options?.instant && !isMobile) {
          setIsTurning(true);
          reducedTimerRef.current = window.setTimeout(() => {
            reducedTimerRef.current = null;
            setIsTurning(false);
          }, REDUCED_MOTION_FADE_MS);
        } else {
          setIsTurning(false);
        }
        return;
      }

      const exec = turnExecutorRef.current;
      if (exec) {
        const dist = Math.abs(nextOpen - openIndexRef.current);
        exec({
          toOpenIndex: nextOpen,
          isUserInitiated: isUser,
          isTabChain: dist > 1,
        });
      } else {
        commitSettledIndex(nextOpen);
      }
    },
    [
      commitSettledIndex,
      isMobile,
      markInteracted,
      markVisited,
      maxOpenIndex,
      reducedMotion,
      totalSpreads,
    ],
  );

  const goTo = useCallback(
    (index: number, options?: { instant?: boolean }) => {
      internalGoTo(index, options);
    },
    [internalGoTo],
  );

  const goToId = useCallback(
    (id: SpreadId, options?: { instant?: boolean }) => {
      const idx = spreads.findIndex((spread) => spread.id === id);
      if (idx === -1) return;
      internalGoTo(idx + 1, options);
    },
    [internalGoTo, spreads],
  );

  const next = useCallback(() => {
    const base = targetIndexRef.current;
    internalGoTo(base + 1);
  }, [internalGoTo]);

  const prev = useCallback(() => {
    const base = targetIndexRef.current;
    internalGoTo(base - 1);
  }, [internalGoTo]);

  // Auto-open once per session after 60% in view for 1.5s with zero interaction (and ZERO sound)
  useEffect(() => {
    if (
      AUTO_OPEN_DELAY_MS <= 0 ||
      totalSpreads === 0 ||
      hasAutoOpenedRef.current ||
      hasInteractedRef.current
    ) {
      return;
    }

    try {
      if (window.sessionStorage.getItem(SESSION_AUTO_OPEN_KEY) === "1") {
        hasAutoOpenedRef.current = true;
        return;
      }
    } catch {
      // Ignore storage blocks
    }

    if (!bookRootEl || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            entry.intersectionRatio >= AUTO_OPEN_THRESHOLD
          ) {
            observer.disconnect();
            if (hasAutoOpenedRef.current || hasInteractedRef.current) return;
            hasAutoOpenedRef.current = true;
            try {
              window.sessionStorage.setItem(SESSION_AUTO_OPEN_KEY, "1");
            } catch {
              // Ignore storage blocks
            }

            autoOpenTimerRef.current = window.setTimeout(() => {
              autoOpenTimerRef.current = null;
              if (hasInteractedRef.current || openIndexRef.current !== 0) return;
              internalGoTo(1, { fromAutoOpen: true });
            }, AUTO_OPEN_DELAY_MS);
            break;
          }
        }
      },
      { threshold: AUTO_OPEN_THRESHOLD },
    );

    observer.observe(bookRootEl);
    return () => observer.disconnect();
  }, [bookRootEl, internalGoTo, totalSpreads]);

  const activeSpread =
    openIndex > 0 && openIndex <= totalSpreads
      ? spreads[openIndex - 1] ?? null
      : null;

  return useMemo<BookContextValue>(
    () => ({
      spreads,
      openIndex,
      targetIndex,
      totalSpreads,
      activeSpread,
      activeSpreadId: activeSpread?.id ?? null,
      visitedSpreadIds,
      isTurning,
      hasInteracted,
      reducedMotion,
      isMobile,
      mobilePageIndex,
      registerBookRoot,
      registerTurnExecutor,
      commitSettledIndex,
      setTurningActive,
      markInteracted,
      setMobilePageIndex,
      goTo,
      goToId,
      next,
      prev,
    }),
    [
      spreads,
      openIndex,
      targetIndex,
      totalSpreads,
      activeSpread,
      visitedSpreadIds,
      isTurning,
      hasInteracted,
      reducedMotion,
      isMobile,
      mobilePageIndex,
      registerBookRoot,
      registerTurnExecutor,
      commitSettledIndex,
      setTurningActive,
      markInteracted,
      setMobilePageIndex,
      goTo,
      goToId,
      next,
      prev,
    ],
  );
}

export function BookProvider({
  spreads,
  initialOpenIndex = 0,
  children,
}: BookProviderProps) {
  const value = useFlipBookController(spreads, initialOpenIndex);
  return createElement(BookContext.Provider, { value }, children);
}

export function useBook(): BookContextValue {
  const ctx = useContext(BookContext);
  if (!ctx) {
    throw new Error("useBook must be used within a BookProvider");
  }
  return ctx;
}

export function useOptionalBook(): BookContextValue | null {
  return useContext(BookContext);
}
