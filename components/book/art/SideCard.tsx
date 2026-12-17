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

interface HeatCell {
  key: string;
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

const CELL_COLORS: Record<HeatCell["level"], string> = {
  0: "#D5D9E2",
  1: "#F4B497",
  2: "#F08358",
  3: "#EA5242",
  4: "#B5251A",
};

function buildHeatGrid(
  uploadDays: UploadDayPoint[],
  anchorYear: number,
): HeatCell[] {
  const byDate = new Map<string, number>();
  let maxCount = 0;

  for (const item of uploadDays) {
    const count = Math.max(0, Number(item.count) || 0);
    byDate.set(item.date, count);
    if (count > maxCount) maxCount = count;
  }

  const totalCols = 14;
  const totalRows = 16;
  const totalCells = totalCols * totalRows;

  let endMs = Date.UTC(anchorYear, 11, 31);
  if (uploadDays.length > 0) {
    const sorted = [...uploadDays].sort((a, b) => a.date.localeCompare(b.date));
    const latest = sorted[sorted.length - 1]?.date;
    const parsed = latest ? Date.parse(`${latest}T00:00:00Z`) : Number.NaN;
    if (!Number.isNaN(parsed)) {
      endMs = parsed;
    }
  }

  const cells: HeatCell[] = [];
  const dayMs = 86_400_000;
  for (let i = totalCells - 1; i >= 0; i--) {
    const iso = new Date(endMs - i * dayMs).toISOString().slice(0, 10);
    const count = byDate.get(iso) ?? 0;
    let level: HeatCell["level"] = 0;
    if (count > 0) {
      if (maxCount <= 1) level = 4;
      else if (count >= maxCount * 0.75) level = 4;
      else if (count >= maxCount * 0.5) level = 3;
      else if (count >= maxCount * 0.25) level = 2;
      else level = 1;
    }
    cells.push({
      key: `${iso}-${i}`,
      date: iso,
      count,
      level,
    });
  }
  return cells;
}

/**
 * Light gray archive slip card (4.1c x 8.5c) sliding out beside the YouTube spread,
 * showing the real upload heat strip from YouTube uploadDays (never invented numbers).
 */
export function SideCard({
  uploadDays = [],
  year = 2026,
  className = "",
}: SideCardProps) {
  const cells = useMemo(
    () => buildHeatGrid(uploadDays, year),
    [uploadDays, year],
  );

  const totalUploads = useMemo(
    () => uploadDays.reduce((sum, d) => sum + Math.max(0, Number(d.count) || 0), 0),
    [uploadDays],
  );

  return (
    <aside
      aria-label={`YouTube ${year} upload rhythm slip card`}
      className={`flex h-full w-full flex-col justify-between bg-[#ECEEF2] text-[#14110F] shadow-[0_18px_36px_rgba(0,0,0,0.34)] ${className}`.trim()}
      style={{
        borderRadius: c(0.24),
        padding: `${c(0.32)} ${c(0.3)} ${c(0.26)}`,
        border: "1px solid rgba(20, 17, 15, 0.14)",
      }}
    >
      <div className="flex items-baseline justify-between border-b border-[#14110F]/12 pb-[6%]">
        <span
          className="font-display tracking-tight text-[#14110F]"
          style={{ fontSize: c(0.5), lineHeight: 0.95 }}
        >
          {year}
        </span>
        <span
          className="font-mono uppercase text-[#14110F]/65"
          style={{ fontSize: c(0.13), letterSpacing: "0.14em" }}
        >
          {totalUploads > 0 ? `${totalUploads} UPLOADS` : "UPLOAD LOG"}
        </span>
      </div>

      <div className="my-auto py-[5%]">
        <div
          className="grid gap-[2px]"
          style={{
            gridTemplateColumns: "repeat(14, minmax(0, 1fr))",
          }}
        >
          {cells.map((cell) => (
            <span
              key={cell.key}
              title={
                cell.count > 0
                  ? `${cell.date}: ${cell.count} upload${cell.count === 1 ? "" : "s"}`
                  : `${cell.date}: no uploads`
              }
              style={{
                aspectRatio: "1 / 1",
                borderRadius: "2px",
                backgroundColor: CELL_COLORS[cell.level],
              }}
            />
          ))}
        </div>

        {totalUploads === 0 ? (
          <p
            className="mt-[8%] font-mono uppercase text-[#14110F]/55"
            style={{ fontSize: c(0.13), letterSpacing: "0.1em" }}
          >
            Connect YouTube API for live cadence.
          </p>
        ) : null}
      </div>

      <div
        className="flex items-center justify-between border-t border-[#14110F]/12 pt-[6%] font-mono uppercase text-[#14110F]/65"
        style={{ fontSize: c(0.13), letterSpacing: "0.14em" }}
      >
        <span>LESS</span>
        <div className="flex items-center gap-[3px]">
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              aria-hidden="true"
              style={{
                width: c(0.14),
                height: c(0.14),
                borderRadius: "2px",
                backgroundColor: CELL_COLORS[lvl],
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
