"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import BackCover from "@/components/book/BackCover";
import BookKeys from "@/components/book/BookKeys";
import BookLighting from "@/components/book/BookLighting";
import ChapterPill from "@/components/book/ChapterPill";
import ChevronButtons from "@/components/book/ChevronButtons";
import Cover from "@/components/book/Cover";
import EdgeTabs from "@/components/book/EdgeTabs";
import OpenHint from "@/components/book/OpenHint";
import OrnamentLayer from "@/components/book/OrnamentLayer";
import PaperPage from "@/components/book/PaperPage";
import SoundToggle from "@/components/book/SoundToggle";
import TurningLeaf, { type TurningLeafHandle } from "@/components/book/TurningLeaf";
import {
  REDUCED_MOTION_FADE_MS,
  TAB_CHAIN_MAX_LEAVES,
  TAB_CHAIN_STAGGER_MS,
  TURN,
  TURN_EASING,
} from "@/components/book/bookMotion";
import {
  BookProvider,
  useBook,
  type TurnRequest,
} from "@/components/book/useFlipController";
import { useLeafGestures } from "@/components/book/useLeafGestures";
import { SideCard, type UploadDayPoint } from "@/components/book/art/SideCard";
import Stage from "@/components/story/scene/Stage";
import {
  playPageTurnSound,
  preloadPageSoundOnGesture,
} from "@/lib/book/pageSound";
import {
  easeTurnProgress,
  stepSpring,
  type Dir,
} from "@/lib/book/turnMath";
import {
  getLeafDescriptor,
  type BookPageDescriptor,
} from "@/lib/story/buildPages";
import {
  BOOK_ANCHOR,
  CLOSED_BOOK_C,
  OPEN_SPREAD_C,
  c,
} from "@/lib/story/stageUnits";
import type { Spread } from "@/lib/story/types";
import "./book.css";

export interface FlipBookProps {
  spreads: Spread[];
  youtubeUploadDays?: UploadDayPoint[];
  initialOpenIndex?: number;
  leather?: "navy" | "ink";
  className?: string;
}

function renderDescriptorNode(
  desc: BookPageDescriptor | null,
  totalContentPages: number,
) {
  if (!desc) return null;
  if (desc.kind === "cover") return <Cover />;
  if (desc.kind === "back") return <BackCover />;
  if (!desc.spread) return null;

  const isLeft = desc.kind === "spread-left";
  const sideData = isLeft ? desc.spread.left : desc.spread.right;
  return (
    <PaperPage
      side={isLeft ? "left" : "right"}
      theme={sideData.theme}
      pageNumber={desc.pageIndex}
      totalPages={totalContentPages}
      isLastPage={desc.pageIndex === totalContentPages}
      coverBoardRim={Boolean(desc.coverBoardRim)}
    >
      {sideData.node}
    </PaperPage>
  );
}

interface ActiveTurnRuntime {
  leafIndex: number;
  dir: Dir;
  fromOpen: number;
  toOpen: number;
  pageW: number;
  pageH: number;
  isUserInitiated: boolean;
  isTabChain: boolean;
  mode: "auto" | "drag" | "spring";
  p: number;
  v: number;
  targetP: 0 | 1;
  startTime: number;
  durationMs: number;
  fromP: number;
  density: "soft" | "hard";
  corner: { rotZDeg: number; extraBendDeg: number; sagSign: number };
  soundHandle: { cancel: () => void } | null;
  hasPlayedSound: boolean;
}

interface PendingDragState {
  leafIndex: number;
  dir: Dir;
  p: number;
  v: number;
  corner: { rotZDeg: number; extraBendDeg: number; sagSign: number };
  ended: boolean;
  hasPlayedSound: boolean;
  soundHandle: { cancel: () => void } | null;
}

