"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { motion, useAnimationControls, type MotionValue } from "framer-motion";
import {
  ArrowUpRight,
  Binary,
  Code2,
  Network,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import { socials } from "@/data/site";
import type { SkillLucideFallback } from "@/data/skillLogoMap";
import type { TileBinding } from "@/hooks/useZeroGravity";
import { getBurstBase } from "@/lib/skillColors";
import { resolveSkillLogo } from "@/lib/skillLogos";
import { SKILLS_EASE, TILE_SPRING, tilePopVariants } from "@/lib/skillsMotion";
import { shouldRenderTodoValue } from "@/lib/todo";
import type {
  Point2D,
  SkillItem,
  SkillSurpriseEvent,
  TileSlot,
} from "@/types/skills";

const TAP_MAX_DIST_PX = 6;
const TAP_MAX_TIME_MS = 250;

const LUCIDE_FALLBACK_ICONS: Record<SkillLucideFallback, LucideIcon> = {
  Network,
  Webhook,
  Binary,
  Code2,
};

interface PointerTrackSession {
  x: number;
  y: number;
  timestamp: number;
  pointerType: string;
  pointerId: number;
  maxDist: number;
  didNotifyDrag: boolean;
  touchHoldTimer: number | null;
  cleanup: () => void;
}

export interface SkillTileProps {
  skill: SkillItem;
  index: number;
  slot: TileSlot;
  binding?: TileBinding;
  getCenter?: (id: string) => Point2D;
  setHovered?: (id: string | null) => void;
  autoLayout?: boolean;
  scrollProgress?: MotionValue<number>;
  dragConstraintsRef?: RefObject<HTMLElement | null>;
  canvasWidth?: number;
  controlsClearanceTop?: number;
  messTop?: number;
  resetSignal?: number;
  reducedMotion?: boolean;
  isDragging?: boolean;
  onDragStart?: (skillId: string) => void;
  onDragEnd?: (skillId: string) => void;
  onSurprise?: (event: SkillSurpriseEvent) => void;
  onHoverStart?: (skill: SkillItem, slot: TileSlot, isTouch?: boolean) => void;
  onHoverEnd?: (skill: SkillItem) => void;
  onFocusSkill?: (skill: SkillItem, slot: TileSlot) => void;
  onBlurSkill?: (skill: SkillItem) => void;
}

export function SkillTile({
  skill,
  index,
  slot,
  binding,
  getCenter,
  setHovered,
  reducedMotion = false,
  isDragging: isDraggingProp = false,
  onDragStart,
  onDragEnd,
  onSurprise,
  onHoverStart,
  onHoverEnd,
  onFocusSkill,
  onBlurSkill,
}: SkillTileProps) {
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const popControls = useAnimationControls();
  const pulseControls = useAnimationControls();

  const pointerSessionRef = useRef<PointerTrackSession | null>(null);
  const shouldSuppressClickRef = useRef(false);
  const suppressClickRef = useRef(false);
  const lastTapPointerTypeRef = useRef<string | null>(null);
  const pointerEnteredRef = useRef(false);
  const pointerLeftRef = useRef(false);
  const touchHoverGuardRef = useRef(false);
  const clearTimerRef = useRef<number | null>(null);
  const suppressResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
      if (suppressResetTimerRef.current !== null) {
        window.clearTimeout(suppressResetTimerRef.current);
      }
      if (pointerSessionRef.current) {
        pointerSessionRef.current.cleanup();
        pointerSessionRef.current = null;
      }
    };
  }, []);

  const isInkTone = skill.tileTone === "ink";
  const resolvedLogo = resolveSkillLogo(skill.id, undefined, skill.tileTone);
  const logoSrc = skill.logo ?? resolvedLogo.src;
  const showLogo = Boolean(logoSrc) && failedLogo !== logoSrc;
  const FallbackIcon = resolvedLogo.fallbackIcon
    ? LUCIDE_FALLBACK_ICONS[resolvedLogo.fallbackIcon]
    : null;

  const linkUrl = skill.link ? socials[skill.link] : undefined;
  const hasValidLink = Boolean(
    skill.link && linkUrl && shouldRenderTodoValue(linkUrl)
  );

  const paddedIndex = String(index + 1).padStart(2, "0");
  const labelText = `${paddedIndex} ${skill.name.toLowerCase()}`;
  const labelOffsetTop =
    slot.labelY > slot.y ? slot.labelY - slot.y : slot.size + 8;
  const logoSize = Math.max(22, Math.round(slot.size * 0.56));
  const fallbackIconSize = Math.max(18, Math.round(slot.size * 0.46));
  const glyphFontSize = Math.max(16, Math.round(slot.size * 0.34));
  const labelMaxWidth =
    slot.size + (slot.size <= 52 ? 18 : slot.size <= 56 ? 28 : 42);

  const scheduleFlagReset = useCallback((fn: () => void, delayMs: number) => {
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
    }
    clearTimerRef.current = window.setTimeout(() => {
      clearTimerRef.current = null;
      fn();
    }, delayMs);
  }, []);

  const triggerSurprise = useCallback(() => {
    if (!reducedMotion) {
      popControls.stop();
      popControls.set("idle");
      void popControls.start("pop");

      pulseControls.stop();
      pulseControls.set({ scale: 1 });
      void pulseControls.start({
        scale: [1, 1.12, 1],
        transition: { duration: 0.3, ease: SKILLS_EASE },
      });
    }

    const center = getCenter?.(skill.id) ?? {
      x: slot.x + slot.size / 2,
      y: slot.y + slot.size / 2,
    };

    onSurprise?.({
      id: skill.id,
      x: center.x,
      y: center.y,
      colorHex: getBurstBase(skill.id),
      skillId: skill.id,
      skill,
    });
  }, [
    getCenter,
    onSurprise,
    popControls,
    pulseControls,
    reducedMotion,
    skill,
    slot.size,
    slot.x,
    slot.y,
  ]);

  const handleWrapperPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      binding?.onPointerDown(event);

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      if (pointerSessionRef.current) {
        pointerSessionRef.current.cleanup();
        pointerSessionRef.current = null;
      }
      if (suppressResetTimerRef.current !== null) {
        window.clearTimeout(suppressResetTimerRef.current);
        suppressResetTimerRef.current = null;
      }

      shouldSuppressClickRef.current = false;
      suppressClickRef.current = false;
      lastTapPointerTypeRef.current = event.pointerType || "mouse";
      if (event.pointerType === "touch") {
        touchHoverGuardRef.current = true;
      }

      const session: PointerTrackSession = {
        x: event.clientX,
        y: event.clientY,
        timestamp: performance.now(),
        pointerType: event.pointerType || "mouse",
        pointerId: event.pointerId,
        maxDist: 0,
        didNotifyDrag: false,
        touchHoldTimer: null,
        cleanup: () => {},
      };

      const startDragTracking = () => {
        if (session.didNotifyDrag) return;
        session.didNotifyDrag = true;
        onDragStart?.(skill.id);
      };

      if (session.pointerType === "touch" && !reducedMotion) {
        session.touchHoldTimer = window.setTimeout(() => {
          session.touchHoldTimer = null;
          if (pointerSessionRef.current === session && session.maxDist <= 8) {
            startDragTracking();
          }
        }, 200);
      }

      const onWindowPointerMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== session.pointerId) return;
        const dist = Math.hypot(
          moveEvent.clientX - session.x,
          moveEvent.clientY - session.y
        );
        if (dist > session.maxDist) {
          session.maxDist = dist;
        }
        if (session.pointerType === "touch") {
          if (dist > 8 && session.touchHoldTimer !== null) {
            window.clearTimeout(session.touchHoldTimer);
            session.touchHoldTimer = null;
          }
        } else if (!reducedMotion && dist >= TAP_MAX_DIST_PX) {
          startDragTracking();
        }
      };

      const finishPointer = (endEvent: PointerEvent, cancelled: boolean) => {
        if (endEvent.pointerId !== session.pointerId) return;
        const dist = Math.hypot(
          endEvent.clientX - session.x,
          endEvent.clientY - session.y
        );
        const maxDist = Math.max(session.maxDist, dist);
        const heldMs = performance.now() - session.timestamp;
        const wasDragging = session.didNotifyDrag;

        session.cleanup();
        if (pointerSessionRef.current === session) {
          pointerSessionRef.current = null;
        }

        if (wasDragging) {
          onDragEnd?.(skill.id);
        }

        if (
          cancelled ||
          maxDist >= TAP_MAX_DIST_PX ||
          heldMs >= TAP_MAX_TIME_MS
        ) {
          shouldSuppressClickRef.current = true;
          suppressResetTimerRef.current = window.setTimeout(() => {
            suppressResetTimerRef.current = null;
            shouldSuppressClickRef.current = false;
          }, 120);
        }
      };

      const onWindowPointerUp = (upEvent: PointerEvent) =>
        finishPointer(upEvent, false);
      const onWindowPointerCancel = (cancelEvent: PointerEvent) =>
        finishPointer(cancelEvent, true);

      session.cleanup = () => {
        if (session.touchHoldTimer !== null) {
          window.clearTimeout(session.touchHoldTimer);
          session.touchHoldTimer = null;
        }
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerUp);
        window.removeEventListener("pointercancel", onWindowPointerCancel);
      };

      pointerSessionRef.current = session;
      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerUp);
      window.addEventListener("pointercancel", onWindowPointerCancel);
    },
    [binding, onDragEnd, onDragStart, reducedMotion, skill.id]
  );

  const handleWrapperClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        lastTapPointerTypeRef.current = null;
        return;
      }

      if (shouldSuppressClickRef.current) {
        shouldSuppressClickRef.current = false;
        lastTapPointerTypeRef.current = null;
        if (suppressResetTimerRef.current !== null) {
          window.clearTimeout(suppressResetTimerRef.current);
          suppressResetTimerRef.current = null;
        }
        return;
      }

      const activeSession = pointerSessionRef.current;
      if (activeSession) {
        const dist = Math.hypot(
          event.clientX - activeSession.x,
          event.clientY - activeSession.y
        );
        const maxDist = Math.max(activeSession.maxDist, dist);
        const heldMs = performance.now() - activeSession.timestamp;
        activeSession.cleanup();
        pointerSessionRef.current = null;
        if (maxDist >= TAP_MAX_DIST_PX || heldMs >= TAP_MAX_TIME_MS) {
          lastTapPointerTypeRef.current = null;
          return;
        }
      }

      const pointerType = lastTapPointerTypeRef.current;
      lastTapPointerTypeRef.current = null;

      triggerSurprise();

      if (pointerType === "touch" && hasValidLink) {
        onHoverStart?.(skill, slot, true);
      }
    },
    [hasValidLink, onHoverStart, skill, slot, triggerSurprise]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        if (!event.repeat) {
          suppressClickRef.current = true;
          scheduleFlagReset(() => {
            suppressClickRef.current = false;
          }, 50);
          triggerSurprise();
        }
      } else if (event.key === " ") {
        event.preventDefault();
        if (!event.repeat) {
          suppressClickRef.current = true;
          triggerSurprise();
        }
      }
    },
    [scheduleFlagReset, triggerSurprise]
  );

  const handleKeyUp = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === " ") {
        scheduleFlagReset(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    },
    [scheduleFlagReset]
  );

  const handlePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === "touch") {
        touchHoverGuardRef.current = true;
        return;
      }
      touchHoverGuardRef.current = false;
      pointerEnteredRef.current = true;
      pointerLeftRef.current = false;
      setHovered?.(skill.id);
      onHoverStart?.(skill, slot, false);
    },
    [onHoverStart, setHovered, skill, slot]
  );

  const handleMouseEnter = useCallback(() => {
    if (pointerEnteredRef.current || touchHoverGuardRef.current) {
      touchHoverGuardRef.current = false;
      return;
    }
    setHovered?.(skill.id);
    onHoverStart?.(skill, slot, false);
  }, [onHoverStart, setHovered, skill, slot]);

  const handlePointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.pointerType === "touch") {
        return;
      }
      pointerEnteredRef.current = false;
      pointerLeftRef.current = true;
      setHovered?.(null);
      onHoverEnd?.(skill);
    },
    [onHoverEnd, setHovered, skill]
  );

  const handleMouseLeave = useCallback(() => {
    if (pointerLeftRef.current) {
      pointerLeftRef.current = false;
      return;
    }
    if (touchHoverGuardRef.current) {
      touchHoverGuardRef.current = false;
      return;
    }
    pointerEnteredRef.current = false;
    setHovered?.(null);
    onHoverEnd?.(skill);
  }, [onHoverEnd, setHovered, skill]);

  const handleFocus = useCallback(() => {
    setHovered?.(skill.id);
    onFocusSkill?.(skill, slot);
  }, [onFocusSkill, setHovered, skill, slot]);

  const handleBlur = useCallback(() => {
    setHovered?.(null);
    onBlurSkill?.(skill);
  }, [onBlurSkill, setHovered, skill]);

  return (
    <div
      ref={binding?.ref}
      onPointerDown={handleWrapperPointerDown}
      onClick={handleWrapperClick}
      style={{
        width: slot.size,
        height: slot.size,
        transform: `translate3d(${slot.x}px, ${slot.y}px, 0)`,
      }}
      className={[
        "absolute left-0 top-0 select-none touch-pan-y",
        isDraggingProp ? "z-[30]" : "z-[10]",
      ].join(" ")}
    >
      <div
        style={{ transform: "rotate(var(--tile-angle, 0deg))" }}
        className="h-full w-full"
      >
        <motion.button
          type="button"
          aria-label={skill.name}
          data-skill-id={skill.id}
          whileHover={
            reducedMotion || isDraggingProp
              ? undefined
              : { y: -3, scale: 1.04 }
          }
          whileTap={
            reducedMotion || isDraggingProp
              ? undefined
              : { scaleX: 1.05, scaleY: 0.94 }
          }
          transition={TILE_SPRING}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={[
            "relative flex h-full w-full items-center justify-center rounded-[18px] bg-transparent p-0 touch-pan-y",
            "focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2",
            isDraggingProp
              ? "cursor-grabbing"
              : reducedMotion
                ? "cursor-pointer"
                : "cursor-grab",
          ].join(" ")}
        >
          <motion.div
            className="pointer-events-none h-full w-full"
            initial={{ scale: 1 }}
            animate={reducedMotion ? { scale: 1 } : pulseControls}
          >
            <motion.div
              variants={tilePopVariants}
              initial="idle"
              animate={reducedMotion ? "idle" : popControls}
              className={[
                "pointer-events-none relative flex h-full w-full items-center justify-center rounded-[18px]",
                isInkTone
                  ? [
                      "border-0 bg-[#14110F] text-[#FFFDF8]",
                      isDraggingProp
                        ? "shadow-[0_6px_0_rgba(20,17,15,0.28)]"
                        : "shadow-[0_3px_0_rgba(20,17,15,0.22)]",
                    ].join(" ")
                  : [
                      "border-[1.5px] border-[rgba(20,17,15,0.14)] bg-[#FFFDF8] text-[#14110F]",
                      isDraggingProp
                        ? "shadow-[0_6px_0_rgba(20,17,15,0.18)]"
                        : "shadow-[0_3px_0_rgba(20,17,15,0.12)]",
                    ].join(" "),
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className={[
                  "pointer-events-none absolute inset-0 overflow-hidden",
                  isInkTone ? "rounded-[18px]" : "rounded-[16.5px]",
                ].join(" ")}
              >
                <span
                  className={[
                    "block h-[2px] w-full",
                    isInkTone ? "bg-[#FFFDF8]/12" : "bg-white/70",
                  ].join(" ")}
                />
              </span>

              {showLogo && logoSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={logoSrc}
                  alt=""
                  draggable={false}
                  onError={() => setFailedLogo(logoSrc)}
                  style={{ width: logoSize, height: logoSize }}
                  className="pointer-events-none select-none object-contain"
                />
              ) : FallbackIcon ? (
                <FallbackIcon
                  aria-hidden="true"
                  size={fallbackIconSize}
                  strokeWidth={2}
                  className="pointer-events-none select-none"
                />
              ) : (
                <span
                  aria-hidden="true"
                  style={{ fontSize: glyphFontSize }}
                  className="pointer-events-none select-none font-mono font-bold leading-none tracking-tight"
                >
                  {skill.glyph}
                </span>
              )}

              {hasValidLink && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] border-[#14110F] bg-[#FFFDF8] text-[#14110F] shadow-[0_1.5px_0_#14110F]"
                >
                  <ArrowUpRight size={10} strokeWidth={2.5} />
                </span>
              )}
            </motion.div>
          </motion.div>
        </motion.button>
      </div>

      <span
        aria-hidden="true"
        style={{ top: labelOffsetTop, width: labelMaxWidth }}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 line-clamp-2 text-center font-mono text-[11px] leading-[1.18] tracking-[0.01em] text-[#14110F]/80 select-none lg:tracking-[0.03em]"
      >
        {labelText}
      </span>
    </div>
  );
}

export default SkillTile;
