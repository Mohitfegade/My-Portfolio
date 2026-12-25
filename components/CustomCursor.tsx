"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { useMouse } from "@/hooks/useMouse";
import { MOTION_SPRING, MOUSE_SPRING_CONFIG } from "@/lib/motion";

export interface CustomCursorProps {
  enabled?: boolean;
}

type CursorVariant = "default" | "interactive" | "view";

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], input, summary';
const VIEW_SELECTOR = '[data-cursor="view"]';
const CURSOR_ACTIVE_CLASS = "custom-cursor-active";
const CURSOR_STYLE_ATTR = "data-custom-cursor";

const RING_SIZE: Record<CursorVariant, number> = {
  default: 32,
  interactive: 48,
  view: 68,
};

const RING_CLASSES: Record<CursorVariant, string> = {
  default: "border-ink/45 bg-transparent",
  interactive: "border-accent/80 bg-accent/10",
  view: "border-accent bg-accent shadow-sm",
};

function detectTouchDevice(): boolean {
  if (typeof window === "undefined") return true;
  const coarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
  const hasTouchStart = "ontouchstart" in window;
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;
  return coarsePointer || hasTouchStart || maxTouchPoints > 0;
}

function resolveCursorVariant(target: EventTarget | null): CursorVariant {
  if (!(target instanceof Element)) return "default";
  if (target.closest(VIEW_SELECTOR)) return "view";
  if (target.closest(INTERACTIVE_SELECTOR)) return "interactive";
  return "default";
}

interface ActiveCursorPoint {
  x: number;
  y: number;
  target: EventTarget | null;
}

interface ActiveCustomCursorProps {
  initialPoint: ActiveCursorPoint;
}

function ActiveCustomCursor({ initialPoint }: ActiveCustomCursorProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [variant, setVariant] = useState<CursorVariant>(() =>
    resolveCursorVariant(initialPoint.target),
  );

  const rawX = useMotionValue(initialPoint.x);
  const rawY = useMotionValue(initialPoint.y);
  const ringX = useSpring(rawX, MOUSE_SPRING_CONFIG);
  const ringY = useSpring(rawY, MOUSE_SPRING_CONFIG);

  useEffect(() => {
    rawX.jump(initialPoint.x);
    rawY.jump(initialPoint.y);
    ringX.jump(initialPoint.x);
    ringY.jump(initialPoint.y);

    const updateFromPosition = (
      clientX: number,
      clientY: number,
      target: EventTarget | null,
    ) => {
      rawX.set(clientX);
      rawY.set(clientY);
      setIsVisible(true);
      const nextVariant = resolveCursorVariant(target);
      setVariant((prev) => (prev === nextVariant ? prev : nextVariant));
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      updateFromPosition(event.clientX, event.clientY, event.target);
    };

    const handleMouseMove = (event: MouseEvent) => {
      updateFromPosition(event.clientX, event.clientY, event.target);
    };

    const handleMouseOver = (event: MouseEvent) => {
      const nextVariant = resolveCursorVariant(event.target);
      setVariant((prev) => (prev === nextVariant ? prev : nextVariant));
    };

    const handleMouseLeave = () => {
      setIsVisible(false);
      setVariant("default");
    };

    const supportsPointerEvents = "PointerEvent" in window;

    if (supportsPointerEvents) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    } else {
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
    }

    document.addEventListener("mouseover", handleMouseOver, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave, { passive: true });
    window.addEventListener("blur", handleMouseLeave);

    return () => {
      if (supportsPointerEvents) {
        window.removeEventListener("pointermove", handlePointerMove);
      } else {
        window.removeEventListener("mousemove", handleMouseMove);
      }
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("blur", handleMouseLeave);
    };
  }, [initialPoint, rawX, rawY, ringX, ringY]);

  useEffect(() => {
    if (detectTouchDevice()) {
      return;
    }

    const root = document.documentElement;
    const styleEl = document.createElement("style");
    styleEl.setAttribute(CURSOR_STYLE_ATTR, "true");
    styleEl.textContent = `html.${CURSOR_ACTIVE_CLASS}, html.${CURSOR_ACTIVE_CLASS} * { cursor: none !important; }`;

    document.head.appendChild(styleEl);
    root.classList.add(CURSOR_ACTIVE_CLASS);

    return () => {
      root.classList.remove(CURSOR_ACTIVE_CLASS);
      styleEl.remove();
    };
  }, []);

  const ringSize = RING_SIZE[variant];
  const isView = variant === "view";
  const isInteractive = variant === "interactive";

  return (
    <div
      className="fixed top-0 left-0 z-cursor pointer-events-none"
      aria-hidden="true"
    >
      {/* Trailing spring-smoothed ring */}
      <motion.div
        className="fixed top-0 left-0 w-0 h-0 flex items-center justify-center pointer-events-none"
        style={{ x: ringX, y: ringY }}
      >
        <motion.div
          className={`shrink-0 rounded-full border-[1.5px] flex items-center justify-center transition-colors duration-200 ${RING_CLASSES[variant]}`}
          animate={{
            width: ringSize,
            height: ringSize,
            opacity: isVisible ? 1 : 0,
            scale: isVisible ? 1 : 0.75,
          }}
          transition={MOTION_SPRING}
        >
          <AnimatePresence>
            {isView && isVisible && (
              <motion.span
                key="cursor-view-label"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.15 }}
                className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink select-none leading-none"
              >
                View
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Crisp center dot */}
      <motion.div
        className="fixed top-0 left-0 w-0 h-0 flex items-center justify-center pointer-events-none"
        style={{ x: rawX, y: rawY }}
      >
        <motion.div
          className="shrink-0 w-2 h-2 rounded-full bg-accent"
          animate={{
            opacity: isVisible && !isView ? 1 : 0,
            scale: isVisible && !isView ? (isInteractive ? 0.7 : 1) : 0,
          }}
          transition={{ duration: 0.15 }}
        />
      </motion.div>
    </div>
  );
}

export function CustomCursor({ enabled = true }: CustomCursorProps) {
  const { isTouch, prefersReducedMotion } = useMouse();
  const shouldEnable = enabled && !isTouch && !prefersReducedMotion;
  const [initialPoint, setInitialPoint] = useState<ActiveCursorPoint | null>(
    null,
  );
  const hasActivatedRef = useRef(false);

  useEffect(() => {
    if (!shouldEnable || initialPoint || detectTouchDevice()) {
      return;
    }

    const activate = (
      clientX: number,
      clientY: number,
      target: EventTarget | null,
    ) => {
      if (hasActivatedRef.current) return;
      hasActivatedRef.current = true;
      setInitialPoint({ x: clientX, y: clientY, target });
    };

    const handleFirstPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      activate(event.clientX, event.clientY, event.target);
    };

    const handleFirstMouseMove = (event: MouseEvent) => {
      activate(event.clientX, event.clientY, event.target);
    };

    const supportsPointerEvents = "PointerEvent" in window;

    if (supportsPointerEvents) {
      window.addEventListener("pointermove", handleFirstPointerMove, {
        passive: true,
        once: true,
      });
    } else {
      window.addEventListener("mousemove", handleFirstMouseMove, {
        passive: true,
        once: true,
      });
    }

    return () => {
      if (supportsPointerEvents) {
        window.removeEventListener("pointermove", handleFirstPointerMove);
      } else {
        window.removeEventListener("mousemove", handleFirstMouseMove);
      }
    };
  }, [shouldEnable, initialPoint]);

  if (!shouldEnable || !initialPoint) {
    return null;
  }

  return <ActiveCustomCursor initialPoint={initialPoint} />;
}

export default CustomCursor;
