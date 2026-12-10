"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { SKILLS_COPY } from "@/data/skills";
import type { Point2D, SkillColorToken, VacuumState } from "@/types/skills";

export interface UseVacuumCleanOptions {
  items: readonly { id: string; x: number; y: number }[];
  canvasWidth: number;
  messTop: number;
  messHeight: number;
  containerRef?: RefObject<HTMLElement | null>;
  reducedMotion?: boolean;
  onRemoveItems: (ids: ReadonlySet<string>) => void;
  onClearAllItems: () => void;
  onResetTiles?: () => void;
  onEnableAutoLayout?: () => void;
  onCleaned?: () => void;
  onQueuedBurst?: (origin: Point2D, color?: SkillColorToken) => void;
}

export interface UseVacuumCleanReturn {
  vacuumState: VacuumState;
  vacuumX: number;
  vacuumY: number;
  nozzlePos: Point2D;
  wheelSpinDeg: number;
  intakePulseCount: number;
  bubbleText: string;
  showBubble: boolean;
  suckingTagIds: ReadonlySet<string>;
  showVacuumForMess: () => void;
  startClean: () => void;
  requestBurst: (origin: Point2D, color?: SkillColorToken) => boolean;
}

interface QueuedBurst {
  origin: Point2D;
  color?: SkillColorToken;
}

interface ScheduledItemSuction {
  id: string;
  suckStartMs: number;
  swallowAtMs: number;
}

const MIN_SWEEP_DURATION_MS = 1800;
const MAX_SWEEP_DURATION_MS = 3200;
const SWEEP_ITEM_BASELINE = 25;
const SWEEP_ITEM_SPAN = 175;
const MIN_ITEM_FLIGHT_MS = 500;
const MAX_ITEM_FLIGHT_SPAN_MS = 400;
const EMPTY_SWEEP_MS = 360;
const CLEANED_BUBBLE_MS = 1500;
const QUEUED_BURST_DELAY_MS = 48;
const INTAKE_PULSE_BATCH = 8;
const BEZIER_STEPS = 12;
const VACUUM_MACHINE_SOUND_SRC = "/sounds/vaccumeMachine.mp3";
const VACUUM_MACHINE_VOLUME = 0.65;
const WHEEL_SPIN_DEG_PER_SEC = 540;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function escapeAttrSelector(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, "\\$&");
}

function getVacuumWidth(canvasWidth: number): number {
  if (canvasWidth < 640) return 120;
  if (canvasWidth < 1024) return 160;
  return 200;
}

function getStationaryVacuumCoords(
  canvasWidth: number,
  messTop: number,
  messHeight: number
): {
  vacuumX: number;
  vacuumY: number;
  nozzlePos: Point2D;
} {
  const safeWidth =
    Number.isFinite(canvasWidth) && canvasWidth > 0 ? canvasWidth : 1120;
  const rawHeight = messTop + messHeight;
  const canvasHeight =
    Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : 520;
  const w = getVacuumWidth(safeWidth);
  const vacuumCenterX = Math.max(w / 2, safeWidth - 24 - w / 2);
  const vacuumY = canvasHeight - (w * 2) / 3 / 2 - 6;
  const nozzlePos: Point2D = {
    x: vacuumCenterX - w * 0.42,
    y: canvasHeight - 28,
  };

  return {
    vacuumX: vacuumCenterX,
    vacuumY,
    nozzlePos,
  };
}

function computeSweepDurationMs(itemCount: number): number {
  const ratio = clamp01((itemCount - SWEEP_ITEM_BASELINE) / SWEEP_ITEM_SPAN);
  return (
    MIN_SWEEP_DURATION_MS +
    ratio * (MAX_SWEEP_DURATION_MS - MIN_SWEEP_DURATION_MS)
  );
}

function readCurrentRotationDeg(transformValue: string): number {
  if (!transformValue || transformValue === "none") return 0;
  if (typeof DOMMatrix === "function") {
    try {
      const matrix = new DOMMatrix(transformValue);
      const deg = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
      return Number.isFinite(deg) ? deg : 0;
    } catch {
      return 0;
    }
  }
  return 0;
}

