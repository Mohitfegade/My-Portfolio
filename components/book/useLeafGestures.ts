"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { preloadPageSoundOnGesture } from "@/lib/book/pageSound";
import { TURN, cornerTilt, progressFromPointer, type Dir } from "@/lib/book/turnMath";

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  '[role="button"]',
  "[data-no-flip]",
].join(", ");

export function isBookInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("[data-flip-trigger]")) return false;
  return target.closest(INTERACTIVE_SELECTOR) !== null;
}

export interface CornerHoverState {
  side: "left" | "right";
  edge: "top" | "bottom";
}

export interface ActiveDragSession {
  pointerId: number;
  startX: number;
  startY: number;
  dir: Dir;
  leafIndex: number;
  dragging: boolean;
  lastP: number;
  lastT: number;
  velocityP: number; // pages / sec
  hasTriggeredSound: boolean;
}

export interface UseLeafGesturesOptions {
  bookShellRef: React.RefObject<HTMLDivElement | null>;
  onAffordanceChange?: (hover: CornerHoverState | null, dragging: boolean) => void;
  openIndex: number;
  totalSpreads: number;
  enabled: boolean;
  onUserGestureStart: () => void;
  onBeginDrag: (
    leafIndex: number,
    dir: Dir,
    initialP: number,
    corner: { rotZDeg: number; extraBendDeg: number; sagSign: number },
  ) => Promise<void>;
  onDragProgress: (
    p: number,
    v: number,
    corner: { rotZDeg: number; extraBendDeg: number; sagSign: number },
  ) => void;
  onEndDrag: (p: number, v: number, dir: Dir) => void;
  onClickSide: (side: "left" | "right") => void;
  canGrabRunningTurn: () => { leafIndex: number; dir: Dir; currentP: number } | null;
}

interface PendingPointerSample {
  clientX: number;
  clientY: number;
  pointerId: number;
  target: EventTarget | null;
}

/**
 * Unified pointer capture interaction hook for the sliced 3D book (Workstream E4 / F7):
 * - Click-vs-drag threshold (`TURN.DRAG_START_PX = 6px`)
 * - Interactive child pass-through (`buttons, links, StampButton, cards, [data-no-flip]`)
 * - Geometric `progressFromPointer` (`acos`) + `cornerTilt` curl
 * - Outer 14% top/bottom corner hover peel cue (`TURN.PEEL_ZONE`) via direct DOM refs (zero React re-renders)
 * - Coalesced `pointermove` via `getCoalescedEvents()` + rAF frame coalescing
 */
