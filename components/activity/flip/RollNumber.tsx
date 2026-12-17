"use client";

import { useEffect, useRef, useState } from "react";
import {
  FLIP_EASING,
  REDUCED_MOTION_FADE_MS,
  STATS_CELL_DURATION_MS,
  STATS_STAGGER_MS,
  STATS_START_MS,
  scaleMs,
} from "@/lib/activity/flipTimeline";
import type { StatCell } from "@/lib/activity/types";
import { useCountUp } from "@/lib/sectionMotion";

export interface RollNumberProps {
  from: StatCell | null;
  to: StatCell | null;
  play: boolean;
  runId: number;
  index: number;
  speedFactor?: number;
  reducedMotion?: boolean;
  initialActive?: boolean;
}

export function formatStatValue(
  cell: StatCell,
  numericOverride?: number
): string {
  if (cell.format === "text") {
    return cell.text ?? "";
  }

  const raw = numericOverride ?? cell.value ?? 0;
  const val = Number.isFinite(raw) ? raw : 0;

  switch (cell.format) {
    case "int":
      return Math.round(val).toLocaleString("en-US");
    case "percent":
      return `${Number(val.toFixed(1))}%`;
    case "compact":
      return Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(val);
    default:
      return String(val);
  }
}

export function RollNumber({
  from,
  to,
  play,
  runId,
  index,
  speedFactor = 1,
  reducedMotion = false,
  initialActive = true,
}: RollNumberProps) {
  const cellRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLDivElement>(null);
  const countSpanRef = useRef<HTMLSpanElement>(null);
  const [swappedRunId, setSwappedRunId] = useState<number | null>(null);

  const restingCell = to ?? from;
  const countTarget = restingCell?.value ?? 0;
  const countActive = Boolean(
    !play &&
      runId === 0 &&
      restingCell &&
      initialActive &&
      !reducedMotion &&
      restingCell.value !== null &&
      restingCell.format !== "text"
  );
  const counted = useCountUp(countTarget, countActive, 850);

  useEffect(() => {
    const cellEl = cellRef.current;
    const outEl = outRef.current;
    const inEl = inRef.current;
    const countSpan = countSpanRef.current;

    if (!play) {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) setSwappedRunId(null);
      });
      for (const el of [cellEl, outEl, inEl]) {
        if (el) {
          el.style.transform = "";
          el.style.opacity = "";
          el.style.willChange = "";
        }
      }
      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    let swapTimer: number | undefined;
    let delayTimer: number | undefined;
    let rafId = 0;
    let outAnim: Animation | undefined;
    let inAnim: Animation | undefined;
    let fadeAnim: Animation | undefined;

    // 1. Outgoing-only cell: fade out
    if (from && !to) {
      if (!cellEl) return;
      const duration = Math.max(
        1,
        (reducedMotion ? REDUCED_MOTION_FADE_MS : 200) * speedFactor
      );
      const delay = reducedMotion
        ? 0
        : Math.max(0, (STATS_START_MS + index * STATS_STAGGER_MS) * speedFactor);

      cellEl.style.willChange = "opacity";
      if (typeof cellEl.animate === "function") {
        fadeAnim = cellEl.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration,
          delay,
          easing: FLIP_EASING,
          fill: "forwards",
        });
        fadeAnim.onfinish = () => {
          if (cancelled) return;
          fadeAnim?.cancel();
          cellEl.style.opacity = "0";
          cellEl.style.willChange = "";
        };
      } else {
        cellEl.style.opacity = "0";
        cellEl.style.willChange = "";
      }

      return () => {
        cancelled = true;
        fadeAnim?.cancel();
        cellEl.style.opacity = "";
        cellEl.style.willChange = "";
      };
    }

    // 2. Incoming-only cell: fade in
    if (!from && to) {
      if (!cellEl) return;
      const duration = Math.max(
        1,
        (reducedMotion ? REDUCED_MOTION_FADE_MS : 250) * speedFactor
      );
      const delay = reducedMotion
        ? 0
        : Math.max(0, (STATS_START_MS + index * STATS_STAGGER_MS) * speedFactor);

      cellEl.style.willChange = "opacity";
      if (typeof cellEl.animate === "function") {
        fadeAnim = cellEl.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration,
          delay,
          easing: FLIP_EASING,
          fill: "both",
        });
        fadeAnim.onfinish = () => {
          if (cancelled) return;
          fadeAnim?.cancel();
          cellEl.style.opacity = "";
          cellEl.style.willChange = "";
        };
      } else {
        cellEl.style.opacity = "";
        cellEl.style.willChange = "";
      }

      return () => {
        cancelled = true;
        fadeAnim?.cancel();
        cellEl.style.opacity = "";
        cellEl.style.willChange = "";
      };
    }

    // 3. Both `from` and `to` present
    if (from && to) {
      if (reducedMotion) {
        if (!cellEl) return;
        const totalMs = Math.max(1, REDUCED_MOTION_FADE_MS * speedFactor);
        const swapAtMs = totalMs / 2;

        cellEl.style.willChange = "opacity";
        swapTimer = window.setTimeout(() => {
          if (!cancelled) setSwappedRunId(runId);
        }, swapAtMs);

        if (typeof cellEl.animate === "function") {
          fadeAnim = cellEl.animate(
            [
              { opacity: 1, offset: 0 },
              { opacity: 0, offset: 0.5 },
              { opacity: 1, offset: 1 },
            ],
            {
              duration: totalMs,
              easing: FLIP_EASING,
              fill: "forwards",
            }
          );
          fadeAnim.onfinish = () => {
            if (cancelled) return;
            setSwappedRunId(runId);
            fadeAnim?.cancel();
            cellEl.style.opacity = "";
            cellEl.style.willChange = "";
          };
        } else {
          delayTimer = window.setTimeout(() => {
            if (cancelled) return;
            setSwappedRunId(runId);
            cellEl.style.opacity = "";
            cellEl.style.willChange = "";
          }, totalMs);
        }

        return () => {
          cancelled = true;
          if (swapTimer !== undefined) window.clearTimeout(swapTimer);
          if (delayTimer !== undefined) window.clearTimeout(delayTimer);
          fadeAnim?.cancel();
          cellEl.style.opacity = "";
          cellEl.style.willChange = "";
        };
      }

      if (!outEl || !inEl) return;

      const startDelay = Math.max(
        0,
        scaleMs(STATS_START_MS + index * STATS_STAGGER_MS, speedFactor)
      );
      const slideOutMs = Math.max(
        1,
        scaleMs(STATS_CELL_DURATION_MS * 0.4, speedFactor)
      );
      const slideInMs = Math.max(
        1,
        scaleMs(STATS_CELL_DURATION_MS * 0.5, speedFactor)
      );
      const countDurationMs = Math.max(
        1,
        scaleMs(STATS_CELL_DURATION_MS, speedFactor)
      );

      outEl.style.willChange = "transform, opacity";
      inEl.style.willChange = "transform, opacity";

      if (typeof outEl.animate === "function" && typeof inEl.animate === "function") {
        outAnim = outEl.animate(
          [
            { transform: "translateY(0%)", opacity: 1 },
            { transform: "translateY(-100%)", opacity: 0 },
          ],
          {
            duration: slideOutMs,
            delay: startDelay,
            easing: FLIP_EASING,
            fill: "forwards",
          }
        );

        inAnim = inEl.animate(
          [
            { transform: "translateY(100%)", opacity: 0 },
            { transform: "translateY(0%)", opacity: 1 },
          ],
          {
            duration: slideInMs,
            delay: startDelay,
            easing: FLIP_EASING,
            fill: "both",
          }
        );

        inAnim.onfinish = () => {
          if (cancelled) return;
          outAnim?.cancel();
          inAnim?.cancel();
          outEl.style.transform = "";
          outEl.style.opacity = "0";
          outEl.style.willChange = "";
          inEl.style.transform = "";
          inEl.style.opacity = "1";
          inEl.style.willChange = "";
        };
      } else {
        outEl.style.opacity = "0";
        outEl.style.willChange = "";
        inEl.style.opacity = "1";
        inEl.style.willChange = "";
      }

      // Direct-DOM rAF count-up/count-to (zero per-frame React state)
      if (countSpan) {
        if (to.format === "text" || to.value === null) {
          countSpan.textContent = formatStatValue(to);
        } else {
          const fromNumeric = from.format !== "text" && from.value !== null ? from.value : 0;
          const toNumeric = to.value;
          countSpan.textContent = formatStatValue(to, fromNumeric);

          const startCount = () => {
            if (cancelled) return;
            if (typeof window.requestAnimationFrame !== "function") {
              countSpan.textContent = formatStatValue(to);
              return;
            }
            let startTs: number | null = null;
            const step = (ts: number) => {
              if (cancelled) return;
              if (startTs === null) startTs = ts;
              const progress = Math.min(1, Math.max(0, (ts - startTs) / countDurationMs));
              const eased = 1 - Math.pow(1 - progress, 3);
              const current = fromNumeric + (toNumeric - fromNumeric) * eased;
              countSpan.textContent =
                progress >= 1
                  ? formatStatValue(to)
                  : formatStatValue(to, current);
              if (progress < 1) {
                rafId = window.requestAnimationFrame(step);
              }
            };
            rafId = window.requestAnimationFrame(step);
          };

          if (startDelay > 0) {
            delayTimer = window.setTimeout(startCount, startDelay);
          } else {
            startCount();
          }
        }
      }

      return () => {
        cancelled = true;
        if (delayTimer !== undefined) window.clearTimeout(delayTimer);
        if (rafId) window.cancelAnimationFrame(rafId);
        outAnim?.cancel();
        inAnim?.cancel();
        outEl.style.transform = "";
        outEl.style.opacity = "";
        outEl.style.willChange = "";
        inEl.style.transform = "";
        inEl.style.opacity = "";
        inEl.style.willChange = "";
      };
    }

    return undefined;
  }, [play, runId, index, speedFactor, reducedMotion, from, to]);

  if (!from && !to) {
    return null;
  }

  // Resting state (!play)
  if (!play && restingCell) {
    const targetText = formatStatValue(restingCell);
    let visibleText = targetText;
    if (restingCell.format !== "text" && restingCell.value !== null) {
      if (reducedMotion || !initialActive || runId > 0) {
        visibleText = targetText;
      } else {
        const numeric =
          counted === Math.round(countTarget) ? countTarget : counted;
        visibleText = formatStatValue(restingCell, numeric);
      }
    }

    return (
      <div className="flex flex-col-reverse justify-end gap-1 px-3 py-2 first:pl-0 last:pr-0 md:py-1.5 lg:px-4 lg:py-0">
        <dt className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
          {restingCell.label}
        </dt>
        <dd className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] md:text-[34px] lg:text-[48px]">
          <span aria-hidden="true">{visibleText}</span>
          <span className="sr-only">{targetText}</span>
        </dd>
      </div>
    );
  }

  // Outgoing-only fade out
  if (from && !to) {
    return (
      <div
        ref={cellRef}
        aria-hidden="true"
        className="flex flex-col-reverse justify-end gap-1 px-3 py-2 first:pl-0 last:pr-0 md:py-1.5 lg:px-4 lg:py-0"
      >
        <dt className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
          {from.label}
        </dt>
        <dd className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] md:text-[34px] lg:text-[48px]">
          {formatStatValue(from)}
        </dd>
      </div>
    );
  }

  // Incoming-only fade in
  if (!from && to) {
    const targetText = formatStatValue(to);
    return (
      <div
        ref={cellRef}
        className="flex flex-col-reverse justify-end gap-1 px-3 py-2 first:pl-0 last:pr-0 md:py-1.5 lg:px-4 lg:py-0"
      >
        <dt className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
          {to.label}
        </dt>
        <dd className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] md:text-[34px] lg:text-[48px]">
          <span aria-hidden="true">{targetText}</span>
          <span className="sr-only">{targetText}</span>
        </dd>
      </div>
    );
  }

  // Both `from` and `to` present
  const activeFrom = from!;
  const activeTo = to!;
  const targetText = formatStatValue(activeTo);

  if (reducedMotion) {
    const shown = swappedRunId === runId ? activeTo : activeFrom;
    return (
      <div
        ref={cellRef}
        className="px-3 py-2 first:pl-0 last:pr-0 md:py-1.5 lg:px-4 lg:py-0"
      >
        <dt className="sr-only">{activeTo.label}</dt>
        <dd>
          <span className="sr-only">{targetText}</span>
          <div
            aria-hidden="true"
            className="flex flex-col-reverse justify-end gap-1"
          >
            <span className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
              {shown.label}
            </span>
            <span className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] md:text-[34px] lg:text-[48px]">
              {formatStatValue(shown)}
            </span>
          </div>
        </dd>
      </div>
    );
  }

  const initialCountSeed =
    activeFrom.format !== "text" && activeFrom.value !== null
      ? activeFrom.value
      : 0;

  return (
    <div className="px-3 py-2 first:pl-0 last:pr-0 md:py-1.5 lg:px-4 lg:py-0">
      <dt className="sr-only">{activeTo.label}</dt>
      <dd>
        <span className="sr-only">{targetText}</span>
        <div aria-hidden="true" className="relative overflow-hidden">
          <div className="grid">
            <div
              ref={outRef}
              className="col-start-1 row-start-1 flex flex-col-reverse justify-end gap-1"
            >
              <span className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
                {activeFrom.label}
              </span>
              <span className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] md:text-[34px] lg:text-[48px]">
                {formatStatValue(activeFrom)}
              </span>
            </div>

            <div
              ref={inRef}
              className="col-start-1 row-start-1 flex flex-col-reverse justify-end gap-1"
            >
              <span className="font-sans text-[13px] leading-tight text-[#14110F]/65 lg:text-[14px]">
                {activeTo.label}
              </span>
              <span
                ref={countSpanRef}
                className="font-display text-[38px] leading-none tracking-tight text-[#14110F] tabular-nums sm:text-[44px] md:text-[34px] lg:text-[48px]"
              >
                {activeTo.format === "text" || activeTo.value === null
                  ? targetText
                  : formatStatValue(activeTo, initialCountSeed)}
              </span>
            </div>
          </div>
        </div>
      </dd>
    </div>
  );
}

export default RollNumber;
