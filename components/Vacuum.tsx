"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
} from "framer-motion";
import { SKILLS_COPY } from "@/data/skills";
import { SKILLS_EASE, VACUUM_SPRING } from "@/lib/skillsMotion";
import type { VacuumState } from "@/types/skills";
import { VacuumBubble } from "@/components/VacuumBubble";

export interface VacuumProps {
  state: VacuumState;
  x?: number;
  y?: number;
  wheelSpinDeg?: number;
  intakePulseCount?: number;
  bubbleText?: string;
  showBubble?: boolean;
  imageSrc?: string;
  reducedMotion?: boolean;
  onClean: () => void;
}

const DUST_PUFFS = [
  { id: "puff-1", size: 8, color: "#E9E3DA", top: "44%", delay: 0, dx: 24, dy: -8 },
  { id: "puff-2", size: 6, color: "#D8D0C4", top: "54%", delay: 0.16, dx: 30, dy: -2 },
  { id: "puff-3", size: 10, color: "#E9E3DA", top: "49%", delay: 0.32, dx: 28, dy: -13 },
  { id: "puff-4", size: 5, color: "#D8D0C4", top: "59%", delay: 0.48, dx: 22, dy: -5 },
] as const;

export function Vacuum({
  state,
  x,
  y: _y,
  wheelSpinDeg = 0,
  intakePulseCount = 0,
  bubbleText = SKILLS_COPY.vacuumWaitingBubble,
  showBubble,
  imageSrc,
  reducedMotion = false,
  onClean,
}: VacuumProps) {
  const prefersReduced = useReducedMotion();
  const isReduced = Boolean(reducedMotion || prefersReduced);
  const [failedImageSrc, setFailedImageSrc] = useState<string | null>(null);
  const [loadedImageSrc, setLoadedImageSrc] = useState<string | null>(null);
  const canisterControls = useAnimationControls();
  const prevIntakePulseRef = useRef<number>(intakePulseCount);
  const useSvg = !imageSrc || failedImageSrc === imageSrc;
  const imgLoaded = Boolean(imageSrc && loadedImageSrc === imageSrc);

  const isVisible = state !== "hidden";
  const isWaiting = state === "waiting";
  const isCleaning = state === "cleaning";
  const bubbleVisible = showBubble ?? isWaiting;
  const isCleanedBubble =
    bubbleVisible && bubbleText === SKILLS_COPY.vacuumCleanedBubble;
  const isActivelyCleaning = isCleaning && !isCleanedBubble;

  useEffect(() => {
    if (
      !isReduced &&
      isActivelyCleaning &&
      intakePulseCount > 0 &&
      intakePulseCount !== prevIntakePulseRef.current
    ) {
      canisterControls.start({
        scaleX: [1, 1.055, 0.975, 1],
        scaleY: [1, 0.945, 1.03, 1],
        transition: { duration: 0.24, ease: SKILLS_EASE },
      });
    }
    prevIntakePulseRef.current = intakePulseCount;
  }, [canisterControls, intakePulseCount, isActivelyCleaning, isReduced]);

  if (isReduced) {
    return null;
  }

  const hasX = typeof x === "number" && Number.isFinite(x);
  void _y;

  // Always anchor to bottom-1.5 so the full 120px-200px 3:2 vacuum fits inside the canvas
  // without bottom clipping, while horizontal sweep uses x via translate3d.
  const positionClass = hasX ? "left-0 bottom-1.5" : "right-6 bottom-1.5";
  const transformStyle = hasX ? `translate3d(calc(${x}px - 50%), 0, 0)` : undefined;
  const bubbleAnchorClass = `${useSvg ? "bottom-[78%]" : "bottom-full mb-2"} ${
    hasX ? "left-[66%] -translate-x-1/2" : "right-0"
  }`;

  return (
    <AnimatePresence>
      {isVisible ? (
        <div
          className={`pointer-events-none absolute z-[35] aspect-[3/2] w-[120px] sm:w-[160px] lg:w-[200px] ${positionClass}`}
          style={{
            transform: transformStyle,
          }}
        >
          {/* Speech bubble anchored cleanly above the canister dome */}
          <div className={`pointer-events-none absolute z-[36] ${bubbleAnchorClass}`}>
            <VacuumBubble
              text={bubbleText}
              visible={bubbleVisible}
              reducedMotion={isReduced}
              align={hasX ? "center" : "right"}
            />
          </div>

          <motion.button
            type="button"
            aria-label={SKILLS_COPY.vacuumAriaLabel}
            onClick={onClean}
            initial={{ x: 140, y: 10, scale: 0.88, opacity: 0 }}
            animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            exit={{
              x: 36,
              y: 8,
              scale: 0.9,
              opacity: 0,
              transition: { duration: 0.18, ease: SKILLS_EASE },
            }}
            transition={VACUUM_SPRING}
            whileHover={isWaiting ? { y: -2 } : undefined}
            whileTap={isWaiting ? { scale: 0.96 } : undefined}
            className={`pointer-events-auto relative z-[35] block h-full w-full rounded-2xl border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A13] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] ${
              isWaiting ? "cursor-pointer" : "cursor-default"
            }`}
          >
            {/* Subtle soft flat contact shadow right beneath the canister/wheels */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[16%] left-[49%] z-0 h-[8%] w-[42%] rounded-full bg-[#14110F]/12"
            />

            {/* Flat dust puffs trailing behind the exhaust while cleaning */}
            {isActivelyCleaning ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-[-6px] top-0 z-[1] h-full w-8 overflow-visible"
              >
                {DUST_PUFFS.map((puff) => (
                  <motion.span
                    key={puff.id}
                    className="absolute left-0 rounded-full"
                    style={{
                      width: puff.size,
                      height: puff.size,
                      top: puff.top,
                      backgroundColor: puff.color,
                    }}
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
                    animate={{
                      x: [0, puff.dx * 0.55, puff.dx],
                      y: [0, puff.dy * 0.5, puff.dy],
                      scale: [0.45, 1.1, 0.25],
                      opacity: [0, 0.95, 0],
                    }}
                    transition={{
                      duration: 0.65,
                      delay: puff.delay,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                  />
                ))}
              </div>
            ) : null}

            {/* Idle breathing scale container */}
            <motion.div
              className="relative z-[1] h-full w-full"
              animate={
                isWaiting
                  ? { scale: [1, 1.025, 1] }
                  : { scale: 1 }
              }
              transition={
                isWaiting
                  ? {
                      duration: 2.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
                  : { duration: 0.18, ease: SKILLS_EASE }
              }
            >
              {!useSvg && imageSrc ? (
                <motion.div
                  className="h-full w-full"
                  style={{ transformOrigin: "center bottom" }}
                  animate={canisterControls}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageSrc}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onLoad={() => setLoadedImageSrc(imageSrc)}
                    onError={() => setFailedImageSrc(imageSrc)}
                    className={`pointer-events-none h-full w-full select-none object-contain transition-opacity duration-150 ${
                      imgLoaded ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </motion.div>
              ) : (
                <svg
                  viewBox="0 0 150 100"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none h-full w-full select-none overflow-visible"
                >
                  {/* Far rear orange wheel */}
                  <motion.g
                    style={{
                      transformBox: "fill-box",
                      transformOrigin: "center",
                    }}
                    animate={
                      isCleaning
                        ? { rotate: wheelSpinDeg }
                        : isWaiting
                          ? { rotate: [-4, 4, -4] }
                          : { rotate: 0 }
                    }
                    transition={
                      isCleaning
                        ? { duration: 0 }
                        : isWaiting
                          ? {
                              duration: 2.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                          : { duration: 0.15 }
                    }
                  >
                    <circle cx="126" cy="71" r="5.8" fill="#FF6A13" />
                    <path
                      d="M 122 67.6 A 4.8 4.8 0 0 1 129.4 67 A 4.5 4.5 0 0 0 122.4 69 Z"
                      fill="#FFFDF8"
                    />
                    <circle cx="126" cy="71" r="2.2" fill="#14110F" />
                    <circle cx="126" cy="67.2" r="0.65" fill="#14110F" />
                    <circle cx="129.3" cy="72.9" r="0.65" fill="#14110F" />
                    <circle cx="122.7" cy="72.9" r="0.65" fill="#14110F" />
                    <circle cx="126" cy="71" r="0.9" fill="#2A2A2A" />
                  </motion.g>

                  {/* Curved flexible hose, angled wand, and flat floor nozzle pointing LEFT */}
                  <motion.g
                    style={{ transformOrigin: "76px 53px" }}
                    animate={
                      isActivelyCleaning
                        ? {
                            rotate: [-5, 5, -4, 4.5, -5],
                            y: [0, -1.2, 0.6, -0.9, 0],
                          }
                        : isWaiting
                          ? { rotate: [-2.2, 2.2, -2.2], y: 0 }
                          : { rotate: 0, y: 0 }
                    }
                    transition={
                      isActivelyCleaning
                        ? {
                            duration: 0.28,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }
                        : isWaiting
                          ? {
                              duration: 2.8,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                          : { duration: 0.15 }
                    }
                  >
                    {/* Flat floor nozzle pointing LEFT */}
                    <path
                      d="M 14.5 69.6 L 28.8 74.8 L 43.4 68.8 L 43.4 73.6 L 28.8 79.6 L 14.5 74.2 Z"
                      fill="#14110F"
                    />
                    <path
                      d="M 28.8 74.8 L 43.4 68.8 L 43.4 73.6 L 28.8 79.6 Z"
                      fill="#2A2A2A"
                    />
                    <path
                      d="M 14.5 69.6 L 28.8 64 L 43.4 68.8 L 28.8 74.8 Z"
                      fill="#2A2A2A"
                    />
                    <path
                      d="M 17.6 69.4 L 28.6 65 L 34.8 67 L 29.2 66.2 L 19.4 70 Z"
                      fill="#FFFDF8"
                    />
                    {/* Orange front bumper tab */}
                    <rect
                      x="13.8"
                      y="70.4"
                      width="1.9"
                      height="3.4"
                      rx="0.95"
                      fill="#FF6A13"
                    />
                    {/* Swivel neck */}
                    <ellipse cx="30" cy="68" rx="2.8" ry="1.4" fill="#14110F" />
                    <circle cx="30" cy="66.4" r="2.2" fill="#14110F" />
                    <path
                      d="M 28.2 65.8 A 2 2 0 0 1 31.6 65 A 1.8 1.8 0 0 0 28.8 67.4 Z"
                      fill="#2A2A2A"
                    />

                    {/* Straight angled wand */}
                    <path
                      d="M 28.6 65.8 L 47.2 25.4 L 51.2 27.2 L 32.2 67.4 Z"
                      fill="#14110F"
                    />
                    <path
                      d="M 29.4 65.2 L 47.8 25.8 L 49.6 26.6 L 30.8 66.2 Z"
                      fill="#2A2A2A"
                    />
                    <path
                      d="M 32.6 59.4 L 45.6 31.2 L 46.4 31.6 L 33.4 59.8 Z"
                      fill="#FFFDF8"
                    />

                    {/* Curved flexible hose */}
                    <path
                      d="M 47.2 25.4 C 50.4 18.4, 59.4 18.4, 63.4 27.4 C 67 35.6, 68.8 46.2, 76.8 51.8 L 74.2 56.2 C 64.6 49.8, 62.2 38.2, 58.6 29.6 C 56.2 23.8, 52.6 24, 51.2 27.2 Z"
                      fill="#14110F"
                    />
                    <path
                      d="M 48 25.8 C 51.2 19.2, 58.8 19.4, 62.2 27.6 C 65.4 35.2, 67.2 45.4, 75 51.2 L 73.8 52.6 C 65.8 46.8, 63.8 36.4, 60.6 28.6 C 57.8 22, 52.8 21.8, 49.8 26.6 Z"
                      fill="#2A2A2A"
                    />
                    <path
                      d="M 49.4 23.8 C 51.2 21, 54 20.2, 56.6 21 C 54.4 21.4, 51.8 22.4, 50.2 24.6 Z"
                      fill="#FFFDF8"
                    />
                  </motion.g>

                  {/* Main rounded near-black canister body */}
                  <motion.g
                    style={{
                      transformBox: "fill-box",
                      transformOrigin: "center bottom",
                    }}
                    animate={canisterControls}
                  >
                    {/* Front hose collar ring */}
                    <ellipse
                      cx="77.6"
                      cy="52.6"
                      rx="5.4"
                      ry="8.8"
                      transform="rotate(-18 77.6 52.6)"
                      fill="#2A2A2A"
                    />
                    <ellipse
                      cx="76.4"
                      cy="53"
                      rx="3.4"
                      ry="6.2"
                      transform="rotate(-18 76.4 53)"
                      fill="#14110F"
                    />

                    {/* Primary rounded canister body */}
                    <path
                      d="M 75.4 53.2 C 75.4 40.2, 87.4 33.4, 104.4 33.4 C 122.2 33.4, 134.4 41.6, 134.4 54.4 C 134.4 67.6, 121.8 74.2, 103.8 74.2 C 87.6 74.2, 75.4 66.2, 75.4 53.2 Z"
                      fill="#14110F"
                    />

                    {/* Charcoal cel-shaded upper dome */}
                    <path
                      d="M 77.6 49.2 C 80 38.8, 90.6 33.4, 104.4 33.4 C 120.8 33.4, 132.4 40.6, 133.8 51.6 C 127.2 56.2, 117.2 58.6, 104.6 58.6 C 91.4 58.6, 82 54.6, 77.6 49.2 Z"
                      fill="#2A2A2A"
                    />

                    {/* Cream top highlight shape */}
                    <path
                      d="M 90.2 39.6 C 93.8 37, 99.4 36, 105.2 36.6 C 107.2 36.8, 107.4 38, 105.4 38.4 C 100.4 39.4, 95.4 40.2, 91.6 41.4 C 89.6 42, 88.8 40.6, 90.2 39.6 Z"
                      fill="#FFFDF8"
                    />

                    {/* Top rounded carry handle */}
                    <path
                      d="M 96.4 36 C 97.4 28.2, 114.6 28.2, 116.4 36.6 L 111.4 37.4 C 110.2 32.6, 101.8 32.6, 100.8 36.6 Z"
                      fill="#14110F"
                    />
                    <path
                      d="M 97.4 35.6 C 98.8 28.8, 113.8 28.8, 115.6 36 L 113.4 36.4 C 111.8 31, 100.8 31, 99.2 36 Z"
                      fill="#2A2A2A"
                    />
                    <path
                      d="M 101.8 30.8 C 105.2 29.8, 109.2 30.2, 111.8 31.8 C 109.2 31.2, 105.2 31, 101.8 31.8 Z"
                      fill="#FFFDF8"
                    />

                    {/* Two small friendly cream dot eyes with periodic blink */}
                    <motion.ellipse
                      cx="83.6"
                      cy="48.2"
                      rx="1.6"
                      ry="1.6"
                      fill="#FFFDF8"
                      style={{
                        transformBox: "fill-box",
                        transformOrigin: "center",
                      }}
                      animate={{ scaleY: [1, 1, 0.12, 1, 1] }}
                      transition={{
                        duration: 4.2,
                        repeat: Infinity,
                        times: [0, 0.89, 0.925, 0.96, 1],
                        ease: "easeInOut",
                      }}
                    />
                    <motion.ellipse
                      cx="90.2"
                      cy="49.4"
                      rx="1.6"
                      ry="1.6"
                      fill="#FFFDF8"
                      style={{
                        transformBox: "fill-box",
                        transformOrigin: "center",
                      }}
                      animate={{ scaleY: [1, 1, 0.12, 1, 1] }}
                      transition={{
                        duration: 4.2,
                        repeat: Infinity,
                        times: [0, 0.89, 0.925, 0.96, 1],
                        ease: "easeInOut",
                      }}
                    />
                  </motion.g>

                  {/* Front orange wheel */}
                  <motion.g
                    style={{
                      transformBox: "fill-box",
                      transformOrigin: "center",
                    }}
                    animate={
                      isCleaning
                        ? { rotate: wheelSpinDeg }
                        : isWaiting
                          ? { rotate: [-4, 4, -4] }
                          : { rotate: 0 }
                    }
                    transition={
                      isCleaning
                        ? { duration: 0 }
                        : isWaiting
                          ? {
                              duration: 2.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                          : { duration: 0.15 }
                    }
                  >
                    <circle cx="106.8" cy="72.6" r="7.4" fill="#FF6A13" />
                    <path
                      d="M 101.6 68.4 A 5.8 5.8 0 0 1 111 67.6 A 5.6 5.6 0 0 0 102 70 Z"
                      fill="#FFFDF8"
                    />
                    <circle cx="106.8" cy="72.6" r="2.7" fill="#14110F" />
                    {/* Subtle radial lug dots so rotation reads crisply */}
                    <circle cx="106.8" cy="67.8" r="0.75" fill="#14110F" />
                    <circle cx="111.6" cy="72.6" r="0.75" fill="#14110F" />
                    <circle cx="106.8" cy="77.4" r="0.75" fill="#14110F" />
                    <circle cx="102.0" cy="72.6" r="0.75" fill="#14110F" />
                    <circle cx="106.8" cy="72.6" r="1.0" fill="#2A2A2A" />
                  </motion.g>
                </svg>
              )}
            </motion.div>
          </motion.button>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export default Vacuum;