export function useLeafGestures({
  bookShellRef,
  onAffordanceChange,
  openIndex,
  totalSpreads,
  enabled,
  onUserGestureStart,
  onBeginDrag,
  onDragProgress,
  onEndDrag,
  onClickSide,
  canGrabRunningTurn,
}: UseLeafGesturesOptions) {
  const hoverCornerRef = useRef<CornerHoverState | null>(null);
  const isDraggingRef = useRef(false);
  const sessionRef = useRef<ActiveDragSession | null>(null);
  const pendingMoveRef = useRef<PendingPointerSample | null>(null);
  const moveRafRef = useRef<number | null>(null);

  const openIndexRef = useRef(openIndex);
  useEffect(() => {
    openIndexRef.current = openIndex;
  }, [openIndex]);

  const syncDomAffordances = useCallback(
    (hover: CornerHoverState | null, dragging: boolean) => {
      hoverCornerRef.current = hover;
      isDraggingRef.current = dragging;
      onAffordanceChange?.(hover, dragging);
    },
    [onAffordanceChange],
  );

  useEffect(() => {
    return () => {
      if (moveRafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = null;
      }
      pendingMoveRef.current = null;
    };
  }, []);

  const computeSideFromClientX = useCallback(
    (clientX: number): { side: "left" | "right"; spineX: number; pageW: number; pageH: number; localY: number; rxPage: number; ryPage: number } | null => {
      const el = bookShellRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const spineX = rect.left + rect.width / 2;
      const pageW = rect.width / 2;
      const side: "left" | "right" = clientX >= spineX ? "right" : "left";
      return {
        side,
        spineX,
        pageW,
        pageH: rect.height,
        localY: 0,
        rxPage: side === "right" ? (clientX - spineX) / pageW : (spineX - clientX) / pageW,
        ryPage: 0.5,
      };
    },
    [bookShellRef],
  );

  const processMoveSample = useCallback(
    (sample: PendingPointerSample) => {
      if (!enabled) return;
      const el = bookShellRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const spineX = rect.left + rect.width / 2;
      const pageW = rect.width / 2;
      const localY = sample.clientY - rect.top;
      const session = sessionRef.current;

      if (!session || session.pointerId !== sample.pointerId) {
        if (canGrabRunningTurn() || isBookInteractiveTarget(sample.target)) {
          if (hoverCornerRef.current) syncDomAffordances(null, false);
          return;
        }
        const curOpen = openIndexRef.current;
        const side: "left" | "right" = sample.clientX >= spineX ? "right" : "left";
        const canTurn =
          (side === "right" && curOpen <= totalSpreads) ||
          (side === "left" && curOpen > 0);
        if (!canTurn) {
          if (hoverCornerRef.current) syncDomAffordances(null, false);
          return;
        }

        const rxFromOuter =
          side === "right"
            ? (rect.right - sample.clientX) / pageW
            : (sample.clientX - rect.left) / pageW;
        const ryNorm = localY / rect.height;

        const inX = rxFromOuter >= 0 && rxFromOuter <= TURN.PEEL_ZONE;
        const inTop = ryNorm >= 0 && ryNorm <= TURN.PEEL_ZONE;
        const inBot = ryNorm >= 1 - TURN.PEEL_ZONE && ryNorm <= 1;

        if (inX && (inTop || inBot)) {
          const edge = inTop ? "top" : "bottom";
          const curHover = hoverCornerRef.current;
          if (!curHover || curHover.side !== side || curHover.edge !== edge) {
            syncDomAffordances({ side, edge }, false);
          }
        } else if (hoverCornerRef.current) {
          syncDomAffordances(null, false);
        }
        return;
      }

      const dx = sample.clientX - session.startX;
      const dy = sample.clientY - session.startY;
      const dist = Math.hypot(dx, dy);

      if (!session.dragging) {
        if (dist < TURN.DRAG_START_PX) return;
        session.dragging = true;
        syncDomAffordances(null, true);

        const initialP = progressFromPointer(
          sample.clientX,
          spineX,
          pageW,
          session.dir,
        );
        session.lastP = initialP;
        session.lastT = performance.now();
        const tilt = cornerTilt(localY, rect.height);
        void onBeginDrag(session.leafIndex, session.dir, initialP, {
          ...tilt,
          sagSign: localY < rect.height / 2 ? 1 : -1,
        });
        return;
      }

      const nextP = progressFromPointer(
        sample.clientX,
        spineX,
        pageW,
        session.dir,
      );
      const now = performance.now();
      const dtSec = Math.max(0.008, (now - session.lastT) / 1000);
      const instV = (nextP - session.lastP) / dtSec;
      session.velocityP = session.velocityP * 0.55 + instV * 0.45;
      session.lastP = nextP;
      session.lastT = now;

      const tilt = cornerTilt(localY, rect.height);
      onDragProgress(nextP, session.velocityP, {
        ...tilt,
        sagSign: localY < rect.height / 2 ? 1 : -1,
      });
    },
    [
      bookShellRef,
      canGrabRunningTurn,
      enabled,
      onBeginDrag,
      onDragProgress,
      syncDomAffordances,
      totalSpreads,
    ],
  );

  const flushPendingMove = useCallback(() => {
    if (moveRafRef.current !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(moveRafRef.current);
      moveRafRef.current = null;
    }
    const pending = pendingMoveRef.current;
    pendingMoveRef.current = null;
    if (pending) {
      processMoveSample(pending);
    }
  }, [processMoveSample]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || event.button !== 0) return;
      preloadPageSoundOnGesture();
      if (isBookInteractiveTarget(event.target)) return;

      onUserGestureStart();

      const el = bookShellRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const spineX = rect.left + rect.width / 2;
      const side: "left" | "right" = event.clientX >= spineX ? "right" : "left";

      // Check if grabbing a running/springing leaf mid-turn
      const running = canGrabRunningTurn();
      let leafIndex: number;
      let dir: Dir;
      let initialP = 0;

      if (running) {
        leafIndex = running.leafIndex;
        dir = running.dir;
        initialP = running.currentP;
      } else {
        const curOpen = openIndexRef.current;
        if (side === "right") {
          if (curOpen > totalSpreads) return;
          leafIndex = curOpen;
          dir = 1;
        } else {
          if (curOpen <= 0) return;
          leafIndex = curOpen - 1;
          dir = -1;
        }
      }

      sessionRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        dir,
        leafIndex,
        dragging: Boolean(running),
        lastP: initialP,
        lastT: performance.now(),
        velocityP: 0,
        hasTriggeredSound: initialP > 0.12,
      };

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failure on detached elements
      }

      if (running) {
        syncDomAffordances(null, true);
        const tilt = cornerTilt(event.clientY - rect.top, rect.height);
        void onBeginDrag(leafIndex, dir, initialP, {
          ...tilt,
          sagSign: event.clientY - rect.top < rect.height / 2 ? 1 : -1,
        });
      }
    },
    [
      bookShellRef,
      canGrabRunningTurn,
      enabled,
      onBeginDrag,
      onUserGestureStart,
      syncDomAffordances,
      totalSpreads,
    ],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled) return;

      const native = event.nativeEvent;
      const coalesced =
        typeof native.getCoalescedEvents === "function"
          ? native.getCoalescedEvents()
          : null;
      const latest =
        coalesced && coalesced.length > 0
          ? coalesced[coalesced.length - 1]
          : native;

      pendingMoveRef.current = {
        clientX: latest.clientX,
        clientY: latest.clientY,
        pointerId: event.pointerId,
        target: event.target,
      };

      if (moveRafRef.current === null && typeof window !== "undefined") {
        moveRafRef.current = window.requestAnimationFrame(() => {
          moveRafRef.current = null;
          const nextSample = pendingMoveRef.current;
          pendingMoveRef.current = null;
          if (nextSample) {
            processMoveSample(nextSample);
          }
        });
      }
    },
    [enabled, processMoveSample],
  );

  const finishPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
      const session = sessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;

      if (!cancelled && session.dragging) {
        flushPendingMove();
      } else if (moveRafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = null;
        pendingMoveRef.current = null;
      }

      sessionRef.current = null;
      syncDomAffordances(null, false);

      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }

      if (!session.dragging) {
        if (!cancelled) {
          const info = computeSideFromClientX(event.clientX);
          if (info) {
            onClickSide(info.side);
          }
        }
        return;
      }

      onEndDrag(session.lastP, cancelled ? 0 : session.velocityP, session.dir);
    },
    [
      computeSideFromClientX,
      flushPendingMove,
      onClickSide,
      onEndDrag,
      syncDomAffordances,
    ],
  );

  const handlePointerLeave = useCallback(() => {
    if (!sessionRef.current) {
      if (moveRafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = null;
      }
      pendingMoveRef.current = null;
      if (hoverCornerRef.current) {
        syncDomAffordances(null, false);
      }
    }
  }, [syncDomAffordances]);

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => finishPointer(e, true),
    [finishPointer],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => finishPointer(e, false),
    [finishPointer],
  );

  const handlers = useMemo(
    () => ({
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onPointerLeave: handlePointerLeave,
    }),
    [
      handlePointerDown,
      handlePointerMove,
      handlePointerUp,
      handlePointerCancel,
      handlePointerLeave,
    ],
  );

  return {
    hoverCorner: null as CornerHoverState | null,
    isDraggingUI: false,
    handlers,
  };
}