function FlipBookStage({
  youtubeUploadDays,
  leather,
}: {
  youtubeUploadDays: UploadDayPoint[];
  leather: "navy" | "ink";
}) {
  const {
    spreads,
    openIndex,
    targetIndex,
    totalSpreads,
    activeSpread,
    activeSpreadId,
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
    next,
    prev,
  } = useBook();

  const bookRootRef = useRef<HTMLDivElement | null>(null);
  const bookShellRef = useRef<HTMLDivElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<TurningLeafHandle | null>(null);
  const cloneFrontRef = useRef<HTMLDivElement | null>(null);
  const cloneBackRef = useRef<HTMLDivElement | null>(null);

  const totalContentPages = totalSpreads * 2;
  const maxOpenIndex = totalSpreads + 1;
  const isYoutubeDesktop = !isMobile && activeSpreadId === "youtube";

  // Visual active leaf rendered during turns/drags
  const [activeLeafState, setActiveLeafState] = useState<{
    leafIndex: number;
    dir: Dir;
  } | null>(null);

  const runtimeRef = useRef<ActiveTurnRuntime | null>(null);
  const pendingDragRef = useRef<PendingDragState | null>(null);
  const queuedTargetRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const prevMobilePageRef = useRef<number>(mobilePageIndex);
  const stagingReadyResolversRef = useRef<Array<() => void>>([]);

  useLayoutEffect(() => {
    if (
      activeLeafState &&
      cloneFrontRef.current &&
      cloneBackRef.current &&
      stagingReadyResolversRef.current.length > 0
    ) {
      const resolvers = stagingReadyResolversRef.current;
      stagingReadyResolversRef.current = [];
      for (const resolve of resolvers) resolve();
    }
  }, [activeLeafState]);

  const waitForStagingCommit = useCallback((): Promise<void> => {
    return new Promise<void>((resolve) => {
      stagingReadyResolversRef.current.push(resolve);
      window.setTimeout(() => {
        if (stagingReadyResolversRef.current.includes(resolve)) {
          stagingReadyResolversRef.current =
            stagingReadyResolversRef.current.filter((r) => r !== resolve);
          resolve();
        }
      }, 120);
    });
  }, []);

  const cancelRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const applyFrameToDom = useCallback(
    (rt: ActiveTurnRuntime) => {
      const shell = bookShellRef.current;
      const leaf = leafRef.current;
      if (!shell || !leaf) return;

      const metrics = leaf.applyFrame(
        rt.p,
        rt.dir,
        rt.pageW,
        rt.pageH,
        rt.density,
        rt.corner,
      );
      shell.style.setProperty("--edge-x", `${metrics.edgeX.toFixed(1)}px`);
      shell.style.setProperty("--shadow-w", `${metrics.shadowW.toFixed(1)}px`);
      shell.style.setProperty("--shadow-o", `${metrics.shadowO.toFixed(3)}`);
      shell.style.setProperty("--crease-o", `${metrics.creaseO.toFixed(3)}`);
    },
    [],
  );

  const settleRuntime = useCallback(
    (settledOpen: number) => {
      cancelRaf();
      runtimeRef.current = null;
      leafRef.current?.destroy();
      setActiveLeafState(null);
      const shell = bookShellRef.current;
      if (shell) {
        shell.style.setProperty("--shadow-o", "0");
        shell.style.setProperty("--crease-o", "0.3");
      }
      commitSettledIndex(settledOpen);
    },
    [cancelRaf, commitSettledIndex],
  );

  const runLoop = useCallback(() => {
    cancelRaf();
    let lastTime = performance.now();

    const step = (now: number) => {
      const rt = runtimeRef.current;
      if (!rt) return;

      const dtMs = Math.min(100, Math.max(4, now - lastTime));
      lastTime = now;

      if (rt.mode === "drag") {
        applyFrameToDom(rt);
        return;
      }

      if (rt.mode === "auto") {
        const rawT = Math.min(1, (now - rt.startTime) / rt.durationMs);
        const eased = easeTurnProgress(rawT);
        rt.p = rt.fromP + (rt.targetP - rt.fromP) * eased;
        applyFrameToDom(rt);

        if (rawT >= 1) {
          const destOpen = rt.targetP === 1 ? rt.toOpen : rt.fromOpen;
          settleRuntime(destOpen);

          const queued = queuedTargetRef.current;
          queuedTargetRef.current = null;
          if (queued !== null && queued !== destOpen) {
            window.requestAnimationFrame(() => {
              goTo(queued);
            });
          }
          return;
        }
      } else if (rt.mode === "spring") {
        const res = stepSpring({ p: rt.p, v: rt.v }, rt.targetP, dtMs);
        rt.p = res.p;
        rt.v = res.v;
        applyFrameToDom(rt);

        if (res.done) {
          const destOpen = rt.targetP === 1 ? rt.toOpen : rt.fromOpen;
          settleRuntime(destOpen);

          const queued = queuedTargetRef.current;
          queuedTargetRef.current = null;
          if (queued !== null && queued !== destOpen) {
            window.requestAnimationFrame(() => {
              goTo(queued);
            });
          }
          return;
        }
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [applyFrameToDom, cancelRaf, goTo, settleRuntime]);

  const startSingleTurn = useCallback(
    async (
      fromOpen: number,
      toOpen: number,
      opts: {
        isUserInitiated: boolean;
        isTabChain: boolean;
        durationMs?: number;
        initialP?: number;
        corner?: { rotZDeg: number; extraBendDeg: number; sagSign: number };
      },
    ) => {
      const dir: Dir = toOpen > fromOpen ? 1 : -1;
      const leafIndex = dir === 1 ? fromOpen : toOpen;
      const density: "soft" | "hard" =
        leafIndex === 0 || leafIndex === totalSpreads ? "hard" : "soft";

      setActiveLeafState({ leafIndex, dir });
      setTurningActive(true, toOpen);

      // Wait for React layout commit of hidden staging source clones
      await waitForStagingCommit();

      const shell = bookShellRef.current;
      const leaf = leafRef.current;
      const frontEl = cloneFrontRef.current;
      const backEl = cloneBackRef.current;
      if (!shell || !leaf || !frontEl || !backEl) {
        commitSettledIndex(toOpen);
        return;
      }

      const pageW = shell.offsetWidth / 2 || 440;
      const pageH = shell.offsetHeight || 620;

      await leaf.mountClones(frontEl, backEl, pageW, pageH, density);

      let soundHandle: { cancel: () => void } | null = null;
      if (opts.isUserInitiated) {
        soundHandle = playPageTurnSound({
          speed: opts.isTabChain ? 0.85 : 0.5,
          isCover: density === "hard",
          isTabChain: opts.isTabChain,
        });
      }

      const initialP = opts.initialP ?? 0;
      const rt: ActiveTurnRuntime = {
        leafIndex,
        dir,
        fromOpen,
        toOpen,
        pageW,
        pageH,
        isUserInitiated: opts.isUserInitiated,
        isTabChain: opts.isTabChain,
        mode: "auto",
        p: initialP,
        v: 0,
        targetP: 1,
        startTime: performance.now(),
        durationMs: opts.durationMs ?? TURN.DURATION_MS,
        fromP: initialP,
        density,
        corner: opts.corner ?? { rotZDeg: 0, extraBendDeg: 0, sagSign: 1 },
        soundHandle,
        hasPlayedSound: opts.isUserInitiated,
      };

      runtimeRef.current = rt;
      applyFrameToDom(rt);
      runLoop();
    },
    [
      applyFrameToDom,
      commitSettledIndex,
      runLoop,
      setTurningActive,
      totalSpreads,
      waitForStagingCommit,
    ],
  );

  // Register turn executor for controller (`goTo`, `EdgeTabs`, `ChevronButtons`, `BookKeys`, `autoOpen`)
  useEffect(() => {
    const executeTurn = (req: TurnRequest) => {
      const target = req.toOpenIndex;
      const currentRt = runtimeRef.current;

      // Interrupt rule: accelerate active turn smoothly, queue at most 1 next target
      if (currentRt) {
        queuedTargetRef.current = target;
        if (currentRt.mode === "auto") {
          const remaining = Math.abs(currentRt.targetP - currentRt.p);
          currentRt.fromP = currentRt.p;
          currentRt.startTime = performance.now();
          currentRt.durationMs = Math.max(
            TURN.DURATION_MIN,
            Math.round(remaining * 380),
          );
        }
        return;
      }

      const curOpen = openIndex;
      const delta = target - curOpen;
      if (delta === 0) return;

      const absDelta = Math.abs(delta);
      const dir: Dir = delta > 0 ? 1 : -1;

      if (absDelta === 1) {
        void startSingleTurn(curOpen, target, {
          isUserInitiated: req.isUserInitiated,
          isTabChain: false,
          durationMs: TURN.DURATION_MS,
        });
        return;
      }

      // Multi-spread tab jump: jump intermediate pages if > 3, then animate up to 3 leaves quickly
      const stepsToAnimate = Math.min(TAB_CHAIN_MAX_LEAVES, absDelta);
      const fastStart = target - dir * stepsToAnimate;
      if (fastStart !== curOpen) {
        commitSettledIndex(fastStart);
      }
      queuedTargetRef.current = target;
      void startSingleTurn(fastStart, fastStart + dir, {
        isUserInitiated: req.isUserInitiated,
        isTabChain: true,
        durationMs: Math.max(TURN.DURATION_MIN, 360 - TAB_CHAIN_STAGGER_MS),
      });
    };

    registerTurnExecutor(executeTurn);
    return () => registerTurnExecutor(null);
  }, [
    commitSettledIndex,
    openIndex,
    registerTurnExecutor,
    startSingleTurn,
  ]);

  useEffect(() => {
    const leaf = leafRef.current;
    return () => {
      cancelRaf();
      leaf?.destroy();
    };
  }, [cancelRaf]);

  const handleBeginDrag = useCallback(
    async (
      leafIndex: number,
      dir: Dir,
      initialP: number,
      corner: { rotZDeg: number; extraBendDeg: number; sagSign: number },
    ) => {
      preloadPageSoundOnGesture();
      const existing = runtimeRef.current;
      const fromOpen = dir === 1 ? leafIndex : leafIndex + 1;
      const toOpen = dir === 1 ? leafIndex + 1 : leafIndex;

      if (existing && existing.leafIndex === leafIndex && existing.dir === dir) {
        cancelRaf();
        pendingDragRef.current = null;
        existing.mode = "drag";
        existing.p = initialP;
        existing.corner = corner;
        applyFrameToDom(existing);
        return;
      }

      const pending: PendingDragState = {
        leafIndex,
        dir,
        p: initialP,
        v: 0,
        corner,
        ended: false,
        hasPlayedSound: false,
        soundHandle: null,
      };
      pendingDragRef.current = pending;

      setActiveLeafState({ leafIndex, dir });
      setTurningActive(true, toOpen);

      await waitForStagingCommit();

      const shell = bookShellRef.current;
      const leaf = leafRef.current;
      const frontEl = cloneFrontRef.current;
      const backEl = cloneBackRef.current;
      if (!shell || !leaf || !frontEl || !backEl) {
        pendingDragRef.current = null;
        return;
      }

      const pageW = shell.offsetWidth / 2 || 440;
      const pageH = shell.offsetHeight || 620;
      const density: "soft" | "hard" =
        leafIndex === 0 || leafIndex === totalSpreads ? "hard" : "soft";

      await leaf.mountClones(frontEl, backEl, pageW, pageH, density);

      const latest = pendingDragRef.current;
      pendingDragRef.current = null;
      if (!latest || latest.leafIndex !== leafIndex || latest.dir !== dir) {
        leaf.destroy();
        setActiveLeafState(null);
        return;
      }

      const rt: ActiveTurnRuntime = {
        leafIndex,
        dir,
        fromOpen,
        toOpen,
        pageW,
        pageH,
        isUserInitiated: true,
        isTabChain: false,
        mode: "drag",
        p: latest.p,
        v: latest.v,
        targetP: 1,
        startTime: performance.now(),
        durationMs: TURN.DURATION_MS,
        fromP: latest.p,
        density,
        corner: latest.corner,
        soundHandle: latest.soundHandle,
        hasPlayedSound: latest.hasPlayedSound,
      };
      runtimeRef.current = rt;
      applyFrameToDom(rt);

      if (latest.ended) {
        const commit = rt.p > TURN.COMMIT_P || rt.v > TURN.FLICK_V;
        rt.mode = "spring";
        rt.targetP = commit ? 1 : 0;
        if (!commit) {
          setTurningActive(true, rt.fromOpen);
        }
        if (commit && !rt.hasPlayedSound) {
          rt.hasPlayedSound = true;
          rt.soundHandle = playPageTurnSound({
            speed: Math.min(1, Math.abs(rt.v) / 2),
            isCover: rt.density === "hard",
          });
        } else if (!commit && rt.soundHandle) {
          rt.soundHandle.cancel();
        }
        runLoop();
      }
    },
    [
      applyFrameToDom,
      cancelRaf,
      runLoop,
      setTurningActive,
      totalSpreads,
      waitForStagingCommit,
    ],
  );

  const handleDragProgress = useCallback(
    (
      p: number,
      v: number,
      corner: { rotZDeg: number; extraBendDeg: number; sagSign: number },
    ) => {
      const pending = pendingDragRef.current;
      if (pending) {
        pending.p = p;
        pending.v = v;
        pending.corner = corner;
        if (!pending.hasPlayedSound && p > 0.12) {
          pending.hasPlayedSound = true;
          const isHard =
            pending.leafIndex === 0 || pending.leafIndex === totalSpreads;
          pending.soundHandle = playPageTurnSound({
            speed: Math.min(1, Math.abs(v) / 2),
            isCover: isHard,
          });
        }
        return;
      }

      const rt = runtimeRef.current;
      if (!rt || rt.mode !== "drag") return;
      rt.p = p;
      rt.v = v;
      rt.corner = corner;

      if (!rt.hasPlayedSound && p > 0.12) {
        rt.hasPlayedSound = true;
        rt.soundHandle = playPageTurnSound({
          speed: Math.min(1, Math.abs(v) / 2),
          isCover: rt.density === "hard",
        });
      }

      applyFrameToDom(rt);
    },
    [applyFrameToDom, totalSpreads],
  );

  const handleEndDrag = useCallback(
    (p: number, v: number) => {
      const pending = pendingDragRef.current;
      if (pending) {
        pending.p = p;
        pending.v = v;
        pending.ended = true;
        return;
      }

      const rt = runtimeRef.current;
      if (!rt) return;

      const commit = p > TURN.COMMIT_P || v > TURN.FLICK_V;
      rt.mode = "spring";
      rt.targetP = commit ? 1 : 0;
      if (!commit) {
        setTurningActive(true, rt.fromOpen);
      }
      rt.p = p;
      rt.v = v;

      if (commit && !rt.hasPlayedSound) {
        rt.hasPlayedSound = true;
        rt.soundHandle = playPageTurnSound({
          speed: Math.min(1, Math.abs(v) / 2),
          isCover: rt.density === "hard",
        });
      } else if (!commit && rt.soundHandle) {
        rt.soundHandle.cancel();
      }

      runLoop();
    },
    [runLoop, setTurningActive],
  );

  const handleClickSide = useCallback(
    (side: "left" | "right") => {
      preloadPageSoundOnGesture();
      if (side === "right") {
        next();
      } else {
        prev();
      }
    },
    [next, prev],
  );

  const canGrabRunningTurn = useCallback(() => {
    const rt = runtimeRef.current;
    if (!rt) return null;
    return { leafIndex: rt.leafIndex, dir: rt.dir, currentP: rt.p };
  }, []);

  const { hoverCorner, isDraggingUI, handlers } = useLeafGestures({
    bookShellRef,
    openIndex,
    totalSpreads,
    enabled: !isMobile && !reducedMotion,
    onUserGestureStart: () => {
      preloadPageSoundOnGesture();
      markInteracted();
    },
    onBeginDrag: handleBeginDrag,
    onDragProgress: handleDragProgress,
    onEndDrag: handleEndDrag,
    onClickSide: handleClickSide,
    canGrabRunningTurn,
  });

  // Mobile (<768px) swipe carousel pages
  const mobilePages = useMemo(
    () =>
      spreads.flatMap((spread, idx) => {
        const leftPageNum = idx * 2 + 1;
        const rightPageNum = idx * 2 + 2;
        const isLast = idx === totalSpreads - 1;
        return [
          {
            key: `${spread.id}-left`,
            spreadId: spread.id,
            label: spread.tabLabel,
            side: "left" as const,
            pageSide: spread.left,
            pageNumber: leftPageNum,
            isLastPage: false,
            coverBoardRim: idx === 0,
          },
          {
            key: `${spread.id}-right`,
            spreadId: spread.id,
            label: spread.tabLabel,
            side: "right" as const,
            pageSide: spread.right,
            pageNumber: rightPageNum,
            isLastPage: isLast,
            coverBoardRim: isLast,
          },
        ];
      }),
    [spreads, totalSpreads],
  );

  useEffect(() => {
    if (!isMobile) return;
    if (prevMobilePageRef.current !== mobilePageIndex) {
      prevMobilePageRef.current = mobilePageIndex;
      playPageTurnSound({ speed: 0.6 });
    }
    const container = carouselRef.current;
    if (!container) return;
    const targetLeft = mobilePageIndex * container.clientWidth;
    if (Math.abs(container.scrollLeft - targetLeft) > 8) {
      container.scrollTo({
        left: targetLeft,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, [isMobile, mobilePageIndex, reducedMotion]);

  if (spreads.length === 0) return null;

  // Desktop center shifts: closed front cover centers right half (-25%); back cover centers left half (+25%); open spreads sit dead-center (0%).
  const visualIndex = isTurning ? targetIndex : openIndex;
  const isClosed = visualIndex === 0;
  const isBackCover = visualIndex > totalSpreads;
  const isSingleCover = isClosed || isBackCover;

  const desktopShiftTransform = isMobile
    ? "translate3d(0, 0, 0) scale(1)"
    : isClosed
      ? "scale(0.96783, 0.957) translate3d(-25%, 0, 0)"
      : isBackCover
        ? "scale(0.96783, 0.957) translate3d(25%, 0, 0)"
        : "translate3d(0, 0, 0) scale(1)";

  // Determine static underlying pages while idle or actively turning leaf L
  const activeLeafDesc = activeLeafState
    ? getLeafDescriptor(spreads, activeLeafState.leafIndex)
    : null;

  const staticLeftDesc: BookPageDescriptor | null = activeLeafDesc
    ? activeLeafDesc.underLeft
    : openIndex === 0
      ? null
      : openIndex > totalSpreads
        ? {
            key: "page-back-cover",
            pageIndex: totalContentPages + 1,
            spreadIndex: totalSpreads + 1,
            kind: "back",
            density: "hard",
          }
        : {
            key: `page-${spreads[openIndex - 1].id}-left`,
            pageIndex: (openIndex - 1) * 2 + 1,
            spreadIndex: openIndex,
            kind: "spread-left",
            density: openIndex === 1 ? "hard" : "soft",
            coverBoardRim: openIndex === 1,
            spread: spreads[openIndex - 1],
          };

  const staticRightDesc: BookPageDescriptor | null = activeLeafDesc
    ? activeLeafDesc.underRight
    : openIndex === 0
      ? {
          key: "page-cover",
          pageIndex: 0,
          spreadIndex: 0,
          kind: "cover",
          density: "hard",
        }
      : openIndex > totalSpreads
        ? null
        : {
            key: `page-${spreads[openIndex - 1].id}-right`,
            pageIndex: (openIndex - 1) * 2 + 2,
            spreadIndex: openIndex,
            kind: "spread-right",
            density: openIndex === totalSpreads ? "hard" : "soft",
            coverBoardRim: openIndex === totalSpreads,
            spread: spreads[openIndex - 1],
          };

  const maxStep = Math.max(1, totalSpreads + 1);
  const leftStackRatio = isClosed ? 0 : visualIndex / maxStep;
  const rightStackRatio = isBackCover ? 0 : isClosed ? 0.45 : 1 - visualIndex / maxStep;
  const currentMobilePage = mobilePages[mobilePageIndex];

  return (
    <div
      ref={(node) => {
        bookRootRef.current = node;
        registerBookRoot(node);
      }}
      data-leather={leather}
      role="region"
      aria-roledescription="book"
      aria-label="Mohit Fegade Legacy Passport"
      tabIndex={-1}
      className="h-full w-full outline-none"
    >
      <BookKeys bookRootRef={bookRootRef} />

      <Stage reducedMotion={reducedMotion}>
        {/* Mobile (<768px): Single-page horizontal swipe carousel */}
        <div className="relative z-[30] mx-auto w-[92%] pt-[calc(var(--nav-height,62px)+8px)] md:hidden">
          <EdgeTabs mode="mobile" />

          <div
            ref={carouselRef}
            onScroll={() => {
              preloadPageSoundOnGesture();
              const container = carouselRef.current;
              if (!container || container.clientWidth <= 0) return;
              const idx = Math.round(
                container.scrollLeft / container.clientWidth,
              );
              if (idx !== mobilePageIndex) {
                setMobilePageIndex(idx);
              }
            }}
            aria-label="Passport pages carousel"
            className="passport-contact-shadow flex snap-x snap-mandatory overflow-x-auto rounded-[24px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {mobilePages.map((page, idx) => (
              <div
                key={page.key}
                className="w-full shrink-0 snap-center px-0.5"
                aria-hidden={idx !== mobilePageIndex || undefined}
              >
                <div className="aspect-[5/7] w-full">
                  <PaperPage
                    side={page.side}
                    theme={page.pageSide.theme}
                    pageNumber={page.pageNumber}
                    totalPages={totalContentPages}
                    isLastPage={page.isLastPage}
                    coverBoardRim={page.coverBoardRim}
                  >
                    {page.pageSide.node}
                  </PaperPage>
                </div>
              </div>
            ))}
          </div>

          {currentMobilePage?.spreadId === "youtube" ? (
            <div className="mt-3">
              <SideCard uploadDays={youtubeUploadDays} year={2026} />
            </div>
          ) : null}

          <div className="mt-3 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => {
                preloadPageSoundOnGesture();
                setMobilePageIndex(mobilePageIndex - 1);
              }}
              disabled={mobilePageIndex <= 0}
              aria-label="Previous passport page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#14110F]/80 text-[#FFFDF8] disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="rounded-full bg-[#14110F]/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#FFFDF8] tabular-nums">
              {currentMobilePage?.label ?? "Passport"} ·{" "}
              {String(mobilePageIndex + 1).padStart(2, "0")}/
              {String(mobilePages.length).padStart(2, "0")}
            </p>

            <button
              type="button"
              onClick={() => {
                preloadPageSoundOnGesture();
                setMobilePageIndex(mobilePageIndex + 1);
              }}
              disabled={mobilePageIndex >= mobilePages.length - 1}
              aria-label="Next passport page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#14110F]/80 text-[#FFFDF8] disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Desktop & Tablet (>=768px): Centered Stage Book + Custom Sliced 3D Engine */}
        <div className="hidden h-full w-full md:block">
          <div
            className="absolute z-[15] flex items-center justify-center overflow-visible transition-transform duration-700 ease-[cubic-bezier(.45,0,.2,1)]"
            style={{
              left: `${BOOK_ANCHOR.centerXPct}%`,
              top: `${BOOK_ANCHOR.centerYPct}%`,
              transform: isYoutubeDesktop
                ? `translate(calc(-50% - ${c(1.9)}), -50%) scale(0.92)`
                : "translate(-50%, -50%)",
            }}
          >
            {/* Dynamic cast shadow, spine crease & page stack thickness */}
            <BookLighting
              isSingleCover={isSingleCover}
              leftStackRatio={leftStackRatio}
              rightStackRatio={rightStackRatio}
              isTurnActive={Boolean(activeLeafState)}
            />

            {/* Under-book ornaments (top postcard + closed cover peeking stickers) */}
            <div className="pointer-events-none absolute inset-0 z-[10] flex items-center justify-center">
              <OrnamentLayer
                placement="under"
                openIndex={visualIndex}
                totalSpreads={totalSpreads}
                activeSpreadId={activeSpreadId}
                isTurning={isTurning}
                youtubeUploadDays={youtubeUploadDays}
                onGoToAbout={() => {
                  preloadPageSoundOnGesture();
                  goTo(1);
                }}
              />
            </div>

            {reducedMotion ? (
              /* Reduced motion: clean 200ms cross-fade without 3D leaf curls */
              <div
                key={openIndex}
                style={{
                  width: isSingleCover
                    ? c(CLOSED_BOOK_C.width)
                    : c(OPEN_SPREAD_C.spreadWidth),
                  height: isSingleCover
                    ? c(CLOSED_BOOK_C.height)
                    : c(OPEN_SPREAD_C.pageHeight),
                  animation: `passport-reduced-fade ${REDUCED_MOTION_FADE_MS}ms ease both`,
                }}
                className="relative z-[15]"
              >
                {openIndex === 0 ? (
                  <Cover
                    onOpen={() => {
                      preloadPageSoundOnGesture();
                      playPageTurnSound({ isCover: true });
                      goTo(1);
                    }}
                  />
                ) : openIndex > totalSpreads ? (
                  <BackCover
                    onClose={() => {
                      preloadPageSoundOnGesture();
                      playPageTurnSound({ isCover: true });
                      goTo(0);
                    }}
                  />
                ) : activeSpread ? (
                  <div className="grid h-full w-full grid-cols-2">
                    <PaperPage
                      side="left"
                      theme={activeSpread.left.theme}
                      pageNumber={(openIndex - 1) * 2 + 1}
                      totalPages={totalContentPages}
                      isLastPage={false}
                      coverBoardRim={openIndex === 1}
                    >
                      {activeSpread.left.node}
                    </PaperPage>
                    <PaperPage
                      side="right"
                      theme={activeSpread.right.theme}
                      pageNumber={(openIndex - 1) * 2 + 2}
                      totalPages={totalContentPages}
                      isLastPage={openIndex === totalSpreads}
                      coverBoardRim={openIndex === totalSpreads}
                    >
                      {activeSpread.right.node}
                    </PaperPage>
                  </div>
                ) : null}
              </div>
            ) : (
              /* Full 3D Sliced-Bend Book Shell (`overflow: visible` so leaf never clips!) */
              <div
                ref={bookShellRef}
                {...handlers}
                style={{
                  width: c(OPEN_SPREAD_C.spreadWidth),
                  height: c(OPEN_SPREAD_C.pageHeight),
                  transformOrigin: "center center",
                  transform: desktopShiftTransform,
                  transition: `transform ${TURN.DURATION_MS}ms ${TURN_EASING}`,
                }}
                className={`passport-book-shell relative z-[15] overflow-visible touch-pan-y select-none ${
                  isDraggingUI
                    ? "cursor-grabbing"
                    : hoverCorner
                      ? "cursor-grab"
                      : ""
                }`.trim()}
              >
                {/* Static Left Page */}
                <div
                  data-page-slot="left"
                  style={{ borderRadius: `${TURN.CORNER_R}px 2px 2px ${TURN.CORNER_R}px` }}
                  className={`absolute inset-y-0 left-0 w-1/2 overflow-hidden ${
                    openIndex > 0 && !activeLeafState ? "cursor-pointer" : ""
                  }`}
                >
                  {renderDescriptorNode(staticLeftDesc, totalContentPages)}
                </div>

                {/* Static Right Page */}
                <div
                  data-page-slot="right"
                  style={{ borderRadius: `2px ${TURN.CORNER_R}px ${TURN.CORNER_R}px 2px` }}
                  className={`absolute inset-y-0 right-0 w-1/2 overflow-hidden ${
                    openIndex <= totalSpreads && !activeLeafState ? "cursor-pointer" : ""
                  }`}
                >
                  {renderDescriptorNode(staticRightDesc, totalContentPages)}
                </div>

                {/* Lightweight corner peel affordance on hover near outer 14% corners */}
                {hoverCorner && !activeLeafState ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute z-[26] transition-transform duration-150"
                    style={{
                      width: "42px",
                      height: "42px",
                      left: hoverCorner.side === "left" ? "0px" : undefined,
                      right: hoverCorner.side === "right" ? "0px" : undefined,
                      top: hoverCorner.edge === "top" ? "0px" : undefined,
                      bottom: hoverCorner.edge === "bottom" ? "0px" : undefined,
                      background:
                        hoverCorner.side === "right"
                          ? "linear-gradient(225deg, rgba(250,247,242,0.95) 0%, rgba(215,205,190,0.8) 48%, rgba(0,0,0,0) 52%)"
                          : "linear-gradient(135deg, rgba(250,247,242,0.95) 0%, rgba(215,205,190,0.8) 48%, rgba(0,0,0,0) 52%)",
                      boxShadow: "0 4px 10px rgba(0,0,0,0.18)",
                      borderRadius: "6px",
                    }}
                  />
                ) : null}

                {/* 28-slice 3D TurningLeaf (clones mounted only while active, destroyed on land) */}
                <TurningLeaf ref={leafRef} />

                {/* Pristine non-interactive staging containers for leafFront & leafBack during turns */}
                {activeLeafDesc ? (
                  <div
                    key={`stage-${activeLeafState?.leafIndex ?? "idle"}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 -left-[99999px] h-full w-1/2 opacity-0"
                  >
                    <div ref={cloneFrontRef} className="absolute inset-0">
                      {renderDescriptorNode(activeLeafDesc.front, totalContentPages)}
                    </div>
                    <div ref={cloneBackRef} className="absolute inset-0">
                      {renderDescriptorNode(activeLeafDesc.back, totalContentPages)}
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Over-book Floating OrnamentLayer */}
            <div className="pointer-events-none absolute inset-0 z-[24] flex items-center justify-center">
              <OrnamentLayer
                placement="over"
                openIndex={visualIndex}
                totalSpreads={totalSpreads}
                activeSpreadId={activeSpreadId}
                isTurning={isTurning}
                youtubeUploadDays={youtubeUploadDays}
                onGoToAbout={() => {
                  preloadPageSoundOnGesture();
                  goTo(1);
                }}
              />
            </div>
          </div>

          <ChevronButtons
            openIndex={openIndex}
            maxOpenIndex={maxOpenIndex}
            isTurning={false}
            onPrev={() => {
              preloadPageSoundOnGesture();
              prev();
            }}
            onNext={() => {
              preloadPageSoundOnGesture();
              next();
            }}
          />
          <SoundToggle />
          <OpenHint visible={openIndex === 0 && !hasInteracted} />
        </div>

        <ChapterPill
          openIndex={openIndex}
          totalSpreads={totalSpreads}
          activeSpread={activeSpread}
        />
      </Stage>
    </div>
  );
}

export function FlipBook({
  spreads,
  youtubeUploadDays = [],
  initialOpenIndex = 0,
  leather = "navy",
  className = "",
}: FlipBookProps) {
  if (spreads.length === 0) return null;

  return (
    <BookProvider spreads={spreads} initialOpenIndex={initialOpenIndex}>
      <div className={`h-full w-full ${className}`.trim()}>
        <FlipBookStage youtubeUploadDays={youtubeUploadDays} leather={leather} />
      </div>
    </BookProvider>
  );
}

export default FlipBook;
