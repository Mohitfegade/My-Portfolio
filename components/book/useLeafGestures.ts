"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

/**
 * Unified pointer capture interaction hook for the sliced 3D book (Workstream E4):
 * - Click-vs-drag threshold (`TURN.DRAG_START_PX = 6px`)
 * - Interactive child pass-through (`buttons, links, StampButton, cards, [data-no-flip]`)
 * - Geometric `progressFromPointer` (`acos`) + `cornerTilt` curl
 * - Outer 14% top/bottom corner hover peel cue (`TURN.PEEL_ZONE`)
 */
export function useLeafGestures({
  bookShellRef,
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
  const [hoverCorner, setHoverCorner] = useState<CornerHoverState | null>(null);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const sessionRef = useRef<ActiveDragSession | null>(null);
  const openIndexRef = useRef(openIndex);
  useEffect(() => {
    openIndexRef.current = openIndex;
  }, [openIndex]);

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

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || event.button !== 0) return;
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
        setIsDraggingUI(true);
        setHoverCorner(null);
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
      totalSpreads,
    ],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled) return;
      const el = bookShellRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const spineX = rect.left + rect.width / 2;
      const pageW = rect.width / 2;
      const localY = event.clientY - rect.top;
      const session = sessionRef.current;

      if (!session || session.pointerId !== event.pointerId) {
        // Check hover peel zone (within PEEL_ZONE of outer top/bottom corner)
        if (isBookInteractiveTarget(event.target)) {
          if (hoverCorner) setHoverCorner(null);
          return;
        }
        const curOpen = openIndexRef.current;
        const side: "left" | "right" = event.clientX >= spineX ? "right" : "left";
        const canTurn =
          (side === "right" && curOpen <= totalSpreads) ||
          (side === "left" && curOpen > 0);
        if (!canTurn) {
          if (hoverCorner) setHoverCorner(null);
          return;
        }

        const rxFromOuter =
          side === "right"
            ? (rect.right - event.clientX) / pageW
            : (event.clientX - rect.left) / pageW;
        const ryNorm = localY / rect.height;

        const inX = rxFromOuter >= 0 && rxFromOuter <= TURN.PEEL_ZONE;
        const inTop = ryNorm >= 0 && ryNorm <= TURN.PEEL_ZONE;
        const inBot = ryNorm >= 1 - TURN.PEEL_ZONE && ryNorm <= 1;

        if (inX && (inTop || inBot)) {
          const edge = inTop ? "top" : "bottom";
          if (
            !hoverCorner ||
            hoverCorner.side !== side ||
            hoverCorner.edge !== edge
          ) {
            setHoverCorner({ side, edge });
          }
        } else if (hoverCorner) {
          setHoverCorner(null);
        }
        return;
      }

      const dx = event.clientX - session.startX;
      const dy = event.clientY - session.startY;
      const dist = Math.hypot(dx, dy);

      if (!session.dragging) {
        if (dist < TURN.DRAG_START_PX) return;
        session.dragging = true;
        setIsDraggingUI(true);
        setHoverCorner(null);

        const initialP = progressFromPointer(
          event.clientX,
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
        event.clientX,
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
      enabled,
      hoverCorner,
      onBeginDrag,
      onDragProgress,
      totalSpreads,
    ],
  );

  const finishPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
      const session = sessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;
      sessionRef.current = null;
      setIsDraggingUI(false);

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
    [computeSideFromClientX, onClickSide, onEndDrag],
  );

  const handlePointerLeave = useCallback(() => {
    setHoverCorner(null);
  }, []);

  return {
    hoverCorner,
    isDraggingUI,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => finishPointer(e, false),
      onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) =>
        finishPointer(e, true),
      onPointerLeave: handlePointerLeave,
    },
  };
}
