"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { useReducedMotion } from "framer-motion";
import {
  FLIP_EASING,
  REDUCED_MOTION_FADE_MS,
  RING_CENTER_ROLL_DURATION_MS,
  RING_CENTER_ROLL_START_MS,
  RING_EXTEND_DURATION_MS,
  RING_EXTEND_START_MS,
  RING_RETRACT_DURATION_MS,
  RING_RETRACT_START_MS,
  RING_SWEEP_STAGGER_TOTAL_MS,
} from "@/lib/activity/flipTimeline";
import type { RingModel, RingSegment, RingTick } from "@/lib/activity/types";

export interface ActivityRingProps {
  ring: RingModel;
  incomingRing?: RingModel | null;
  play?: boolean;
  runId?: number;
  inView?: boolean;
  reducedMotion?: boolean;
  speedFactor?: number;
  onReplay?: () => void;
}

type TickStyle = CSSProperties & {
  "--tick-delay"?: string;
  "--tick-opacity"?: number;
};

const RING_FLIP_KEYFRAMES = `
@keyframes activity-ring-retract {
  from {
    opacity: var(--tick-opacity, 1);
    transform: scale(1);
  }
  to {
    opacity: 0;
    transform: scale(0.75);
  }
}
@keyframes activity-ring-extend {
  from {
    opacity: 0;
    transform: scale(0.75);
  }
  to {
    opacity: var(--tick-opacity, 1);
    transform: scale(1);
  }
}
@keyframes activity-ring-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}
@keyframes activity-ring-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
`;

function formatCenterNumber(value: number): string {
  return Number.isFinite(value) ? Math.round(value).toLocaleString("en-US") : "0";
}

function getClockwiseFraction(tick: RingTick, center: number): number {
  const mx = (tick.x1 + tick.x2) / 2 - center;
  const my = (tick.y1 + tick.y2) / 2 - center;
  if (mx === 0 && my === 0) return 0;
  const angleFrom12 = (Math.atan2(my, mx) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI);
  return angleFrom12 / (2 * Math.PI);
}

function getTickHitCenter(tick: RingTick): { x: number; y: number } {
  return {
    x: (tick.x1 + tick.x2) / 2,
    y: (tick.y1 + tick.y2) / 2,
  };
}

function describeClockwiseArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
): string {
  const startRad = ((startDeg - 90) * Math.PI) / 180;
  const endRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(startRad);
  const y1 = cy + radius * Math.sin(startRad);
  const x2 = cx + radius * Math.cos(endRad);
  const y2 = cy + radius * Math.sin(endRad);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

interface SegmentArc {
  seg: RingSegment;
  d: string;
  strokeWidth: number;
}

function buildSegmentArcs(model: RingModel, center: number): SegmentArc[] {
  const segments = (model.segments ?? []).filter((s) => s.value > 0);
  if (segments.length === 0) return [];

  const scale = (model.size || 360) / 360;
  const innerTrack = model.tracks?.[0];
  const innerRadius = innerTrack
    ? innerTrack.radius - innerTrack.bandThickness / 2 - 11 * scale
    : 110 * scale;
  const strokeWidth = 7 * scale;

  const totalValue = segments.reduce((sum, s) => sum + s.value, 0);
  if (totalValue <= 0) return [];

  const gapDeg = segments.length > 1 ? 4 : 0;
  const usableDeg = Math.max(60, 360 - gapDeg * segments.length);
  const minArcDeg = segments.length > 1 ? 7 : usableDeg;

  const rawAngles = segments.map((s) => (s.value / totalValue) * usableDeg);
  const adjustedAngles = rawAngles.map((deg) => Math.max(minArcDeg, deg));
  const adjustedSum = adjustedAngles.reduce((sum, deg) => sum + deg, 0);
  const normFactor = usableDeg / adjustedSum;

  const arcs: SegmentArc[] = [];
  let cursor = gapDeg / 2;
  for (let i = 0; i < segments.length; i++) {
    const span = Math.max(1, adjustedAngles[i] * normFactor);
    const startDeg = cursor;
    const endDeg = Math.min(359.5, cursor + span);
    arcs.push({
      seg: segments[i],
      d: describeClockwiseArc(center, center, innerRadius, startDeg, endDeg),
      strokeWidth,
    });
    cursor = endDeg + gapDeg;
  }
  return arcs;
}

function renderStaticSegments(model: RingModel, center: number) {
  const arcs = buildSegmentArcs(model, center);
  if (arcs.length === 0) return null;
  return (
    <g>
      {arcs.map(({ seg, d, strokeWidth }) => (
        <path
          key={`seg-${seg.id}`}
          data-category={seg.categorySlug}
          d={d}
          fill="none"
          stroke={seg.color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="ring-segment transition-opacity duration-200"
        />
      ))}
    </g>
  );
}

function renderTrackDecor(model: RingModel, center: number) {
  const tracks = model.tracks ?? [];
  const hasTrackLabels = tracks.some((t) => Boolean(t.label));

  return (
    <>
      {tracks.map((track) => (
        <circle
          key={track.key}
          cx={center}
          cy={center}
          r={track.radius}
          fill="none"
          stroke="#D9D6D0"
          strokeWidth={track.bandThickness}
        />
      ))}

      {model.notch || hasTrackLabels ? (
        <g className="pointer-events-none">
          {model.notch ? (
            <line
              x1={model.notch.x}
              y1={model.notch.y1}
              x2={model.notch.x}
              y2={model.notch.y2}
              stroke="#14110F"
              strokeOpacity="0.28"
              strokeWidth="1.25"
            />
          ) : null}
          {tracks.map((track) =>
            track.label &&
            track.labelX !== undefined &&
            track.labelY !== undefined ? (
              <g key={`label-${track.key}`}>
                <rect
                  x={track.labelX - 15}
                  y={track.labelY - 6.5}
                  width={30}
                  height={13}
                  rx={6.5}
                  fill="#FFFDF8"
                  stroke="#D9D6D0"
                  strokeWidth="1"
                />
                <text
                  x={track.labelX}
                  y={track.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-mono text-[9px] font-semibold fill-[#14110F]/80"
                >
                  {track.label}
                </text>
              </g>
            ) : null,
          )}
        </g>
      ) : null}

      {model.nowMarker ? (
        <g className="pointer-events-none">
          <circle
            cx={model.nowMarker.x}
            cy={model.nowMarker.y}
            r="4"
            fill="#DC4E2F"
            stroke="#FFFDF8"
            strokeWidth="1.5"
          />
          <text
            x={model.nowMarker.labelX}
            y={model.nowMarker.labelY}
            textAnchor="middle"
            dominantBaseline="central"
            className="font-mono text-[9px] font-bold lowercase fill-[#DC4E2F]"
          >
            now
          </text>
        </g>
      ) : null}
    </>
  );
}

export function ActivityRing({
  ring,
  incomingRing = null,
  play = false,
  runId = 0,
  inView,
  reducedMotion,
  speedFactor = 1,
  onReplay,
}: ActivityRingProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const centerValueRef = useRef<HTMLSpanElement>(null);
  const replayRafRef = useRef<number[]>([]);

  const hookReducedMotion = Boolean(useReducedMotion());
  const isReducedMotion = Boolean(reducedMotion) || hookReducedMotion;
  const safeSpeed = speedFactor > 0 ? speedFactor : 1;
  const isFlipping = Boolean(play && incomingRing);

  const [internalInView, setInternalInView] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [selection, setSelection] = useState<{
    index: number;
    ringRef: RingModel;
  } | null>(null);
  const [segSelection, setSegSelection] = useState<{
    index: number;
    ringRef: RingModel;
  } | null>(null);

  const effectiveInView = inView !== undefined ? inView : internalInView;
  const isRevealed = isReducedMotion || (effectiveInView && !replaying);

  const selectedIndex =
    !isFlipping && selection && selection.ringRef === ring
      ? selection.index
      : null;
  const selectedSegIndex =
    !isFlipping && segSelection && segSelection.ringRef === ring
      ? segSelection.index
      : null;

  useEffect(() => {
    if (inView !== undefined || isReducedMotion || internalInView) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setInternalInView(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setInternalInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, isReducedMotion, internalInView]);

  useEffect(() => {
    return () => {
      for (const id of replayRafRef.current) {
        window.cancelAnimationFrame(id);
      }
      replayRafRef.current = [];
    };
  }, []);

  // Roll center readout directly via DOM textContent during a Hybrid Data Flip.
  useEffect(() => {
    const el = centerValueRef.current;
    if (!el) return;

    if (!isFlipping || !incomingRing) {
      el.textContent = formatCenterNumber(ring.centerValue);
      return;
    }

    if (isReducedMotion) {
      el.textContent = formatCenterNumber(incomingRing.centerValue);
      return;
    }

    const from = ring.centerValue;
    const to = incomingRing.centerValue;
    el.textContent = formatCenterNumber(from);

    const startDelay = RING_CENTER_ROLL_START_MS * safeSpeed;
    const duration = RING_CENTER_ROLL_DURATION_MS * safeSpeed;
    const startTime = performance.now();
    let rafId = 0;
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      if (elapsed < startDelay) {
        rafId = window.requestAnimationFrame(step);
        return;
      }
      const progress = Math.min(
        1,
        (elapsed - startDelay) / Math.max(1, duration),
      );
      const eased =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      const currentValue = Math.round(from + (to - from) * eased);
      if (centerValueRef.current) {
        centerValueRef.current.textContent = formatCenterNumber(currentValue);
      }
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [
    isFlipping,
    runId,
    safeSpeed,
    isReducedMotion,
    ring.centerValue,
    incomingRing,
  ]);

  const activeRing = isFlipping && incomingRing ? incomingRing : ring;
  const viewBoxSize = activeRing.size || ring.size || 360;
  const center = viewBoxSize / 2;

  const outgoingClockwiseDelays = useMemo(
    () =>
      ring.ticks.map((tick) =>
        Math.round(
          getClockwiseFraction(tick, (ring.size || 360) / 2) *
            RING_SWEEP_STAGGER_TOTAL_MS *
            safeSpeed,
        ),
      ),
    [ring.ticks, ring.size, safeSpeed],
  );

  const incomingClockwiseDelays = useMemo(() => {
    if (!incomingRing) return [];
    const incomingCenter = (incomingRing.size || 360) / 2;
    return incomingRing.ticks.map((tick) =>
      Math.round(
        getClockwiseFraction(tick, incomingCenter) *
          RING_SWEEP_STAGGER_TOTAL_MS *
          safeSpeed,
      ),
    );
  }, [incomingRing, safeSpeed]);

  const isEmptyState =
    ring.ticks.length === 0 &&
    !(isFlipping && incomingRing && incomingRing.ticks.length > 0);

  if (isEmptyState) {
    const emptySize = ring.size || 360;
    const emptyCenter = emptySize / 2;
    const scale = emptySize / 360;
    const showCenterStat = ring.centerValue > 0;

    return (
      <div className="flex w-full flex-col items-center">
        <div
          ref={containerRef}
          role="img"
          aria-label={
            ring.ariaLabel ??
            "Contribution rhythm ring awaiting first activity sync"
          }
          className="relative mx-auto flex aspect-square w-full max-w-[300px] items-center justify-center md:w-[300px] lg:w-[clamp(280px,23vw,340px)]"
        >
          <svg
            viewBox={`0 0 ${emptySize} ${emptySize}`}
            className="h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx={emptyCenter}
              cy={emptyCenter}
              r={104 * scale}
              fill="none"
              stroke="#E9E3DA"
              strokeWidth="1.5"
            />
            <circle
              cx={emptyCenter}
              cy={emptyCenter}
              r={135 * scale}
              fill="none"
              stroke="#D8D0C4"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            {ring.months && ring.months.length > 0 ? (
              <g className="font-mono text-[11px] uppercase fill-[#14110F]/65">
                {ring.months.map((month) => (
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
            ) : null}
          </svg>
          {showCenterStat ? (
            <div className="pointer-events-none absolute flex flex-col items-center justify-center text-center">
              <span
                ref={centerValueRef}
                className="font-display text-[52px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[64px]"
              >
                {formatCenterNumber(ring.centerValue)}
              </span>
              <span className="mt-1 font-sans text-xs font-medium text-[#14110F]">
                {ring.centerLabel}
              </span>
              {ring.centerSublabel ? (
                <span className="mt-0.5 font-sans text-[11px] text-[#14110F]/65">
                  {ring.centerSublabel}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="pointer-events-none absolute max-w-[150px] text-center font-mono text-xs leading-relaxed text-[#14110F]/65">
              {ring.centerSublabel || "Activity loads after the first sync"}
            </p>
          )}
        </div>
      </div>
    );
  }

  const selectedTick: RingTick | null =
    selectedIndex !== null ? ring.ticks[selectedIndex] ?? null : null;
  const selectedSegment: RingSegment | null =
    selectedSegIndex !== null ? (ring.segments?.[selectedSegIndex] ?? null) : null;

  const trackCount = activeRing.tracks?.length ?? 0;
  const hasSegments = (activeRing.segments?.length ?? 0) > 0;
  const isCompactCenter = trackCount >= 3;
  const centerButtonSizeClass =
    trackCount >= 3
      ? "h-[31%] w-[31%]"
      : trackCount === 2
        ? "h-[46%] w-[46%]"
        : hasSegments
          ? "h-[52%] w-[52%]"
          : "h-[60%] w-[60%]";

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isFlipping) return;
    const count = ring.ticks.length;
    if (count === 0) return;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      setSelection((prev) => {
        const current = prev && prev.ringRef === ring ? prev.index : null;
        return {
          index: current === null ? 0 : (current + 1) % count,
          ringRef: ring,
        };
      });
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      setSelection((prev) => {
        const current = prev && prev.ringRef === ring ? prev.index : null;
        return {
          index: current === null ? count - 1 : (current - 1 + count) % count,
          ringRef: ring,
        };
      });
    } else if (event.key === "Escape") {
      setSelection(null);
    }
  };

  const handleReplay = () => {
    onReplay?.();
    if (isReducedMotion || isFlipping) return;

    for (const id of replayRafRef.current) {
      window.cancelAnimationFrame(id);
    }
    replayRafRef.current = [];

    setReplaying(true);
    setReplayCount((c) => c + 1);
    const id1 = window.requestAnimationFrame(() => {
      const id2 = window.requestAnimationFrame(() => {
        setReplaying(false);
      });
      replayRafRef.current.push(id2);
    });
    replayRafRef.current.push(id1);
  };

  const monthsToRender = activeRing.months ?? ring.months ?? [];
  const monthlyTotals = activeRing.monthlyTotals ?? [];

  const retractStartMs = RING_RETRACT_START_MS * safeSpeed;
  const retractWindowMs = RING_RETRACT_DURATION_MS * safeSpeed;
  const retractTickDurMs = Math.max(
    70,
    RING_RETRACT_DURATION_MS - RING_SWEEP_STAGGER_TOTAL_MS,
  ) * safeSpeed;

  const extendStartMs = RING_EXTEND_START_MS * safeSpeed;
  const extendWindowMs = RING_EXTEND_DURATION_MS * safeSpeed;
  const extendTickDurMs = Math.max(
    120,
    RING_EXTEND_DURATION_MS - RING_SWEEP_STAGGER_TOTAL_MS,
  ) * safeSpeed;

  const reducedFadeMs = REDUCED_MOTION_FADE_MS * safeSpeed;

  const tooltipText = selectedSegment
    ? [
        selectedSegment.label,
        selectedSegment.percentText,
        selectedSegment.subLabel,
      ]
        .filter((part): part is string => Boolean(part))
        .join(" · ")
    : selectedTick
      ? [
          selectedTick.formattedDate ?? selectedTick.date,
          selectedTick.count !== undefined
            ? selectedTick.count.toLocaleString("en-US")
            : undefined,
          selectedTick.category || ring.unitLabel,
        ]
          .filter((part): part is string => Boolean(part))
          .join(" · ")
      : null;

  const defaultAriaLabel =
    activeRing.ariaLabel ??
    `${formatCenterNumber(activeRing.centerValue)} ${activeRing.centerLabel}${
      activeRing.centerSublabel ? ` ${activeRing.centerSublabel}` : ""
    }`;

  return (
    <div className="flex w-full flex-col items-center">
      <style>{RING_FLIP_KEYFRAMES}</style>
      <div className="relative mx-auto aspect-square w-full max-w-[300px] md:w-[300px] lg:w-[clamp(280px,23vw,340px)]">
        <div
          ref={containerRef}
          tabIndex={0}
          role="group"
          aria-label={defaultAriaLabel}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setSelection(null);
            setSegSelection(null);
          }}
          onMouseLeave={() => {
            setSelection(null);
            setSegSelection(null);
          }}
          className="relative h-full w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
        >
          <svg
            key={isFlipping ? `flip-${runId}` : `idle-${replayCount}`}
            viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
            role="img"
            aria-label={defaultAriaLabel}
            className="block h-full w-full select-none"
          >
            {/* Outer JAN..DEC month labels */}
            {monthsToRender.length > 0 ? (
              <g className="font-mono text-[11px] uppercase fill-[#14110F]/65">
                {monthsToRender.map((month) => (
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
            ) : null}

            {isFlipping && incomingRing ? (
              isReducedMotion ? (
                <>
                  {/* Reduced-motion 200ms crossfade */}
                  <g
                    style={{
                      animation: `activity-ring-fade-out ${reducedFadeMs}ms ease forwards`,
                    }}
                  >
                    {renderTrackDecor(ring, (ring.size || 360) / 2)}
                    <g>
                      {ring.ticks.map((tick, idx) => (
                        <line
                          key={`out-rm-${tick.date ?? idx}-${idx}`}
                          data-category={tick.categorySlug}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                          stroke={tick.color}
                          strokeWidth={
                            tick.strokeWidth ??
                            (tick.count && tick.count >= 5 ? 2.5 : 2)
                          }
                          strokeLinecap="butt"
                          className="ring-tick"
                          style={{ opacity: tick.opacity }}
                        />
                      ))}
                    </g>
                  </g>
                  <g
                    style={{
                      animation: `activity-ring-fade-in ${reducedFadeMs}ms ease both`,
                    }}
                  >
                    {renderTrackDecor(
                      incomingRing,
                      (incomingRing.size || 360) / 2,
                    )}
                    <g>
                      {incomingRing.ticks.map((tick, idx) => (
                        <line
                          key={`in-rm-${tick.date ?? idx}-${idx}`}
                          data-category={tick.categorySlug}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                          stroke={tick.color}
                          strokeWidth={
                            tick.strokeWidth ??
                            (tick.count && tick.count >= 5 ? 2.5 : 2)
                          }
                          strokeLinecap="butt"
                          className="ring-tick"
                          style={{ opacity: tick.opacity }}
                        />
                      ))}
                    </g>
                  </g>
                </>
              ) : (
                <>
                  {/* Phase 1 (0..420ms * speedFactor): Outgoing decor + segments + retracting ticks */}
                  <g
                    style={{
                      animation: `activity-ring-fade-out ${retractWindowMs}ms ${FLIP_EASING} ${retractStartMs}ms forwards`,
                    }}
                  >
                    {renderTrackDecor(ring, (ring.size || 360) / 2)}
                    {renderStaticSegments(ring, (ring.size || 360) / 2)}
                  </g>
                  <g>
                    {ring.ticks.map((tick, idx) => {
                      const outCenter = (ring.size || 360) / 2;
                      const delay = outgoingClockwiseDelays[idx] ?? 0;
                      const style: TickStyle = {
                        "--tick-delay": `${retractStartMs + delay}ms`,
                        "--tick-opacity": tick.opacity,
                        transformBox: "view-box",
                        transformOrigin: `${outCenter}px ${outCenter}px`,
                        animation: `activity-ring-retract ${retractTickDurMs}ms ${FLIP_EASING} var(--tick-delay) both`,
                      };
                      return (
                        <line
                          key={`out-${tick.date ?? idx}-${idx}`}
                          data-category={tick.categorySlug}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                          stroke={tick.color}
                          strokeWidth={
                            tick.strokeWidth ??
                            (tick.count && tick.count >= 5 ? 2.5 : 2)
                          }
                          strokeLinecap="butt"
                          className="ring-tick"
                          style={style}
                        />
                      );
                    })}
                  </g>

                  {/* Phase 2 (380..900ms * speedFactor): Incoming decor + segments + extending ticks */}
                  <g
                    style={{
                      animation: `activity-ring-fade-in ${extendWindowMs}ms ${FLIP_EASING} ${extendStartMs}ms both`,
                    }}
                  >
                    {renderTrackDecor(
                      incomingRing,
                      (incomingRing.size || 360) / 2,
                    )}
                    {renderStaticSegments(
                      incomingRing,
                      (incomingRing.size || 360) / 2,
                    )}
                  </g>
                  <g>
                    {incomingRing.ticks.map((tick, idx) => {
                      const inCenter = (incomingRing.size || 360) / 2;
                      const delay = incomingClockwiseDelays[idx] ?? 0;
                      const style: TickStyle = {
                        "--tick-delay": `${delay}ms`,
                        "--tick-opacity": tick.opacity,
                        transformBox: "view-box",
                        transformOrigin: `${inCenter}px ${inCenter}px`,
                        animation: `activity-ring-extend ${extendTickDurMs}ms ${FLIP_EASING} calc(${extendStartMs}ms + var(--tick-delay)) both`,
                      };
                      return (
                        <line
                          key={`in-${tick.date ?? idx}-${idx}`}
                          data-category={tick.categorySlug}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                          stroke={tick.color}
                          strokeWidth={
                            tick.strokeWidth ??
                            (tick.count && tick.count >= 5 ? 2.5 : 2)
                          }
                          strokeLinecap="butt"
                          className="ring-tick"
                          style={style}
                        />
                      );
                    })}
                  </g>
                </>
              )
            ) : (
              <>
                {renderTrackDecor(ring, center)}

                {/* Inner concentric segments (e.g. LeetCode Easy/Medium/Hard distribution) */}
                {buildSegmentArcs(ring, center).length > 0 ? (
                  <g>
                    {buildSegmentArcs(ring, center).map(
                      ({ seg, d, strokeWidth }, segIdx) => {
                        const isSegSelected = selectedSegIndex === segIdx;
                        const dimmedBySegHover =
                          selectedSegIndex !== null && !isSegSelected;
                        return (
                          <g key={`seg-${seg.id}`}>
                            <path
                              data-category={seg.categorySlug}
                              d={d}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth={
                                isSegSelected ? strokeWidth + 2 : strokeWidth
                              }
                              strokeLinecap="round"
                              className="ring-segment pointer-events-none transition-[opacity,stroke-width] duration-200"
                              style={{
                                opacity: isReducedMotion
                                  ? dimmedBySegHover
                                    ? 0.25
                                    : 0.92
                                  : isRevealed
                                    ? dimmedBySegHover
                                      ? 0.25
                                      : 0.92
                                    : 0,
                                transitionDelay: isRevealed
                                  ? `${segIdx * 70}ms`
                                  : "0ms",
                              }}
                            />
                            <path
                              d={d}
                              fill="none"
                              stroke="transparent"
                              strokeWidth={18}
                              strokeLinecap="round"
                              className="cursor-pointer"
                              onMouseEnter={() => {
                                setSelection(null);
                                setSegSelection({
                                  index: segIdx,
                                  ringRef: ring,
                                });
                              }}
                              onPointerDown={() => {
                                setSelection(null);
                                setSegSelection({
                                  index: segIdx,
                                  ringRef: ring,
                                });
                              }}
                            />
                          </g>
                        );
                      },
                    )}
                  </g>
                ) : null}

                {/* Radial activity ticks */}
                <g>
                  {ring.ticks.map((tick, idx) => {
                    const isSelected = selectedIndex === idx;
                    const hit = getTickHitCenter(tick);
                    const baseWidth =
                      tick.strokeWidth ??
                      (tick.count && tick.count >= 5 ? 2.5 : 2);
                    const revealDelay =
                      tick.delayMs ?? outgoingClockwiseDelays[idx] ?? 0;

                    return (
                      <g key={`${tick.date ?? "tick"}-${idx}`}>
                        <line
                          data-category={tick.categorySlug}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                          stroke={tick.color}
                          strokeWidth={isSelected ? 3.2 : baseWidth}
                          strokeLinecap="butt"
                          className="ring-tick"
                          style={
                            isReducedMotion
                              ? { opacity: tick.opacity }
                              : {
                                  opacity: isRevealed ? tick.opacity : 0,
                                  transitionProperty: "opacity, stroke-width",
                                  transitionDuration: "220ms",
                                  transitionTimingFunction:
                                    "cubic-bezier(0.22, 1, 0.36, 1)",
                                  transitionDelay: isRevealed
                                    ? `${revealDelay}ms`
                                    : "0ms",
                                }
                          }
                        />
                        <circle
                          cx={hit.x}
                          cy={hit.y}
                          r="8"
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => {
                            setSegSelection(null);
                            setSelection({ index: idx, ringRef: ring });
                          }}
                          onPointerDown={() => {
                            setSegSelection(null);
                            setSelection({ index: idx, ringRef: ring });
                          }}
                        />
                      </g>
                    );
                  })}
                </g>
              </>
            )}
          </svg>

          {/* Clickable center readout (replays draw-in animation) */}
          <button
            type="button"
            onClick={handleReplay}
            aria-label={`${formatCenterNumber(ring.centerValue)} ${ring.centerLabel}${ring.centerSublabel ? ` ${ring.centerSublabel}` : ""}. Activate to replay ring animation.`}
            className={`absolute left-1/2 top-1/2 flex ${centerButtonSizeClass} -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-center transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#FF6A13] motion-reduce:hover:scale-100`}
          >
            <span
              ref={centerValueRef}
              className={`font-display leading-none tracking-tight text-[#14110F] tabular-nums ${
                isCompactCenter
                  ? "text-[40px] sm:text-[48px]"
                  : "text-[52px] sm:text-[64px]"
              }`}
            >
              {formatCenterNumber(ring.centerValue)}
            </span>

            {isFlipping && incomingRing ? (
              <span className="relative flex w-full flex-col items-center">
                <span
                  key={`out-lbl-${runId}`}
                  className="flex flex-col items-center"
                  style={{
                    animation: isReducedMotion
                      ? `activity-ring-fade-out ${reducedFadeMs}ms ease forwards`
                      : `activity-ring-fade-out ${Math.round(220 * safeSpeed)}ms ${FLIP_EASING} forwards`,
                  }}
                >
                  <span
                    className={`font-sans text-xs font-medium text-[#14110F] ${
                      isCompactCenter ? "mt-0.5 leading-tight" : "mt-1"
                    }`}
                  >
                    {ring.centerLabel}
                  </span>
                  {ring.centerSublabel ? (
                    <span
                      className={`font-sans text-[11px] text-[#14110F]/65 ${
                        isCompactCenter ? "leading-tight" : "mt-0.5"
                      }`}
                    >
                      {ring.centerSublabel}
                    </span>
                  ) : null}
                </span>
                <span
                  key={`in-lbl-${runId}`}
                  className="absolute inset-x-0 top-0 flex flex-col items-center"
                  style={{
                    animation: isReducedMotion
                      ? `activity-ring-fade-in ${reducedFadeMs}ms ease both`
                      : `activity-ring-fade-in ${Math.round(260 * safeSpeed)}ms ${FLIP_EASING} ${Math.round(320 * safeSpeed)}ms both`,
                  }}
                >
                  <span
                    className={`font-sans text-xs font-medium text-[#14110F] ${
                      isCompactCenter ? "mt-0.5 leading-tight" : "mt-1"
                    }`}
                  >
                    {incomingRing.centerLabel}
                  </span>
                  {incomingRing.centerSublabel ? (
                    <span
                      className={`font-sans text-[11px] text-[#14110F]/65 ${
                        isCompactCenter ? "leading-tight" : "mt-0.5"
                      }`}
                    >
                      {incomingRing.centerSublabel}
                    </span>
                  ) : null}
                </span>
              </span>
            ) : (
              <>
                <span
                  className={`font-sans text-xs font-medium text-[#14110F] ${
                    isCompactCenter ? "mt-0.5 leading-tight" : "mt-1"
                  }`}
                >
                  {ring.centerLabel}
                </span>
                {ring.centerSublabel ? (
                  <span
                    className={`font-sans text-[11px] text-[#14110F]/65 ${
                      isCompactCenter ? "leading-tight" : "mt-0.5"
                    }`}
                  >
                    {ring.centerSublabel}
                  </span>
                ) : null}
              </>
            )}
          </button>

          {/* Tooltip on hover / tap / arrow-key */}
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute -bottom-2 left-1/2 z-30 -translate-x-1/2"
          >
            {tooltipText ? (
              <div className="whitespace-nowrap rounded-full bg-[#14110F] px-3 py-1 font-mono text-[11px] font-medium text-[#FFFDF8] shadow-sm">
                {tooltipText}
              </div>
            ) : null}
          </div>
        </div>

        {/* Visually hidden monthly totals table for screen readers */}
        <div className="sr-only">
          <table>
            <caption>Monthly activity totals</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">{activeRing.unitLabel || "Total"}</th>
              </tr>
            </thead>
            <tbody>
              {monthlyTotals.map((row) => (
                <tr key={row.key}>
                  <td>{row.label}</td>
                  <td>{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ActivityRing;
