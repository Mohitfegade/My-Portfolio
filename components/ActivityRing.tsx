"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { buildRingGeometry, type RingTick } from "@/lib/github/ringGeometry";
import type { GithubDayCategory } from "@/lib/github/types";

export interface ActivityRingProps {
  dayCategories: readonly GithubDayCategory[];
  activeDays: number;
  monthsActive: string;
  referenceIso?: string;
}

export function ActivityRing({
  dayCategories,
  activeDays,
  monthsActive,
  referenceIso,
}: ActivityRingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [drawn, setDrawn] = useState(prefersReducedMotion);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [replayCount, setReplayCount] = useState(0);

  const geometry = useMemo(
    () => buildRingGeometry(dayCategories, referenceIso),
    [dayCategories, referenceIso],
  );

  useEffect(() => {
    if (prefersReducedMotion || drawn) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setDrawn(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setDrawn(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [drawn, prefersReducedMotion]);

  if (dayCategories.length === 0) {
    return (
      <div className="flex flex-col items-center">
        <p className="mb-3 font-sans text-xs text-[#14110F]/65">
          The rhythm: every tick is a day of work
        </p>
        <div
          role="img"
          aria-label="Contribution rhythm ring awaiting first GitHub sync"
          className="relative mx-auto flex aspect-square w-full max-w-[380px] items-center justify-center"
        >
          <svg viewBox="0 0 440 440" className="h-full w-full" aria-hidden="true">
            <circle
              cx="220"
              cy="220"
              r="104"
              fill="none"
              stroke="#E9E3DA"
              strokeWidth="1.5"
            />
            <circle
              cx="220"
              cy="220"
              r="132"
              fill="none"
              stroke="#E9E3DA"
              strokeWidth="1.5"
            />
            <circle
              cx="220"
              cy="220"
              r="160"
              fill="none"
              stroke="#D8D0C4"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          </svg>
          <p className="pointer-events-none absolute max-w-[160px] text-center font-mono text-xs leading-relaxed text-[#14110F]/65">
            Activity loads after the first sync
          </p>
        </div>
      </div>
    );
  }

  const selectedTick: RingTick | null =
    selectedIndex !== null ? geometry.ticks[selectedIndex] ?? null : null;

  const isRevealed = drawn || prefersReducedMotion;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = geometry.ticks.length;
    if (count === 0) return;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % count));
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        prev === null ? count - 1 : (prev - 1 + count) % count,
      );
    } else if (event.key === "Escape") {
      setSelectedIndex(null);
    }
  };

  const handleReplay = () => {
    if (prefersReducedMotion) return;
    setDrawn(false);
    setReplayCount((c) => c + 1);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setDrawn(true);
      });
    });
  };

  return (
    <div className="flex w-full flex-col items-center">
      <p className="mb-2 text-center font-sans text-xs text-[#14110F]/65">
        The rhythm: every tick is a day of work
      </p>

      <div className="relative mx-auto w-full max-w-[420px]">
        <div
          ref={containerRef}
          tabIndex={0}
          role="img"
          aria-label={`Contribution rhythm over the last 3 years, ${activeDays} active days in ${monthsActive} months`}
          onKeyDown={handleKeyDown}
          onBlur={() => setSelectedIndex(null)}
          onMouseLeave={() => setSelectedIndex(null)}
          className="relative aspect-square w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
        >
          <svg
            key={replayCount}
            viewBox="0 0 440 440"
            className="block h-full w-full select-none"
            aria-hidden="true"
          >
            {/* Concentric light-gray year tracks */}
            {geometry.years.map((track) => (
              <g key={track.year}>
                <circle
                  cx="220"
                  cy="220"
                  r={track.radius}
                  fill="none"
                  stroke="#E4DDD3"
                  strokeWidth="1.25"
                />
                <text
                  x={track.labelX}
                  y={track.labelY}
                  textAnchor="end"
                  dominantBaseline="central"
                  className="font-mono text-[9px] font-medium fill-[#14110F]/65"
                >
                  {track.year}
                </text>
              </g>
            ))}

            {/* Outer Jan..Dec month labels */}
            <g className="font-mono text-[10px] uppercase fill-[#14110F]/65">
              {geometry.months.map((month) => (
                <text
                  key={month.key}
                  x={month.x}
                  y={month.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {month.label}
                </text>
              ))}
            </g>

            {/* Radial contribution ticks (empty days draw nothing) */}
            <g>
              {geometry.ticks.map((tick) => {
                const isSelected = selectedIndex === tick.index;
                return (
                  <g key={`${tick.year}-${tick.date}`}>
                    <line
                      data-category={tick.categorySlug}
                      x1={tick.x1}
                      y1={tick.y1}
                      x2={tick.x2}
                      y2={tick.y2}
                      stroke={tick.color}
                      strokeWidth={isSelected ? 3.2 : 2}
                      strokeLinecap="round"
                      className="ring-tick"
                      style={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : {
                              opacity: isRevealed ? 1 : 0,
                              transitionProperty: "opacity, stroke-width",
                              transitionDuration: "220ms",
                              transitionTimingFunction:
                                "cubic-bezier(0.22, 1, 0.36, 1)",
                              transitionDelay: isRevealed
                                ? `${tick.delayMs}ms`
                                : "0ms",
                            }
                      }
                    />
                    <circle
                      cx={tick.hitX}
                      cy={tick.hitY}
                      r="5.5"
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setSelectedIndex(tick.index)}
                      onPointerDown={() => setSelectedIndex(tick.index)}
                    />
                  </g>
                );
              })}
            </g>

            {/* Small red "now" marker on outermost current-year ring */}
            {geometry.nowMarker ? (
              <g>
                <circle
                  cx={geometry.nowMarker.x}
                  cy={geometry.nowMarker.y}
                  r="4"
                  fill="#DC4E2F"
                  stroke="#FFFDF8"
                  strokeWidth="1.5"
                />
                <text
                  x={geometry.nowMarker.labelX}
                  y={geometry.nowMarker.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-mono text-[9px] font-bold lowercase fill-[#DC4E2F]"
                >
                  now
                </text>
              </g>
            ) : null}
          </svg>

          {/* Clickable center active-days readout (replays draw-in animation) */}
          <button
            type="button"
            onClick={handleReplay}
            aria-label={`${activeDays} active days in ${monthsActive} months. Activate to replay ring animation.`}
            className="absolute left-1/2 top-1/2 flex h-[140px] w-[140px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-center transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#FF6A13] motion-reduce:hover:scale-100"
          >
            <span className="font-display text-4xl leading-none tracking-tight text-[#14110F] sm:text-5xl">
              {activeDays}
            </span>
            <span className="mt-1 font-sans text-xs font-medium text-[#14110F]">
              days of work
            </span>
            <span className="mt-0.5 font-sans text-[11px] text-[#14110F]/65">
              in {monthsActive} months
            </span>
          </button>

          {/* Tooltip on hover / tap / arrow-key */}
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2"
          >
            {selectedTick ? (
              <div className="whitespace-nowrap rounded-full bg-[#14110F] px-3 py-1 font-mono text-[11px] font-medium text-[#FFFDF8] shadow-sm">
                {selectedTick.formattedDate} · {selectedTick.count} ·{" "}
                {selectedTick.category}
              </div>
            ) : null}
          </div>
        </div>

        {/* Visually hidden monthly totals table for screen readers */}
        <table className="sr-only">
          <caption>Monthly GitHub contribution totals</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Contributions</th>
            </tr>
          </thead>
          <tbody>
            {geometry.monthlyTotals.map((row) => (
              <tr key={row.key}>
                <td>{row.label}</td>
                <td>{row.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ActivityRing;
