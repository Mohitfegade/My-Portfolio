"use client";

import { useMemo } from "react";
import { c } from "@/lib/story/stageUnits";

export interface UploadDayPoint {
  date: string;
  count: number;
}

export interface SideCardProps {
  uploadDays?: UploadDayPoint[];
  year?: number;
  className?: string;
}

const MONTH_LABELS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const LEGEND_TONES = ["#D9D6CE", "#9BA0A8", "#5A606B", "#1F242B"] as const;

interface MonthSummary {
  label: string;
  monthIdx: number;
  count: number;
  ratio: number;
}

/**
 * Light cream archive slip card (4.1c x 8.5c) sliding out beside the YouTube spread,
 * plotting real monthly upload bars (JAN..DEC) from YouTube `uploadDays` (zero invented data).
 */
export function SideCard({
  uploadDays = [],
  year = 2026,
  className = "",
}: SideCardProps) {
  const { resolvedYear, months, totalUploads } = useMemo(() => {
    const countsByYear = new Map<number, number[]>();

    for (const point of uploadDays) {
      const m = /^(\d{4})-(\d{2})-\d{2}/.exec(point.date);
      if (!m) continue;
      const y = Number(m[1]);
      const monthIdx = Number(m[2]) - 1;
      if (monthIdx < 0 || monthIdx > 11) continue;
      const count = Math.max(0, Number(point.count) || 0);
      if (!countsByYear.has(y)) {
        countsByYear.set(y, new Array(12).fill(0));
      }
      countsByYear.get(y)![monthIdx] += count;
    }

    const displayYear = countsByYear.has(year)
      ? year
      : countsByYear.size > 0
        ? Math.max(...Array.from(countsByYear.keys()))
        : year;

    const rawCounts = countsByYear.get(displayYear) ?? new Array(12).fill(0);
    const maxCount = Math.max(1, ...rawCounts);
    const sum = rawCounts.reduce((acc, n) => acc + n, 0);

    const monthRows: MonthSummary[] = MONTH_LABELS.map((label, monthIdx) => {
      const count = rawCounts[monthIdx] ?? 0;
      return {
        label,
        monthIdx,
        count,
        ratio: count > 0 ? Math.min(0.76, Math.max(0.24, (count / maxCount) * 0.76)) : 0,
      };
    });

    return {
      resolvedYear: displayYear,
      months: monthRows,
      totalUploads: sum,
    };
  }, [uploadDays, year]);

  return (
    <aside
      aria-label={`YouTube ${resolvedYear} upload rhythm slip card`}
      className={`relative flex h-full w-full flex-col justify-between bg-[#F4F1EA] text-[#14110F] shadow-[0_2px_6px_rgba(0,0,0,0.22)] ${className}`.trim()}
      style={{
        borderRadius: c(0.24),
        padding: `${c(0.28)} ${c(0.24)} ${c(0.22)}`,
        border: "1px solid rgba(20, 17, 15, 0.14)",
      }}
    >
      {/* Top Year Title */}
      <div className="flex items-baseline justify-between border-b border-[#14110F]/12 pb-[5%]">
        <span
          className="font-mono font-bold tracking-tight text-[#14110F]"
          style={{ fontSize: c(0.26), lineHeight: 1 }}
        >
          {resolvedYear}
        </span>
        <span
          className="font-mono uppercase text-[#14110F]/55 tabular-nums"
          style={{ fontSize: c(0.115), letterSpacing: "0.1em" }}
        >
          {totalUploads > 0 ? `${totalUploads} UPLOADS` : "NO LOGS"}
        </span>
      </div>

      {/* Main Chart Body: JAN..DEC tick rows + Vertical Margin Caption */}
      <div className="relative flex flex-1 items-stretch py-[4%]" style={{ gap: c(0.12) }}>
        <div className="flex flex-1 flex-col justify-between">
          {months.map((m) => (
            <div
              key={m.label}
              title={
                m.count > 0
                  ? `${m.label} ${resolvedYear}: ${m.count} upload${m.count === 1 ? "" : "s"}`
                  : `${m.label} ${resolvedYear}: 0 uploads`
              }
              className="flex items-center"
              style={{ gap: c(0.14), height: c(0.46) }}
            >
              <span
                className="w-[2.4em] shrink-0 font-mono text-[#14110F]/70"
                style={{ fontSize: c(0.135), letterSpacing: "0.04em" }}
              >
                {m.label}
              </span>

              <div className="relative flex h-full flex-1 items-center">
                {/* 7 subtle vertical tick guides */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-between"
                >
                  {Array.from({ length: 7 }).map((_, tickIdx) => (
                    <span
                      key={tickIdx}
                      className="block h-[76%] w-[1px] bg-[#14110F]/12"
                    />
                  ))}
                </div>

                {/* Real proportional upload bar */}
                {m.ratio > 0 ? (
                  <span
                    className="relative z-[1] block rounded-full bg-[#1E232A]"
                    style={{
                      width: `${Math.round(m.ratio * 100)}%`,
                      height: c(0.085),
                    }}
                  />
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {/* Vertical right caption */}
        <span
          aria-hidden="true"
          className="flex shrink-0 select-none items-center justify-center font-mono uppercase text-[#14110F]/55"
          style={{
            writingMode: "vertical-rl",
            fontSize: c(0.115),
            letterSpacing: "0.14em",
          }}
        >
          VIDEO UPLOADS · CONSISTENCY
        </span>
      </div>

      {/* Bottom LESS ... MORE legend */}
      <div
        className="flex items-center justify-between border-t border-[#14110F]/12 pt-[5%] font-mono uppercase text-[#14110F]/65"
        style={{ fontSize: c(0.12), letterSpacing: "0.12em" }}
      >
        <span>LESS</span>
        <div className="flex items-center gap-[3px]">
          {LEGEND_TONES.map((hex) => (
            <span
              key={hex}
              aria-hidden="true"
              style={{
                width: c(0.1),
                height: c(0.15),
                borderRadius: "2px",
                backgroundColor: hex,
              }}
            />
          ))}
        </div>
        <span>MORE</span>
      </div>
    </aside>
  );
}

export default SideCard;