function buildVortexKeyframes(
  item: { id: string; x: number; y: number },
  nozzlePos: Point2D,
  index: number,
  startRotDeg: number,
  offsetLeft: number,
  offsetTop: number,
  centerOffset: boolean
): Keyframe[] {
  const p0x = item.x - offsetLeft;
  const p0y = item.y - offsetTop;
  const p2x = nozzlePos.x - offsetLeft;
  const p2y = nozzlePos.y - offsetTop;

  const vx = p2x - p0x;
  const vy = p2y - p0y;
  const len = Math.hypot(vx, vy) || 1;
  const nx = -vy / len;
  const ny = vx / len;

  const hash = hashString(item.id);
  let swirlSign = index % 2 === 0 ? 1 : -1;
  const perpMagnitude = clamp(len * 0.28, 36, 130);
  let ctrlX = (p0x + p2x) * 0.5 + nx * swirlSign * perpMagnitude;
  let ctrlY = (p0y + p2y) * 0.5 + ny * swirlSign * perpMagnitude;
  if (ctrlY > Math.max(p0y, p2y) + 36) {
    swirlSign = -swirlSign;
    ctrlX = (p0x + p2x) * 0.5 + nx * swirlSign * perpMagnitude;
    ctrlY = (p0y + p2y) * 0.5 + ny * swirlSign * perpMagnitude;
  }

  const spinDelta = 240 + (hash % 181);
  const centerTranslate = centerOffset ? " translate(-50%, -50%)" : "";

  const keyframes: Keyframe[] = [];
  for (let step = 0; step <= BEZIER_STEPS; step += 1) {
    const t = step / BEZIER_STEPS;
    const invT = 1 - t;

    const bx = invT * invT * p0x + 2 * invT * t * ctrlX + t * t * p2x;
    const by = invT * invT * p0y + 2 * invT * t * ctrlY + t * t * p2y;

    const scale = t === 1 ? 0 : Math.max(0, 1 - Math.pow(t, 1.45));
    const rotate = startRotDeg + spinDelta * t;
    const opacity =
      t <= 0.75
        ? 1 - (t / 0.75) * 0.08
        : Math.max(0, 0.92 * (1 - (t - 0.75) / 0.25));

    keyframes.push({
      offset: t,
      transform: `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)${centerTranslate} rotate(${rotate.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
      opacity: Number(opacity.toFixed(3)),
    });
  }

  return keyframes;
}

export function useVacuumClean(
  options: UseVacuumCleanOptions
): UseVacuumCleanReturn {
  const {
    items,
    canvasWidth,
    messTop,
    messHeight,
    containerRef,
    reducedMotion = false,
    onRemoveItems,
    onClearAllItems,
    onResetTiles,
    onEnableAutoLayout,
    onCleaned,
    onQueuedBurst,
  } = options;

  const [vacuumState, setVacuumState] = useState<VacuumState>("hidden");
  const [wheelSpinDeg, setWheelSpinDeg] = useState<number>(0);
  const [intakePulseCount, setIntakePulseCount] = useState<number>(0);
  const [bubbleText, setBubbleText] = useState<string>(
    SKILLS_COPY.vacuumWaitingBubble
  );
  const [showBubble, setShowBubble] = useState<boolean>(false);
  const [suckingTagIds, setSuckingTagIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );

  // Refs synced in effects for rAF/timer callbacks without stale closures.
  const vacuumStateRef = useRef<VacuumState>("hidden");
  const itemsRef = useRef<readonly { id: string; x: number; y: number }[]>(items);
  const canvasWidthRef = useRef<number>(canvasWidth);
  const messTopRef = useRef<number>(messTop);
  const messHeightRef = useRef<number>(messHeight);
  const containerRefRef = useRef(containerRef);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const onRemoveItemsRef = useRef(onRemoveItems);
  const onClearAllItemsRef = useRef(onClearAllItems);
  const onResetTilesRef = useRef(onResetTiles);
  const onEnableAutoLayoutRef = useRef(onEnableAutoLayout);
  const onCleanedRef = useRef(onCleaned);
  const onQueuedBurstRef = useRef(onQueuedBurst);

  const suckingSetRef = useRef<Set<string>>(new Set());
  const swallowedSetRef = useRef<Set<string>>(new Set());
  const swallowedCountRef = useRef<number>(0);
  const activeAnimationsRef = useRef<Set<Animation>>(new Set());
  const queuedBurstsRef = useRef<QueuedBurst[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const mountedRef = useRef<boolean>(true);
  const machineAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopVacuumAudio = useCallback(() => {
    if (machineAudioRef.current) {
      try {
        machineAudioRef.current.pause();
        machineAudioRef.current.currentTime = 0;
      } catch {
        // Ignore audio teardown errors.
      }
      machineAudioRef.current = null;
    }
  }, []);

  const stopVacuumMachineSound = stopVacuumAudio;

  const startVacuumSoundSequence = useCallback(() => {
    stopVacuumAudio();
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      return;
    }

    try {
      const machineAudio = new Audio(VACUUM_MACHINE_SOUND_SRC);
      machineAudio.volume = VACUUM_MACHINE_VOLUME;
      machineAudio.loop = true;
      machineAudioRef.current = machineAudio;

      const playPromise = machineAudio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    } catch {
      // Ignore Audio constructor errors.
    }
  }, [stopVacuumAudio]);

  useEffect(() => {
    itemsRef.current = items;
    canvasWidthRef.current = canvasWidth;
    messTopRef.current = messTop;
    messHeightRef.current = messHeight;
    containerRefRef.current = containerRef;
    reducedMotionRef.current = reducedMotion;
    onRemoveItemsRef.current = onRemoveItems;
    onClearAllItemsRef.current = onClearAllItems;
    onResetTilesRef.current = onResetTiles;
    onEnableAutoLayoutRef.current = onEnableAutoLayout;
    onCleanedRef.current = onCleaned;
    onQueuedBurstRef.current = onQueuedBurst;
  }, [
    items,
    canvasWidth,
    messTop,
    messHeight,
    containerRef,
    reducedMotion,
    onRemoveItems,
    onClearAllItems,
    onResetTiles,
    onEnableAutoLayout,
    onCleaned,
    onQueuedBurst,
  ]);

  const cancelActiveItemAnimations = useCallback(() => {
    activeAnimationsRef.current.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already-cancelled animations.
      }
    });
    activeAnimationsRef.current.clear();
  }, []);

  const cancelPendingWork = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    timeoutsRef.current.forEach((id) => clearTimeout(id));
    timeoutsRef.current.clear();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelPendingWork();
      cancelActiveItemAnimations();
      stopVacuumAudio();
    };
  }, [cancelActiveItemAnimations, cancelPendingWork, stopVacuumAudio]);

  const scheduleTimeout = useCallback((fn: () => void, delayMs: number) => {
    const id = setTimeout(() => {
      timeoutsRef.current.delete(id);
      if (!mountedRef.current) return;
      fn();
    }, delayMs);
    timeoutsRef.current.add(id);
    return id;
  }, []);

  const showVacuumForMess = useCallback(() => {
    if (vacuumStateRef.current !== "hidden") return;
    vacuumStateRef.current = "waiting";
    setVacuumState("waiting");
    setWheelSpinDeg(0);
    setIntakePulseCount(0);
    setBubbleText(SKILLS_COPY.vacuumWaitingBubble);
    setShowBubble(true);
  }, []);

  const requestBurst = useCallback(
    (origin: Point2D, color?: SkillColorToken): boolean => {
      if (vacuumStateRef.current === "cleaning") {
        queuedBurstsRef.current.push({ origin, color });
        return false;
      }
      return true;
    },
    []
  );

  const finishCleanCycle = useCallback(() => {
    if (!mountedRef.current) return;

    cancelPendingWork();
    cancelActiveItemAnimations();
    stopVacuumAudio();
    suckingSetRef.current.clear();
    swallowedSetRef.current.clear();
    swallowedCountRef.current = 0;
    setSuckingTagIds(new Set());
    setWheelSpinDeg(0);
    setIntakePulseCount(0);
    vacuumStateRef.current = "hidden";
    setVacuumState("hidden");
    setShowBubble(false);
    setBubbleText(SKILLS_COPY.vacuumWaitingBubble);

    if (queuedBurstsRef.current.length > 0) {
      const pending = queuedBurstsRef.current.splice(0);
      scheduleTimeout(() => {
        for (const item of pending) {
          onQueuedBurstRef.current?.(item.origin, item.color);
        }
        showVacuumForMess();
      }, QUEUED_BURST_DELAY_MS);
    }
  }, [
    cancelActiveItemAnimations,
    cancelPendingWork,
    scheduleTimeout,
    showVacuumForMess,
    stopVacuumAudio,
  ]);

  const startClean = useCallback(() => {
    if (vacuumStateRef.current !== "waiting") return;

    cancelPendingWork();
    cancelActiveItemAnimations();
    suckingSetRef.current.clear();
    swallowedSetRef.current.clear();
    swallowedCountRef.current = 0;
    setSuckingTagIds(new Set());
    setWheelSpinDeg(0);
    setIntakePulseCount(0);

    vacuumStateRef.current = "cleaning";
    setVacuumState("cleaning");
    startVacuumSoundSequence();

    if (reducedMotionRef.current) {
      stopVacuumMachineSound();
      onClearAllItemsRef.current();
      onResetTilesRef.current?.();
      onEnableAutoLayoutRef.current?.();
      onCleanedRef.current?.();
      setBubbleText(SKILLS_COPY.vacuumCleanedBubble);
      setShowBubble(true);
      scheduleTimeout(() => {
        finishCleanCycle();
      }, CLEANED_BUBBLE_MS);
      return;
    }

    setShowBubble(false);

    const { nozzlePos: currentNozzlePos } = getStationaryVacuumCoords(
      canvasWidthRef.current,
      messTopRef.current,
      messHeightRef.current
    );

    const snapshot = [...itemsRef.current];
    const completeSuction = () => {
      stopVacuumMachineSound();
      const finalSwallowed = new Set<string>();
      for (const item of itemsRef.current) {
        if (!swallowedSetRef.current.has(item.id)) {
          swallowedSetRef.current.add(item.id);
          finalSwallowed.add(item.id);
        }
      }
      if (finalSwallowed.size > 0) {
        onRemoveItemsRef.current(finalSwallowed);
      }

      rafIdRef.current = null;
      cancelPendingWork();
      cancelActiveItemAnimations();
      suckingSetRef.current.clear();
      setSuckingTagIds(new Set());
      onClearAllItemsRef.current();
      onResetTilesRef.current?.();
      onEnableAutoLayoutRef.current?.();
      onCleanedRef.current?.();

      setBubbleText(SKILLS_COPY.vacuumCleanedBubble);
      setShowBubble(true);

      scheduleTimeout(() => {
        finishCleanCycle();
      }, CLEANED_BUBBLE_MS);
    };

    if (snapshot.length === 0) {
      let emptyStartTime: number | null = null;
      const stepEmpty = (now: number) => {
        if (!mountedRef.current || vacuumStateRef.current !== "cleaning") {
          return;
        }
        if (emptyStartTime === null) emptyStartTime = now;
        const elapsed = now - emptyStartTime;
        setWheelSpinDeg((elapsed / 1000) * WHEEL_SPIN_DEG_PER_SEC);
        if (elapsed < EMPTY_SWEEP_MS) {
          rafIdRef.current = requestAnimationFrame(stepEmpty);
          return;
        }
        completeSuction();
      };
      rafIdRef.current = requestAnimationFrame(stepEmpty);
      return;
    }

    // Order resting items nearest-to-nozzle first.
    const sortedWithDist = snapshot
      .map((item) => ({
        item,
        dist: Math.hypot(
          currentNozzlePos.x - item.x,
          currentNozzlePos.y - item.y
        ),
      }))
      .sort((a, b) => a.dist - b.dist);

    const count = sortedWithDist.length;
    const maxDist = Math.max(
      1,
      sortedWithDist[sortedWithDist.length - 1]?.dist ?? 1
    );
    const totalMs = computeSweepDurationMs(count);
    const searchRoot: ParentNode | null =
      containerRefRef.current?.current ??
      (typeof document !== "undefined" ? document : null);

    let maxSwallowAtMs = 0;
    const schedule: ScheduledItemSuction[] = sortedWithDist.map(
      ({ item, dist }, index) => {
        const durationMs =
          MIN_ITEM_FLIGHT_MS +
          clamp01(dist / maxDist) * MAX_ITEM_FLIGHT_SPAN_MS;
        const maxDelayMs = Math.max(0, totalMs - durationMs);
        const rankFrac = count > 1 ? index / (count - 1) : 0;
        const delayMs = rankFrac * maxDelayMs;
        const swallowAtMs = delayMs + durationMs;
        if (swallowAtMs > maxSwallowAtMs) {
          maxSwallowAtMs = swallowAtMs;
        }

        if (searchRoot) {
          const el = searchRoot.querySelector<HTMLElement>(
            `[data-burst-item-id="${escapeAttrSelector(item.id)}"]`
          );
          if (el) {
            const computed =
              typeof window !== "undefined" ? window.getComputedStyle(el) : null;
            const startRotDeg = computed
              ? readCurrentRotationDeg(computed.transform)
              : 0;
            const offsetLeft = parseFloat(el.style.left || "0") || 0;
            const offsetTop = parseFloat(el.style.top || "0") || 0;
            const centerOffset = el.style.transform.includes("-50%");

            el.getAnimations().forEach((anim) => anim.cancel());
            el.dataset.vacuumSucking = "1";

            const keyframes = buildVortexKeyframes(
              item,
              currentNozzlePos,
              index,
              startRotDeg,
              offsetLeft,
              offsetTop,
              centerOffset
            );

            if (keyframes[0]?.transform) {
              el.style.transform = String(keyframes[0].transform);
            }

            if (typeof el.animate === "function") {
              const anim = el.animate(keyframes, {
                duration: durationMs,
                delay: delayMs,
                easing: "ease-in",
                fill: "forwards",
              });
              activeAnimationsRef.current.add(anim);
            }
          }
        }

        return {
          id: item.id,
          suckStartMs: delayMs,
          swallowAtMs,
        };
      }
    );

    let sweepStartTime: number | null = null;

    const stepSweep = (now: number) => {
      if (!mountedRef.current || vacuumStateRef.current !== "cleaning") {
        return;
      }
      if (sweepStartTime === null) sweepStartTime = now;
      const elapsed = now - sweepStartTime;
      setWheelSpinDeg((elapsed / 1000) * WHEEL_SPIN_DEG_PER_SEC);

      const swallowedThisFrame = new Set<string>();
      let suckingChanged = false;

      for (const entry of schedule) {
        if (swallowedSetRef.current.has(entry.id)) continue;

        if (elapsed >= entry.swallowAtMs) {
          swallowedSetRef.current.add(entry.id);
          swallowedThisFrame.add(entry.id);
          if (suckingSetRef.current.delete(entry.id)) {
            suckingChanged = true;
          }
          continue;
        }

        if (
          elapsed >= entry.suckStartMs &&
          !suckingSetRef.current.has(entry.id)
        ) {
          suckingSetRef.current.add(entry.id);
          suckingChanged = true;
        }
      }

      if (swallowedThisFrame.size > 0) {
        const prevBucket = Math.floor(
          swallowedCountRef.current / INTAKE_PULSE_BATCH
        );
        swallowedCountRef.current += swallowedThisFrame.size;
        const nextBucket = Math.floor(
          swallowedCountRef.current / INTAKE_PULSE_BATCH
        );
        if (nextBucket > prevBucket) {
          setIntakePulseCount((prev) => prev + 1);
        }
        onRemoveItemsRef.current(swallowedThisFrame);
      }

      if (suckingChanged) {
        setSuckingTagIds(new Set(suckingSetRef.current));
      }

      if (elapsed < maxSwallowAtMs) {
        rafIdRef.current = requestAnimationFrame(stepSweep);
        return;
      }

      completeSuction();
    };

    rafIdRef.current = requestAnimationFrame(stepSweep);
  }, [
    cancelActiveItemAnimations,
    cancelPendingWork,
    finishCleanCycle,
    scheduleTimeout,
    startVacuumSoundSequence,
    stopVacuumMachineSound,
  ]);

  const { vacuumX, vacuumY, nozzlePos } = useMemo(
    () => getStationaryVacuumCoords(canvasWidth, messTop, messHeight),
    [canvasWidth, messTop, messHeight]
  );

  return {
    vacuumState,
    vacuumX,
    vacuumY,
    nozzlePos,
    wheelSpinDeg,
    intakePulseCount,
    bubbleText,
    showBubble,
    suckingTagIds,
    showVacuumForMess,
    startClean,
    requestBurst,
  };
}

export default useVacuumClean;
