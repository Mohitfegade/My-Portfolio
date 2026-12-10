"use client";

import { memo, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { SCENE_VIEWBOX } from "@/data/projects";
import { studentWalkInVariants, WORK_EASE, WORK_VIEWPORT } from "@/lib/workMotion";
import type { BuildingGlowState, TimeOfDay } from "@/lib/timeOfDay";
import type { Project, WandererState } from "@/types/work";

export interface StudentProps {
  project: Project;
  wanderer: WandererState;
  facing?: boolean;
  index?: number;
  isHovered?: boolean;
  isSelected?: boolean;
  timeOfDay?: TimeOfDay;
  buildingState?: BuildingGlowState;
  isTouch?: boolean;
  reducedMotion?: boolean;
  onHoverStart?: (id: string) => void;
  onHoverEnd?: (id: string) => void;
  onSelect?: (project: Project, triggerEl: HTMLButtonElement | null) => void;
}

const STUDENT_BUILD_SCALE = 1.2;

const STICKER_LABELS: Record<string, string> = {
  grabit: "Gr",
  "gst-platform": "GST",
  uplog: "Up",
  omnistore: "Om",
};

function resolveStickerLabel(project: Project): string {
  return (
    STICKER_LABELS[project.id] ??
    (project.name.trim().slice(0, 2).toUpperCase() || "PR")
  );
}

function StudentComponent({
  project,
  wanderer,
  facing,
  index = 0,
  isHovered = false,
  isSelected = false,
  timeOfDay = "evening",
  buildingState = "idle",
  isTouch = false,
  reducedMotion = false,
  onHoverStart,
  onHoverEnd,
  onSelect,
}: StudentProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const primarySrc = project.character.sprite;
  const fallbackSrc = project.character.placeholderSprite;
  const activeSrc =
    failedSrc === primarySrc && fallbackSrc ? fallbackSrc : primarySrc;

  const isFacingRight = facing ?? wanderer.direction >= 0;
  const scaleDirection = isFacingRight ? 1 : -1;

  const widthPct =
    ((project.character.size.width * STUDENT_BUILD_SCALE) / SCENE_VIEWBOX.width) *
    100;
  const heightPct =
    ((project.character.size.height * STUDENT_BUILD_SCALE) /
      SCENE_VIEWBOX.height) *
    100;
  const leftPct = (wanderer.x / SCENE_VIEWBOX.width) * 100;
  const topPct = (wanderer.y / SCENE_VIEWBOX.height) * 100;

  const isWalking = !reducedMotion && wanderer.mode === "walking";
  const isWaving = !reducedMotion && wanderer.mode === "wave";
  const isActive = isHovered || isSelected;
  const isEvening = timeOfDay === "evening";
  const isStudentActive = buildingState === "active" || isSelected;
  const shouldPulseSticker = isStudentActive && !reducedMotion;

  const spriteFilterParts: string[] = [];
  if (isEvening) {
    spriteFilterParts.push(
      "brightness(0.9)",
      "saturate(1.08)",
      "contrast(1.04)",
      `drop-shadow(${scaleDirection * -1.5}px 0 0 rgba(255, 175, 100, 0.6))`
    );
  }
  if (isStudentActive) {
    spriteFilterParts.push("drop-shadow(0 0 6px rgba(255, 179, 71, 0.45))");
  }
  const spriteFilter =
    spriteFilterParts.length > 0 ? spriteFilterParts.join(" ") : undefined;

  const stickerLabel = resolveStickerLabel(project);
  const isThreeCharSticker = stickerLabel.length >= 3;

  return (
    <div
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: `${widthPct}%`,
        height: `${heightPct}%`,
        zIndex: wanderer.zIndex,
        transform: `translate(-50%, -100%) scale(${wanderer.scale})`,
        transformOrigin: "bottom center",
      }}
      className="pointer-events-auto absolute select-none"
    >
      <motion.div
        className="relative h-full w-full"
        variants={studentWalkInVariants}
        custom={{ index, reducedMotion }}
        initial={reducedMotion ? "visible" : "hidden"}
        whileInView="visible"
        viewport={WORK_VIEWPORT}
      >
        {/* Ground shadow under feet: evening casts longer bluish-purple shadow right; day uses subtle neutral oval */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[0.5%] left-1/2 h-[5.5%] rounded-full ${
            isEvening ? "w-[72%]" : "w-[46%] bg-[var(--ink)]/18"
          }`}
          style={{
            backgroundColor: isEvening
              ? "var(--town-shadow-color, rgba(46, 39, 80, 0.35))"
              : undefined,
            transform: isEvening
              ? `translateX(-22%) skewX(-28deg) scale(${isActive ? 1.08 : 1})`
              : `translateX(-50%) scale(${isActive ? 1.08 : 1})`,
            transition: reducedMotion ? "none" : "transform 180ms ease-out",
          }}
        />

        <button
          type="button"
          data-student-id={project.id}
          aria-label={`Open project: ${project.name}`}
          aria-pressed={isSelected}
          onMouseEnter={() => {
            if (!isTouch) onHoverStart?.(project.id);
          }}
          onMouseLeave={() => {
            if (!isTouch) onHoverEnd?.(project.id);
          }}
          onFocus={() => {
            if (!isTouch) onHoverStart?.(project.id);
          }}
          onBlur={() => {
            if (!isTouch) onHoverEnd?.(project.id);
          }}
          onClick={(event) => onSelect?.(project, event.currentTarget)}
          className="group relative block h-full w-full cursor-pointer rounded-xl bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          {/* Active/hover subtle accent indicator ring at feet */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-[0.5%] left-1/2 h-[6.5%] w-[54%] -translate-x-1/2 rounded-full border-2 border-[var(--accent)] transition-opacity duration-150 ${
              isActive ? "opacity-90" : "opacity-0 group-hover:opacity-60"
            }`}
          />

          {/* Direction flip + cutout animation wrapper (transform/opacity only) */}
          <motion.div
            className="relative h-full w-full"
            style={{ transformOrigin: "bottom center" }}
            animate={
              reducedMotion
                ? {
                    scaleX: scaleDirection,
                    y: 0,
                    rotate: 0,
                    scaleY: 1,
                  }
                : isWalking
                  ? {
                      scaleX: scaleDirection,
                      y: [0, -3, 0, -2.5, 0],
                      rotate: [-2, 0, 2, 0, -2],
                      scaleY: [1, 0.985, 1, 0.99, 1],
                    }
                  : isWaving
                    ? {
                        scaleX: scaleDirection,
                        y: [0, -4, 0],
                        rotate: [0, -3, 3, -2, 0],
                        scaleY: [1, 1.02, 1],
                      }
                    : isActive
                      ? {
                          scaleX: scaleDirection,
                          y: -4,
                          rotate: 0,
                          scaleY: 1.015,
                        }
                      : {
                          scaleX: scaleDirection,
                          y: 0,
                          rotate: 0,
                          scaleY: 1,
                        }
            }
            transition={
              reducedMotion
                ? { duration: 0 }
                : isWalking
                  ? {
                      scaleX: { duration: 0.22, ease: WORK_EASE },
                      y: { duration: 0.62, repeat: Infinity, ease: "easeInOut" },
                      rotate: {
                        duration: 0.9,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                      scaleY: {
                        duration: 0.62,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }
                  : isWaving
                    ? {
                        scaleX: { duration: 0.22, ease: WORK_EASE },
                        y: {
                          duration: 0.75,
                          repeat: Infinity,
                          ease: "easeInOut",
                        },
                        rotate: {
                          duration: 0.95,
                          repeat: Infinity,
                          ease: "easeInOut",
                        },
                        scaleY: {
                          duration: 0.75,
                          repeat: Infinity,
                          ease: "easeInOut",
                        },
                      }
                    : {
                        duration: 0.22,
                        ease: WORK_EASE,
                      }
            }
          >
            <Image
              src={activeSrc}
              alt=""
              fill
              sizes="(min-width: 1024px) 168px, 110px"
              unoptimized={activeSrc.endsWith(".svg")}
              draggable={false}
              onError={() => {
                if (activeSrc === primarySrc && fallbackSrc) {
                  setFailedSrc(primarySrc);
                }
              }}
              style={spriteFilter ? { filter: spriteFilter } : undefined}
              className="pointer-events-none object-contain object-bottom"
            />

            {/* Circular project sticker overlaid on laptop lid (un-mirrored so label stays legible) */}
            <span
              aria-hidden="true"
              style={{
                left: `${project.character.laptopAnchor.x}%`,
                top: `${project.character.laptopAnchor.y}%`,
                transform: `translate(-50%, -50%) scaleX(${scaleDirection})`,
              }}
              className="pointer-events-none absolute h-[13.5%] w-[20.5%]"
            >
              <motion.span
                style={{ backgroundColor: project.color }}
                animate={
                  shouldPulseSticker
                    ? { scale: [1, 1.06, 1], opacity: [0.92, 1, 0.92] }
                    : { scale: 1, opacity: 1 }
                }
                transition={
                  shouldPulseSticker
                    ? {
                        duration: 2.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                    : reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.2, ease: WORK_EASE }
                }
                className={`flex h-full w-full items-center justify-center rounded-full border border-[var(--cream,var(--surface))] font-mono font-bold leading-none text-[#FFFDF8] ${
                  isThreeCharSticker
                    ? "text-[clamp(6.5px,0.56vw,9px)] tracking-tight"
                    : "text-[clamp(7.5px,0.68vw,11px)]"
                }`}
              >
                {stickerLabel}
              </motion.span>
            </span>
          </motion.div>
        </button>
      </motion.div>
    </div>
  );
}

const Student = memo(StudentComponent);
export { Student };
export default Student;
