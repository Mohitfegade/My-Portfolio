"use client";

import {
  isValidElement,
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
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
import { useLeafGestures, type CornerHoverState } from "@/components/book/useLeafGestures";
import { SideCard, type UploadDayPoint } from "@/components/book/art/SideCard";
import Stage from "@/components/story/scene/Stage";
import { StampsStagingProvider } from "@/components/story/useStamps";
import {
  createBookFrameLoop,
  type BookFrameLoop,
  type FrameLoopState,
} from "@/lib/book/frameLoop";
import {
  playPageTurnSound,
  preloadPageSoundOnGesture,
} from "@/lib/book/pageSound";
import {
  getQualityConfig,
  onTurnPerfSample,
  type QualityConfig,
  type QualityLevel,
} from "@/lib/book/quality";
import type { Dir } from "@/lib/book/turnMath";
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
import type { PageSide, Spread } from "@/lib/story/types";
import "./book.css";

export interface FlipBookProps {
  spreads: Spread[];
  youtubeUploadDays?: UploadDayPoint[];
  initialOpenIndex?: number;
  leather?: "navy" | "ink";
  className?: string;
}

const LEFT_SLOT_STYLE: CSSProperties = {
  borderRadius: `${TURN.CORNER_R}px 2px 2px ${TURN.CORNER_R}px`,
};

const RIGHT_SLOT_STYLE: CSSProperties = {
  borderRadius: `2px ${TURN.CORNER_R}px ${TURN.CORNER_R}px 2px`,
};

const PEEL_INITIAL_STYLE: CSSProperties = {
  display: "none",
  width: "42px",
  height: "42px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.18)",
  borderRadius: "6px",
};

const DEFAULT_SHIFT_TRANSFORM = "translate3d(0, 0, 0) scale(1)";
const CLOSED_SHIFT_TRANSFORM = "scale(0.96783, 0.957) translate3d(-25%, 0, 0)";
const BACK_SHIFT_TRANSFORM = "scale(0.96783, 0.957) translate3d(25%, 0, 0)";

const RIGHT_PEEL_BG =
  "linear-gradient(225deg, rgba(250,247,242,0.95) 0%, rgba(215,205,190,0.8) 48%, rgba(0,0,0,0) 52%)";
const LEFT_PEEL_BG =
  "linear-gradient(135deg, rgba(250,247,242,0.95) 0%, rgba(215,205,190,0.8) 48%, rgba(0,0,0,0) 52%)";

let nextSpreadsVersion = 1;
const spreadsVersionMap = new WeakMap<readonly Spread[], number>();

function getSpreadsVersion(spreads: readonly Spread[]): number {
  let version = spreadsVersionMap.get(spreads);
  if (version === undefined) {
    version = nextSpreadsVersion++;
    spreadsVersionMap.set(spreads, version);
  }
  return version;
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

interface MemoPageDescriptorProps {
  desc: BookPageDescriptor | null;
  totalContentPages: number;
  contentVersion: number;
}

const MemoPageDescriptor = memo(
  function MemoPageDescriptorInner({
    desc,
    totalContentPages,
  }: MemoPageDescriptorProps) {
    return renderDescriptorNode(desc, totalContentPages);
  },
  (prev, next) =>
    prev.desc?.key === next.desc?.key &&
    prev.desc?.pageIndex === next.desc?.pageIndex &&
    prev.desc?.kind === next.desc?.kind &&
    prev.totalContentPages === next.totalContentPages &&
    prev.contentVersion === next.contentVersion,
);

interface MemoMobilePageProps {
  pageId: string;
  contentVersion: number;
  side: "left" | "right";
  pageSide: PageSide;
  pageNumber: number;
  totalContentPages: number;
  isLastPage: boolean;
  coverBoardRim: boolean;
  hidden: boolean;
}

const MemoMobilePage = memo(
  function MemoMobilePageInner({
    side,
    pageSide,
    pageNumber,
    totalContentPages,
    isLastPage,
    coverBoardRim,
    hidden,
  }: MemoMobilePageProps) {
    return (
      <div
        className="w-full shrink-0 snap-center px-0.5"
        aria-hidden={hidden || undefined}
      >
        <div className="aspect-[5/7] w-full">
          <PaperPage
            side={side}
            theme={pageSide.theme}
            pageNumber={pageNumber}
            totalPages={totalContentPages}
            isLastPage={isLastPage}
            coverBoardRim={coverBoardRim}
          >
            {pageSide.node}
          </PaperPage>
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.pageId === next.pageId &&
    prev.contentVersion === next.contentVersion &&
    prev.side === next.side &&
    prev.pageNumber === next.pageNumber &&
    prev.totalContentPages === next.totalContentPages &&
    prev.isLastPage === next.isLastPage &&
    prev.coverBoardRim === next.coverBoardRim &&
    prev.hidden === next.hidden,
);

const IMAGE_URL_PROP_KEYS = [
  "coverSrc",
  "thumbnailUrl",
  "avatarUrl",
  "portraitSrc",
  "src",
] as const;

const ARRAY_WALK_KEYS = [
  "items",
  "stories",
  "videos",
  "podcasts",
  "music",
  "comedy",
  "books",
] as const;

function collectImageUrlsFromValue(
  value: unknown,
  out: Set<string>,
  depth: number,
): void {
  if (!value || depth > 4) return;
  if (typeof value === "string") {
    if (
      (value.startsWith("/") || value.startsWith("http")) &&
      !value.startsWith("data:")
    ) {
      out.add(value);
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length && i < 12; i++) {
      collectImageUrlsFromValue(value[i], out, depth + 1);
    }
    return;
  }

  if (isValidElement(value)) {
    const props = value.props as Record<string, unknown> | null | undefined;
    if (!props) return;
    for (const key of IMAGE_URL_PROP_KEYS) {
      if (typeof props[key] === "string") {
        collectImageUrlsFromValue(props[key], out, depth + 1);
      }
    }
    for (const key of ARRAY_WALK_KEYS) {
      if (props[key]) {
        collectImageUrlsFromValue(props[key], out, depth + 1);
      }
    }
    if (props.children) {
      collectImageUrlsFromValue(props.children, out, depth + 1);
    }
    return;
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const key of IMAGE_URL_PROP_KEYS) {
      if (typeof obj[key] === "string") {
        collectImageUrlsFromValue(obj[key], out, depth + 1);
      }
    }
  }
}

function collectSpreadImageUrls(spread: Spread): string[] {
  const out = new Set<string>();
  collectImageUrlsFromValue(spread.left.node, out, 0);
  collectImageUrlsFromValue(spread.right.node, out, 0);
  collectImageUrlsFromValue(spread.sideNode, out, 0);
  return Array.from(out);
}

function scheduleIdleWork(cb: () => void, timeoutMs = 400): () => void {
  if (typeof window === "undefined") return () => {};
  const win = window as Window & {
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout?: number },
    ) => number;
    cancelIdleCallback?: (handle: number) => void;
  };
  if (typeof win.requestIdleCallback === "function") {
    const id = win.requestIdleCallback(cb, { timeout: timeoutMs });
    return () => {
      win.cancelIdleCallback?.(id);
    };
  }
  const timer = window.setTimeout(cb, 120);
  return () => {
    window.clearTimeout(timer);
  };
}

function makeLeafCacheKey(
  contentVersion: number,
  leafIndex: number,
  pageW: number,
  pageH: number,
  qualityLevel: QualityLevel,
): string {
  return `v${contentVersion}:L${leafIndex}:${Math.round(pageW)}x${Math.round(pageH)}:${qualityLevel}`;
}

interface TurnLoopState extends FrameLoopState {
  leafIndex: number;
  dir: Dir;
  fromOpen: number;
  toOpen: number;
  pageW: number;
  pageH: number;
  isUserInitiated: boolean;
  isTabChain: boolean;
  density: "soft" | "hard";
  corner: { rotZDeg: number; extraBendDeg: number; sagSign: number };
  soundHandle: { cancel: () => void } | null;
  hasPlayedSound: boolean;
  quality: QualityConfig;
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
  triggerTs: number;
}

interface ActiveLeafVisualState {
  leafIndex: number;
  dir: Dir;
  visualTarget: number;
  needsStaging: boolean;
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

  const contentVersion = getSpreadsVersion(spreads);
  const bookRootRef = useRef<HTMLDivElement | null>(null);
  const bookShellRef = useRef<HTMLDivElement | null>(null);
  const lightingRef = useRef<HTMLDivElement | null>(null);
  const cornerPeelRef = useRef<HTMLDivElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<TurningLeafHandle | null>(null);
  const cloneFrontRef = useRef<HTMLDivElement | null>(null);
  const cloneBackRef = useRef<HTMLDivElement | null>(null);
  const prebuildFrontRef = useRef<HTMLDivElement | null>(null);
  const prebuildBackRef = useRef<HTMLDivElement | null>(null);

  const totalContentPages = totalSpreads * 2;
  const maxOpenIndex = totalSpreads + 1;

  // Visual active leaf rendered only once TurningLeaf is mounted & painted
  const [activeLeafState, setActiveLeafState] =
    useState<ActiveLeafVisualState | null>(null);
  const [stagingLeafIndex, setStagingLeafIndex] = useState<number | null>(null);
  const [prebuildLeafIndex, setPrebuildLeafIndex] = useState<number | null>(
    null,
  );
  const [qualityLevel, setQualityLevel] = useState<QualityLevel>("HIGH");
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setQualityLevel(getQualityConfig().level);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const frameLoopRef = useRef<BookFrameLoop<TurnLoopState> | null>(null);
  const pendingDragRef = useRef<PendingDragState | null>(null);
  const pendingSettledDestroyRef = useRef<boolean>(false);
  const queuedTargetRef = useRef<number | null>(null);
  const prevMobilePageRef = useRef<number>(mobilePageIndex);
  const stagingReadyResolversRef = useRef<Array<() => void>>([]);
  const prebuiltKeysRef = useRef<string[]>([]);
  const prefetchedImagesRef = useRef<Set<string>>(new Set());
  const idleCleanupRef = useRef<(() => void) | null>(null);
  const prebuildLeafIndexRef = useRef<number | null>(null);
  useEffect(() => {
    prebuildLeafIndexRef.current = prebuildLeafIndex;
  }, [prebuildLeafIndex]);
  const shellSizeRef = useRef<{ pageW: number; pageH: number }>({
    pageW: 0,
    pageH: 0,
  });

  const cancelIdleTasks = useCallback(() => {
    if (idleCleanupRef.current) {
      idleCleanupRef.current();
      idleCleanupRef.current = null;
    }
  }, []);

  const invalidatePrebuildCache = useCallback(() => {
    prebuiltKeysRef.current = [];
    leafRef.current?.invalidateCache();
  }, []);

  useLayoutEffect(() => {
    if (
      stagingLeafIndex !== null &&
      cloneFrontRef.current &&
      cloneBackRef.current &&
      stagingReadyResolversRef.current.length > 0
    ) {
      const resolvers = stagingReadyResolversRef.current;
      stagingReadyResolversRef.current = [];
      for (const resolve of resolvers) resolve();
    }
    if (activeLeafState && frameLoopRef.current?.isActive()) {
      frameLoopRef.current.markDirty();
    }
  }, [stagingLeafIndex, activeLeafState]);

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

  const applyFrameToDom = useCallback((state: TurnLoopState) => {
    const leaf = leafRef.current;
    if (!leaf) return;

    const metrics = leaf.applyFrame(
      state.p,
      state.dir,
      state.pageW,
      state.pageH,
      state.density,
      state.corner,
      {
        perSliceShade: state.quality.perSliceShade,
        specularEnabled: state.quality.specularEnabled,
        rigidLeaf: state.quality.rigidLeaf,
      },
    );

    const lightingEl = lightingRef.current;
    if (lightingEl) {
      const totalShadowW =
        metrics.shadowW + (state.quality.softCastShadow ? 48 : 0);
      lightingEl.style.setProperty("--edge-x", `${metrics.edgeX.toFixed(1)}px`);
      lightingEl.style.setProperty(
        "--shadow-sx",
        `${(totalShadowW / 240).toFixed(4)}`,
      );
      lightingEl.style.setProperty("--shadow-o", `${metrics.shadowO.toFixed(3)}`);
      lightingEl.style.setProperty("--crease-o", `${metrics.creaseO.toFixed(3)}`);
    }
  }, []);

  const resetLightingVars = useCallback(() => {
    const lightingEl = lightingRef.current;
    if (lightingEl) {
      lightingEl.style.setProperty("--shadow-o", "0");
      lightingEl.style.setProperty("--crease-o", "0.3");
    }
  }, []);

  // Destroy settled TurningLeaf synchronously ONLY AFTER React has committed the new openIndex static pages
  useLayoutEffect(() => {
    if (
      pendingSettledDestroyRef.current &&
      activeLeafState === null &&
      !frameLoopRef.current?.isActive()
    ) {
      pendingSettledDestroyRef.current = false;
      leafRef.current?.destroy();
      resetLightingVars();
    }
  }, [openIndex, activeLeafState, resetLightingVars]);

  const getFrameLoop = useCallback((): BookFrameLoop<TurnLoopState> => {
    if (frameLoopRef.current) return frameLoopRef.current;

    const loop = createBookFrameLoop<TurnLoopState>({
      applyFrame: (state) => {
        applyFrameToDom(state);
      },
      onSettle: (state, summary) => {
        const nextLevel = onTurnPerfSample(summary);
        setTurningActive(false);
        pendingSettledDestroyRef.current = true;

        const destOpen = state.targetP === 1 ? state.toOpen : state.fromOpen;
        setActiveLeafState(null);
        commitSettledIndex(destOpen);
        startTransition(() => {
          setQualityLevel((prevLevel) => {
            if (prevLevel !== nextLevel) {
              invalidatePrebuildCache();
            }
            return nextLevel;
          });
        });

        const queued = queuedTargetRef.current;
        queuedTargetRef.current = null;
        if (queued !== null && queued !== destOpen) {
          window.requestAnimationFrame(() => {
            goTo(queued);
          });
        }
      },
      onCancel: (_state, summary) => {
        onTurnPerfSample(summary);
      },
    });

    frameLoopRef.current = loop;
    return loop;
  }, [
    applyFrameToDom,
    commitSettledIndex,
    goTo,
    invalidatePrebuildCache,
    setTurningActive,
  ]);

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
        triggerTs?: number;
      },
    ) => {
      cancelIdleTasks();
      pendingSettledDestroyRef.current = false;
      if (prebuildLeafIndexRef.current !== null) {
        setPrebuildLeafIndex(null);
      }

      const dir: Dir = toOpen > fromOpen ? 1 : -1;
      const leafIndex = dir === 1 ? fromOpen : toOpen;
      const density: "soft" | "hard" =
        leafIndex === 0 || leafIndex === totalSpreads ? "hard" : "soft";
      const quality = getQualityConfig();
      const triggerTs = opts.triggerTs ?? performance.now();

      setTurningActive(true, toOpen);

      const shell = bookShellRef.current;
      const leaf = leafRef.current;
      if (!shell || !leaf) {
        commitSettledIndex(toOpen);
        return;
      }

      const pageW = shell.offsetWidth / 2 || 440;
      const pageH = shell.offsetHeight || 620;
      const cacheKey = makeLeafCacheKey(
        contentVersion,
        leafIndex,
        pageW,
        pageH,
        quality.level,
      );

      const usedCache = leaf.activateCachedLeaf(cacheKey);
      if (usedCache) {
        prebuiltKeysRef.current = prebuiltKeysRef.current.filter(
          (k) => k !== cacheKey,
        );
      } else {
        setStagingLeafIndex(leafIndex);
        await waitForStagingCommit();
        const frontEl = cloneFrontRef.current;
        const backEl = cloneBackRef.current;
        if (!frontEl || !backEl) {
          setStagingLeafIndex(null);
          commitSettledIndex(toOpen);
          return;
        }
        await leaf.mountClones(frontEl, backEl, pageW, pageH, density, {
          sliceCount: quality.sliceCount,
          perSliceShade: quality.perSliceShade,
          specularEnabled: quality.specularEnabled,
          rigidLeaf: quality.rigidLeaf,
        });
      }

      let soundHandle: { cancel: () => void } | null = null;
      if (opts.isUserInitiated) {
        soundHandle = playPageTurnSound({
          speed: opts.isTabChain ? 0.85 : 0.5,
          isCover: density === "hard",
          isTabChain: opts.isTabChain,
        });
      }

      const initialP = opts.initialP ?? 0;
      const turnState: TurnLoopState = {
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
        quality,
      };

      applyFrameToDom(turnState);
      if (!usedCache) {
        setStagingLeafIndex(null);
      }
      setActiveLeafState({
        leafIndex,
        dir,
        visualTarget: toOpen,
        needsStaging: false,
      });
      getFrameLoop().start(turnState, triggerTs);
    },
    [
      applyFrameToDom,
      cancelIdleTasks,
      commitSettledIndex,
      contentVersion,
      getFrameLoop,
      setTurningActive,
      totalSpreads,
      waitForStagingCommit,
    ],
  );

  // Register turn executor for controller (`goTo`, `EdgeTabs`, `ChevronButtons`, `BookKeys`, `autoOpen`)
  useEffect(() => {
    const executeTurn = (req: TurnRequest) => {
      const target = req.toOpenIndex;
      const loop = frameLoopRef.current;
      const currentRt = loop?.isActive() ? loop.getState() : null;

      // Interrupt rule: accelerate active turn smoothly, queue at most 1 next target
      if (loop && currentRt) {
        queuedTargetRef.current = target;
        if (currentRt.mode === "auto") {
          const remaining = Math.abs(currentRt.targetP - currentRt.p);
          loop.transitionTo({
            mode: "auto",
            fromP: currentRt.p,
            startTime: performance.now(),
            durationMs: Math.max(
              TURN.DURATION_MIN,
              Math.round(remaining * 380),
            ),
          });
        }
        return;
      }

      const curOpen = req.fromOpenIndex ?? openIndex;
      const delta = target - curOpen;
      if (delta === 0) return;

      const absDelta = Math.abs(delta);
      const dir: Dir = delta > 0 ? 1 : -1;
      const triggerTs = performance.now();

      if (absDelta === 1) {
        void startSingleTurn(curOpen, target, {
          isUserInitiated: req.isUserInitiated,
          isTabChain: false,
          durationMs: TURN.DURATION_MS,
          triggerTs,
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
        triggerTs,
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

  // Invalidate prebuild cache on spreads/contentVersion change
  useEffect(() => {
    invalidatePrebuildCache();
  }, [contentVersion, invalidatePrebuildCache]);

  // Invalidate prebuild cache on book shell resize
  useEffect(() => {
    const shell = bookShellRef.current;
    if (!shell || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width / 2);
        const h = Math.round(entry.contentRect.height);
        if (
          w > 0 &&
          h > 0 &&
          (shellSizeRef.current.pageW !== w || shellSizeRef.current.pageH !== h)
        ) {
          shellSizeRef.current = { pageW: w, pageH: h };
          invalidatePrebuildCache();
        }
      }
    });

    observer.observe(shell);
    return () => observer.disconnect();
  }, [invalidatePrebuildCache]);

  // Cleanup frameLoop & leaf on unmount
  useEffect(() => {
    const leaf = leafRef.current;
    return () => {
      cancelIdleTasks();
      frameLoopRef.current?.stop("cancel");
      leaf?.destroy();
      leaf?.invalidateCache();
    };
  }, [cancelIdleTasks]);

  // Idle pre-build NEXT & PREV turning leaves + lazy prefetch of next 2 spreads' thumbnails after landing
  useEffect(() => {
    if (
      isMobile ||
      reducedMotion ||
      activeLeafState !== null ||
      frameLoopRef.current?.isActive() ||
      pendingDragRef.current !== null ||
      (!hasInteracted && openIndex === 0)
    ) {
      return;
    }

    const cancel = scheduleIdleWork(() => {
      if (
        frameLoopRef.current?.isActive() ||
        pendingDragRef.current !== null
      ) {
        return;
      }

      const shell = bookShellRef.current;
      const pageW = shell?.offsetWidth ? shell.offsetWidth / 2 : 440;
      const pageH = shell?.offsetHeight || 620;
      const quality = getQualityConfig();

      const candidateLeaves: number[] = [];
      if (openIndex <= totalSpreads) candidateLeaves.push(openIndex);
      if (openIndex > 0) candidateLeaves.push(openIndex - 1);

      let targetLeafToBuild: number | null = null;
      for (const leafIdx of candidateLeaves) {
        const key = makeLeafCacheKey(
          contentVersion,
          leafIdx,
          pageW,
          pageH,
          quality.level,
        );
        if (!prebuiltKeysRef.current.includes(key)) {
          targetLeafToBuild = leafIdx;
          break;
        }
      }

      if (targetLeafToBuild !== null) {
        startTransition(() => {
          setPrebuildLeafIndex(targetLeafToBuild);
        });
      }

      // Lazy prefetch thumbnails of next 2 spreads after landing (idle, never during a turn)
      if (typeof Image !== "undefined") {
        const nextTwo = spreads.slice(openIndex, openIndex + 2);
        for (const sp of nextTwo) {
          const urls = collectSpreadImageUrls(sp);
          for (const url of urls) {
            if (prefetchedImagesRef.current.has(url)) continue;
            prefetchedImagesRef.current.add(url);
            const img = new Image();
            img.decoding = "async";
            img.src = url;
          }
        }
      }
    }, 400);

    idleCleanupRef.current = cancel;
    return () => {
      cancel();
      if (idleCleanupRef.current === cancel) {
        idleCleanupRef.current = null;
      }
    };
  }, [
    activeLeafState,
    contentVersion,
    hasInteracted,
    isMobile,
    openIndex,
    reducedMotion,
    spreads,
    totalSpreads,
  ]);

  // Execute TurningLeaf.prebuildLeaf when offscreen staging for `prebuildLeafIndex` commits
  useEffect(() => {
    if (
      prebuildLeafIndex === null ||
      isMobile ||
      reducedMotion ||
      activeLeafState !== null ||
      frameLoopRef.current?.isActive() ||
      pendingDragRef.current !== null
    ) {
      return;
    }

    const shell = bookShellRef.current;
    const leaf = leafRef.current;
    const frontEl = prebuildFrontRef.current;
    const backEl = prebuildBackRef.current;
    if (!shell || !leaf || !frontEl || !backEl) return;

    let cancelled = false;
    const pageW = shell.offsetWidth / 2 || 440;
    const pageH = shell.offsetHeight || 620;
    const density: "soft" | "hard" =
      prebuildLeafIndex === 0 || prebuildLeafIndex === totalSpreads
        ? "hard"
        : "soft";
    const quality = getQualityConfig();
    const cacheKey = makeLeafCacheKey(
      contentVersion,
      prebuildLeafIndex,
      pageW,
      pageH,
      quality.level,
    );

    void leaf
      .prebuildLeaf(
        cacheKey,
        frontEl,
        backEl,
        pageW,
        pageH,
        density,
        quality.sliceCount,
        {
          sliceCount: quality.sliceCount,
          perSliceShade: quality.perSliceShade,
          specularEnabled: quality.specularEnabled,
          rigidLeaf: quality.rigidLeaf,
        },
      )
      .then(() => {
        if (cancelled) return;
        const nextKeys = prebuiltKeysRef.current.filter((k) => k !== cacheKey);
        nextKeys.push(cacheKey);
        while (nextKeys.length > 2) {
          nextKeys.shift();
        }
        prebuiltKeysRef.current = nextKeys;

        if (
          frameLoopRef.current?.isActive() ||
          pendingDragRef.current !== null
        ) {
          startTransition(() => setPrebuildLeafIndex(null));
          return;
        }

        // Check if second neighbor (PREV or NEXT) still needs prebuilding
        const candidateLeaves: number[] = [];
        if (openIndex <= totalSpreads) candidateLeaves.push(openIndex);
        if (openIndex > 0) candidateLeaves.push(openIndex - 1);

        const nextCandidate = candidateLeaves.find((idx) => {
          const k = makeLeafCacheKey(
            contentVersion,
            idx,
            pageW,
            pageH,
            quality.level,
          );
          return !nextKeys.includes(k);
        });

        startTransition(() => {
          setPrebuildLeafIndex(nextCandidate ?? null);
        });
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeLeafState,
    contentVersion,
    isMobile,
    openIndex,
    prebuildLeafIndex,
    reducedMotion,
    totalSpreads,
  ]);

  const handleBeginDrag = useCallback(
    async (
      leafIndex: number,
      dir: Dir,
      initialP: number,
      corner: { rotZDeg: number; extraBendDeg: number; sagSign: number },
    ) => {
      preloadPageSoundOnGesture();
      cancelIdleTasks();
      if (prebuildLeafIndexRef.current !== null) {
        setPrebuildLeafIndex(null);
      }

      const triggerTs = performance.now();
      const loop = getFrameLoop();
      const existing = loop.isActive() ? loop.getState() : null;
      const fromOpen = dir === 1 ? leafIndex : leafIndex + 1;
      const toOpen = dir === 1 ? leafIndex + 1 : leafIndex;

      if (
        existing &&
        existing.leafIndex === leafIndex &&
        existing.dir === dir
      ) {
        pendingDragRef.current = null;
        loop.transitionTo({
          mode: "drag",
          p: initialP,
          corner,
        });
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
        triggerTs,
      };
      pendingDragRef.current = pending;

      setTurningActive(true, toOpen);

      const shell = bookShellRef.current;
      const leaf = leafRef.current;
      if (!shell || !leaf) {
        pendingDragRef.current = null;
        setTurningActive(false);
        return;
      }

      const pageW = shell.offsetWidth / 2 || 440;
      const pageH = shell.offsetHeight || 620;
      const density: "soft" | "hard" =
        leafIndex === 0 || leafIndex === totalSpreads ? "hard" : "soft";
      const quality = getQualityConfig();
      const cacheKey = makeLeafCacheKey(
        contentVersion,
        leafIndex,
        pageW,
        pageH,
        quality.level,
      );

      pendingSettledDestroyRef.current = false;
      const usedCache = leaf.activateCachedLeaf(cacheKey);
      if (usedCache) {
        prebuiltKeysRef.current = prebuiltKeysRef.current.filter(
          (k) => k !== cacheKey,
        );
      } else {
        setStagingLeafIndex(leafIndex);
        await waitForStagingCommit();
        const frontEl = cloneFrontRef.current;
        const backEl = cloneBackRef.current;
        if (!frontEl || !backEl) {
          setStagingLeafIndex(null);
          pendingDragRef.current = null;
          setTurningActive(false);
          return;
        }
        await leaf.mountClones(frontEl, backEl, pageW, pageH, density, {
          sliceCount: quality.sliceCount,
          perSliceShade: quality.perSliceShade,
          specularEnabled: quality.specularEnabled,
          rigidLeaf: quality.rigidLeaf,
        });
      }

      const latest = pendingDragRef.current;
      pendingDragRef.current = null;
      if (!latest || latest.leafIndex !== leafIndex || latest.dir !== dir) {
        setStagingLeafIndex(null);
        leaf.destroy();
        setTurningActive(false);
        return;
      }

      const dragState: TurnLoopState = {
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
        quality,
      };

      applyFrameToDom(dragState);
      if (!usedCache) {
        setStagingLeafIndex(null);
      }
      setActiveLeafState({
        leafIndex,
        dir,
        visualTarget: toOpen,
        needsStaging: false,
      });
      loop.start(dragState, latest.triggerTs);

      if (latest.ended) {
        const commit = dragState.p > TURN.COMMIT_P || dragState.v > TURN.FLICK_V;
        if (!commit) {
          setTurningActive(true, dragState.fromOpen);
        }
        if (commit && !dragState.hasPlayedSound) {
          dragState.hasPlayedSound = true;
          dragState.soundHandle = playPageTurnSound({
            speed: Math.min(1, Math.abs(dragState.v) / 2),
            isCover: dragState.density === "hard",
          });
        } else if (!commit && dragState.soundHandle) {
          dragState.soundHandle.cancel();
        }
        loop.transitionTo({
          mode: "spring",
          targetP: commit ? 1 : 0,
          p: dragState.p,
          v: dragState.v,
        });
      }
    },
    [
      applyFrameToDom,
      cancelIdleTasks,
      contentVersion,
      getFrameLoop,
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

      const loop = frameLoopRef.current;
      const rt = loop?.isActive() ? loop.getState() : null;
      if (!loop || !rt || rt.mode !== "drag") return;

      if (!rt.hasPlayedSound && p > 0.12) {
        rt.hasPlayedSound = true;
        rt.soundHandle = playPageTurnSound({
          speed: Math.min(1, Math.abs(v) / 2),
          isCover: rt.density === "hard",
        });
      }

      loop.updateDrag(p, { v, corner });
    },
    [totalSpreads],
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

      const loop = frameLoopRef.current;
      const rt = loop?.isActive() ? loop.getState() : null;
      if (!loop || !rt) return;

      const commit = p > TURN.COMMIT_P || v > TURN.FLICK_V;
      if (!commit) {
        setTurningActive(true, rt.fromOpen);
      }

      if (commit && !rt.hasPlayedSound) {
        rt.hasPlayedSound = true;
        rt.soundHandle = playPageTurnSound({
          speed: Math.min(1, Math.abs(v) / 2),
          isCover: rt.density === "hard",
        });
      } else if (!commit && rt.soundHandle) {
        rt.soundHandle.cancel();
      }

      loop.transitionTo({
        mode: "spring",
        targetP: commit ? 1 : 0,
        p,
        v,
      });
    },
    [setTurningActive],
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
    const loop = frameLoopRef.current;
    const rt = loop?.isActive() ? loop.getState() : null;
    if (!rt) return null;
    return { leafIndex: rt.leafIndex, dir: rt.dir, currentP: rt.p };
  }, []);

  const handleUserGestureStart = useCallback(() => {
    preloadPageSoundOnGesture();
    markInteracted();
  }, [markInteracted]);

  const handleAffordanceChange = useCallback(
    (hover: CornerHoverState | null, dragging: boolean) => {
      const shell = bookShellRef.current;
      if (shell) {
        shell.classList.toggle("cursor-grabbing", dragging);
        shell.classList.toggle("cursor-grab", !dragging && hover !== null);
      }

      const peel = cornerPeelRef.current;
      if (peel) {
        if (dragging || !hover) {
          peel.style.display = "none";
        } else {
          peel.style.left = hover.side === "left" ? "0px" : "";
          peel.style.right = hover.side === "right" ? "0px" : "";
          peel.style.top = hover.edge === "top" ? "0px" : "";
          peel.style.bottom = hover.edge === "bottom" ? "0px" : "";
          peel.style.background =
            hover.side === "right" ? RIGHT_PEEL_BG : LEFT_PEEL_BG;
          peel.style.display = "block";
        }
      }
    },
    [],
  );

  const { handlers } = useLeafGestures({
    bookShellRef,
    onAffordanceChange: handleAffordanceChange,
    openIndex,
    totalSpreads,
    enabled: !isMobile && !reducedMotion,
    onUserGestureStart: handleUserGestureStart,
    onBeginDrag: handleBeginDrag,
    onDragProgress: handleDragProgress,
    onEndDrag: handleEndDrag,
    onClickSide: handleClickSide,
    canGrabRunningTurn,
  });

  const handleGoToAbout = useCallback(() => {
    preloadPageSoundOnGesture();
    goTo(1);
  }, [goTo]);

  const handleChevronPrev = useCallback(() => {
    preloadPageSoundOnGesture();
    prev();
  }, [prev]);

  const handleChevronNext = useCallback(() => {
    preloadPageSoundOnGesture();
    next();
  }, [next]);

  const handleReducedOpen = useCallback(() => {
    preloadPageSoundOnGesture();
    playPageTurnSound({ isCover: true });
    goTo(1);
  }, [goTo]);

  const handleReducedClose = useCallback(() => {
    preloadPageSoundOnGesture();
    playPageTurnSound({ isCover: true });
    goTo(0);
  }, [goTo]);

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

  const staticLeftDesc: BookPageDescriptor | null = useMemo(() => {
    const activeLeafDesc = activeLeafState
      ? getLeafDescriptor(spreads, activeLeafState.leafIndex)
      : null;
    if (activeLeafDesc) return activeLeafDesc.underLeft;
    if (openIndex === 0) return null;
    if (openIndex > totalSpreads) {
      return {
        key: "page-back-cover",
        pageIndex: totalContentPages + 1,
        spreadIndex: totalSpreads + 1,
        kind: "back",
        density: "hard",
      };
    }
    return {
      key: `page-${spreads[openIndex - 1].id}-left`,
      pageIndex: (openIndex - 1) * 2 + 1,
      spreadIndex: openIndex,
      kind: "spread-left",
      density: openIndex === 1 ? "hard" : "soft",
      coverBoardRim: openIndex === 1,
      spread: spreads[openIndex - 1],
    };
  }, [activeLeafState, openIndex, spreads, totalContentPages, totalSpreads]);

  const staticRightDesc: BookPageDescriptor | null = useMemo(() => {
    const activeLeafDesc = activeLeafState
      ? getLeafDescriptor(spreads, activeLeafState.leafIndex)
      : null;
    if (activeLeafDesc) return activeLeafDesc.underRight;
    if (openIndex === 0) {
      return {
        key: "page-cover",
        pageIndex: 0,
        spreadIndex: 0,
        kind: "cover",
        density: "hard",
      };
    }
    if (openIndex > totalSpreads) return null;
    return {
      key: `page-${spreads[openIndex - 1].id}-right`,
      pageIndex: (openIndex - 1) * 2 + 2,
      spreadIndex: openIndex,
      kind: "spread-right",
      density: openIndex === totalSpreads ? "hard" : "soft",
      coverBoardRim: openIndex === totalSpreads,
      spread: spreads[openIndex - 1],
    };
  }, [activeLeafState, openIndex, spreads, totalSpreads]);

  const activeLeafDesc = useMemo(
    () =>
      activeLeafState
        ? getLeafDescriptor(spreads, activeLeafState.leafIndex)
        : null,
    [activeLeafState, spreads],
  );

  const stagingLeafDesc = useMemo(
    () =>
      stagingLeafIndex !== null
        ? getLeafDescriptor(spreads, stagingLeafIndex)
        : null,
    [stagingLeafIndex, spreads],
  );

  const prebuildLeafDesc = useMemo(
    () =>
      prebuildLeafIndex !== null
        ? getLeafDescriptor(spreads, prebuildLeafIndex)
        : null,
    [prebuildLeafIndex, spreads],
  );

  if (spreads.length === 0) return null;

  const visualIndex = activeLeafState
    ? activeLeafState.visualTarget
    : openIndex;
  const isClosed = visualIndex === 0;
  const isBackCover = visualIndex > totalSpreads;
  const isSingleCover = isClosed || isBackCover;
  const isYoutubeDesktop = !isMobile && activeSpreadId === "youtube";

  const desktopShiftTransform = isMobile
    ? DEFAULT_SHIFT_TRANSFORM
    : isClosed
      ? CLOSED_SHIFT_TRANSFORM
      : isBackCover
        ? BACK_SHIFT_TRANSFORM
        : DEFAULT_SHIFT_TRANSFORM;

  const maxStep = Math.max(1, totalSpreads + 1);
  const leftStackRatio = isClosed ? 0 : visualIndex / maxStep;
  const rightStackRatio = isBackCover
    ? 0
    : isClosed
      ? 0.45
      : 1 - visualIndex / maxStep;
  const currentMobilePage = mobilePages[mobilePageIndex];
  const qualityConfig = getQualityConfig(qualityLevel);

  return (
    <div
      ref={(node) => {
        bookRootRef.current = node;
        registerBookRoot(node);
      }}
      data-leather={leather}
      data-book-turning="false"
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

          <StampsStagingProvider disabled={!isMobile}>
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
                <MemoMobilePage
                  key={`${page.key}-${contentVersion}`}
                  pageId={page.key}
                  contentVersion={contentVersion}
                  side={page.side}
                  pageSide={page.pageSide}
                  pageNumber={page.pageNumber}
                  totalContentPages={totalContentPages}
                  isLastPage={page.isLastPage}
                  coverBoardRim={page.coverBoardRim}
                  hidden={idx !== mobilePageIndex}
                />
              ))}
            </div>
          </StampsStagingProvider>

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
          {/* No z-index here so book pages (z-10) sit under Stage LeafShadows over (z-18) while OrnamentLayer (z-24) and controls (z-28) sit above */}
          <div
            className="absolute flex items-center justify-center overflow-visible transition-transform duration-700 ease-[cubic-bezier(.45,0,.2,1)]"
            style={{
              left: `${BOOK_ANCHOR.centerXPct}%`,
              top: `${BOOK_ANCHOR.centerYPct}%`,
              transform: isYoutubeDesktop
                ? `translate(calc(-50% - ${c(1.9)}), -50%) scale(0.92)`
                : "translate(-50%, -50%)",
            }}
          >
            {/* Dynamic cast shadow, spine crease & page stack thickness (scoped CSS vars on lightingRef) */}
            <BookLighting
              isSingleCover={isSingleCover}
              leftStackRatio={leftStackRatio}
              rightStackRatio={rightStackRatio}
              isTurnActive={Boolean(activeLeafState)}
              lightingRef={lightingRef}
              quality={qualityConfig.level}
              softCastShadow={qualityConfig.softCastShadow}
            />

            {/* Under-book ornaments (top postcard + closed cover peeking stickers) */}
            <div className="pointer-events-none absolute inset-0 z-[9] flex items-center justify-center">
              <OrnamentLayer
                placement="under"
                openIndex={visualIndex}
                totalSpreads={totalSpreads}
                activeSpreadId={activeSpreadId}
                isTurning={isTurning}
                youtubeUploadDays={youtubeUploadDays}
                onGoToAbout={handleGoToAbout}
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
                className="relative z-10"
              >
                {openIndex === 0 ? (
                  <Cover onOpen={handleReducedOpen} />
                ) : openIndex > totalSpreads ? (
                  <BackCover onClose={handleReducedClose} />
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
                className="passport-book-shell relative z-10 overflow-visible touch-pan-y select-none"
              >
                {/* Static Left Page (memoized by page key + contentVersion) */}
                <div
                  data-page-slot="left"
                  style={LEFT_SLOT_STYLE}
                  className={`absolute inset-y-0 left-0 w-1/2 overflow-hidden ${
                    openIndex > 0 && !activeLeafState ? "cursor-pointer" : ""
                  }`}
                >
                  <MemoPageDescriptor
                    key={
                      staticLeftDesc
                        ? `${staticLeftDesc.key}-${contentVersion}`
                        : "empty-left"
                    }
                    desc={staticLeftDesc}
                    totalContentPages={totalContentPages}
                    contentVersion={contentVersion}
                  />
                </div>

                {/* Static Right Page (memoized by page key + contentVersion) */}
                <div
                  data-page-slot="right"
                  style={RIGHT_SLOT_STYLE}
                  className={`absolute inset-y-0 right-0 w-1/2 overflow-hidden ${
                    openIndex <= totalSpreads && !activeLeafState
                      ? "cursor-pointer"
                      : ""
                  }`}
                >
                  <MemoPageDescriptor
                    key={
                      staticRightDesc
                        ? `${staticRightDesc.key}-${contentVersion}`
                        : "empty-right"
                    }
                    desc={staticRightDesc}
                    totalContentPages={totalContentPages}
                    contentVersion={contentVersion}
                  />
                </div>

                {/* Corner peel affordance driven directly via DOM ref (zero React re-renders on hover) */}
                <div
                  ref={cornerPeelRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-[26] transition-transform duration-150"
                  style={PEEL_INITIAL_STYLE}
                />

                {/* Sliced 3D TurningLeaf (activates cached leaf or mounts clones on demand, destroyed on land) */}
                <TurningLeaf ref={leafRef} />

                {/* Pristine non-interactive staging containers for active turn cache-miss */}
                {stagingLeafDesc ? (
                  <StampsStagingProvider disabled>
                    <div
                      key={`stage-${stagingLeafDesc.leafIndex}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 -left-[99999px] h-full w-1/2 opacity-0"
                    >
                      <div ref={cloneFrontRef} className="absolute inset-0">
                        <MemoPageDescriptor
                          desc={stagingLeafDesc.front}
                          totalContentPages={totalContentPages}
                          contentVersion={contentVersion}
                        />
                      </div>
                      <div ref={cloneBackRef} className="absolute inset-0">
                        <MemoPageDescriptor
                          desc={stagingLeafDesc.back}
                          totalContentPages={totalContentPages}
                          contentVersion={contentVersion}
                        />
                      </div>
                    </div>
                  </StampsStagingProvider>
                ) : null}

                {/* Idle prebuild staging container for NEXT/PREV leaves (mounted only when settled & idle) */}
                {prebuildLeafDesc && !activeLeafDesc ? (
                  <StampsStagingProvider disabled>
                    <div
                      key={`prebuild-${prebuildLeafDesc.leafIndex}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 -left-[99999px] h-full w-1/2 opacity-0"
                    >
                      <div ref={prebuildFrontRef} className="absolute inset-0">
                        <MemoPageDescriptor
                          desc={prebuildLeafDesc.front}
                          totalContentPages={totalContentPages}
                          contentVersion={contentVersion}
                        />
                      </div>
                      <div ref={prebuildBackRef} className="absolute inset-0">
                        <MemoPageDescriptor
                          desc={prebuildLeafDesc.back}
                          totalContentPages={totalContentPages}
                          contentVersion={contentVersion}
                        />
                      </div>
                    </div>
                  </StampsStagingProvider>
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
                onGoToAbout={handleGoToAbout}
              />
            </div>
          </div>

          <div className="pointer-events-none absolute inset-0 z-[28]">
            <ChevronButtons
              openIndex={openIndex}
              maxOpenIndex={maxOpenIndex}
              isTurning={false}
              onPrev={handleChevronPrev}
              onNext={handleChevronNext}
            />
            <SoundToggle />
            <OpenHint visible={openIndex === 0 && !hasInteracted} />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 z-[28]">
          <ChapterPill
            openIndex={openIndex}
            totalSpreads={totalSpreads}
            activeSpread={activeSpread}
          />
        </div>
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
