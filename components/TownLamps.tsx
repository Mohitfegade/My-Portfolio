"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SCENE_VIEWBOX } from "@/data/projects";
import type { TimeOfDay } from "@/lib/timeOfDay";

export interface TownLampsProps {
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
}

const LAMP_POST_XS = [96, 790, 1504] as const;
const FLICKER_LAMP_X = 1504;
const STAGGER_DELAY_MS = 150;

const NEAR_PARALLAX_STYLE: CSSProperties = {
  transform: "translate3d(var(--scene-near-x, 0px), var(--scene-near-y, 0px), 0)",
};

export function TownLamps({
  timeOfDay = "evening",
  reducedMotion = false,
}: TownLampsProps) {
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotion || Boolean(prefersReducedMotion);

  const baseId = useId();
  const poolGradientId = `${baseId}-lamp-pool`;
  const haloGradientId = `${baseId}-lamp-halo`;

  const observerTargetRef = useRef<HTMLDivElement | null>(null);
  const prevTimeRef = useRef<TimeOfDay>(timeOfDay);
  const hasDayToEveningRef = useRef(false);

  const [inView, setInView] = useState(false);
  const [litLamps, setLitLamps] = useState<readonly [boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  useEffect(() => {
    const target = observerTargetRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      const rafId = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const transitionedDayToEvening =
      prevTimeRef.current === "day" && timeOfDay === "evening";
    prevTimeRef.current = timeOfDay;

    if (timeOfDay !== "evening") {
      hasDayToEveningRef.current = false;
      const resetId = window.setTimeout(() => {
        setLitLamps([false, false, false]);
      }, 0);
      return () => window.clearTimeout(resetId);
    }

    if (transitionedDayToEvening) {
      hasDayToEveningRef.current = true;
    }

    if (!inView && !hasDayToEveningRef.current) {
      return;
    }

    if (isReducedMotion) {
      const instantId = window.setTimeout(() => {
        setLitLamps([true, true, true]);
      }, 0);
      return () => window.clearTimeout(instantId);
    }

    const timers = LAMP_POST_XS.map((_, index) =>
      window.setTimeout(() => {
        setLitLamps((prev) => {
          if (index === 0 && transitionedDayToEvening) {
            return [true, false, false];
          }
          if (prev[index]) return prev;
          const next: [boolean, boolean, boolean] = [prev[0], prev[1], prev[2]];
          next[index] = true;
          return next;
        });
      }, index * STAGGER_DELAY_MS),
    );

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [inView, isReducedMotion, timeOfDay]);

  const isEvening = timeOfDay === "evening";
  const layerStyle = isReducedMotion ? undefined : NEAR_PARALLAX_STYLE;
  const fadeTransition = isReducedMotion
    ? "none"
    : "opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <>
      {/* Layer 1: Pavement light pools (z-[8], below students z 10..20) */}
      <div
        ref={observerTargetRef}
        data-layer="town-lamps-pools"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[8] h-full w-full overflow-hidden"
        style={layerStyle}
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={poolGradientId} cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                style={{
                  stopColor: "var(--town-light-pool, #F2B97A)",
                  stopOpacity: 1,
                }}
              />
              <stop
                offset="55%"
                style={{
                  stopColor: "var(--town-light-pool, #F2B97A)",
                  stopOpacity: 0.45,
                }}
              />
              <stop
                offset="100%"
                style={{
                  stopColor: "var(--town-light-pool, #F2B97A)",
                  stopOpacity: 0,
                }}
              />
            </radialGradient>
          </defs>

          {LAMP_POST_XS.map((lampX, index) => {
            const isLampLit = isEvening && litLamps[index];
            return (
              <g
                key={`pool-${lampX}`}
                style={{
                  opacity: isLampLit ? 1 : 0,
                  transition: fadeTransition,
                  willChange: "opacity",
                }}
              >
                <ellipse
                  cx={lampX + 11}
                  cy={618}
                  rx={96}
                  ry={24}
                  fill={`url(#${poolGradientId})`}
                  style={{
                    opacity: "var(--town-light-pool-opacity, 0.35)",
                    willChange: "opacity",
                  }}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Layer 2: Lamp halos (z-[9], below students z 10..20) */}
      <div
        data-layer="town-lamps-halos"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[9] h-full w-full overflow-hidden"
        style={layerStyle}
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={haloGradientId} cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                style={{
                  stopColor: "var(--town-lamp-glow, #FFD38A)",
                  stopOpacity: 1,
                }}
              />
              <stop
                offset="38%"
                style={{
                  stopColor: "var(--town-lamp-glow, #FFD38A)",
                  stopOpacity: 0.55,
                }}
              />
              <stop
                offset="72%"
                style={{
                  stopColor: "var(--town-lamp-glow, #FFD38A)",
                  stopOpacity: 0.16,
                }}
              />
              <stop
                offset="100%"
                style={{
                  stopColor: "var(--town-lamp-glow, #FFD38A)",
                  stopOpacity: 0,
                }}
              />
            </radialGradient>
          </defs>

          {LAMP_POST_XS.map((lampX, index) => {
            const isLampLit = isEvening && litLamps[index];
            const isFlickerActive =
              lampX === FLICKER_LAMP_X &&
              isEvening &&
              !isReducedMotion &&
              isLampLit;

            return (
              <g
                key={`halo-${lampX}`}
                style={{
                  opacity: isLampLit ? 1 : 0,
                  transition: fadeTransition,
                  willChange: "opacity",
                }}
              >
                <motion.g
                  style={{ willChange: "opacity" }}
                  animate={
                    isFlickerActive
                      ? { opacity: [1, 1, 0.78, 0.98, 0.72, 1, 1] }
                      : { opacity: 1 }
                  }
                  transition={
                    isFlickerActive
                      ? {
                          duration: 14,
                          repeat: Infinity,
                          ease: "linear",
                          times: [0, 0.88, 0.895, 0.905, 0.918, 0.935, 1],
                        }
                      : { duration: 0.01 }
                  }
                >
                  <circle
                    cx={lampX + 11}
                    cy={452}
                    r={90}
                    fill={`url(#${haloGradientId})`}
                    style={{
                      opacity: "var(--town-lamp-halo-opacity, 0.5)",
                      willChange: "opacity",
                    }}
                  />
                </motion.g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Layer 3: Lamp posts & bulbs (z-[25], near foreground) */}
      <div
        data-layer="town-lamps-posts"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[25] h-full w-full overflow-hidden"
        style={layerStyle}
      >
        <svg
          viewBox={`0 0 ${SCENE_VIEWBOX.width} ${SCENE_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          {LAMP_POST_XS.map((lampX, index) => {
            const isLampLit = isEvening && litLamps[index];
            return (
              <g key={lampX} data-prop={`lamp-post-${lampX}`}>
                {/* Base & pedestal (sits on curb at y = 644) */}
                <rect
                  x={lampX - 8}
                  y={636}
                  width={16}
                  height={8}
                  rx={1.5}
                  fill="var(--town-ink)"
                />
                <rect
                  x={lampX - 5}
                  y={622}
                  width={10}
                  height={15}
                  rx={1.5}
                  fill="var(--town-ink)"
                />
                {/* Slender post */}
                <rect
                  x={lampX - 2.25}
                  y={438}
                  width={4.5}
                  height={186}
                  fill="var(--town-ink)"
                />
                {/* Finial */}
                <circle cx={lampX} cy={437} r={3.2} fill="var(--town-ink)" />
                {/* Bracket arm */}
                <rect
                  x={lampX - 2}
                  y={442}
                  width={18}
                  height={3.5}
                  rx={1.5}
                  fill="var(--town-ink)"
                />
                {/* Shade */}
                <path
                  d={`M ${lampX + 4} 445 H ${lampX + 18} L ${lampX + 16} 449 H ${lampX + 6} Z`}
                  fill="var(--town-ink)"
                />
                {/* Warm lamp head bulb centered at (lampX + 11, 450..451) */}
                <rect
                  x={lampX + 7}
                  y={449}
                  width={8}
                  height={4}
                  rx={1.5}
                  fill="var(--town-lamp-head)"
                />
                {/* Subtle bulb bloom matching staggered turn-on */}
                <ellipse
                  data-fast-fade="true"
                  cx={lampX + 11}
                  cy={451}
                  rx={6}
                  ry={3.5}
                  fill="var(--town-lamp-glow, #FFD38A)"
                  style={{
                    opacity: isLampLit ? 0.55 : 0,
                    transition: fadeTransition,
                    willChange: "opacity",
                  }}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </>
  );
}

export default TownLamps;
