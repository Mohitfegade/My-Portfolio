const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"] as const;
const WEEKDAY_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export interface WeekdayBarsProps {
  weekdayTotals: readonly number[];
}

export function WeekdayBars({ weekdayTotals }: WeekdayBarsProps) {
  if (
    weekdayTotals.length === 0 ||
    weekdayTotals.every((count) => count <= 0)
  ) {
    return null;
  }

  const normalized = WEEKDAY_LABELS.map((_, idx) => weekdayTotals[idx] ?? 0);
  const maxVal = Math.max(...normalized);
  const peakIndex = normalized.findIndex((c) => c === maxVal && c > 0);

  return (
    <div className="mt-2.5">
      <p className="mb-1.5 font-sans text-[12px] font-bold leading-tight text-[#14110F]">
        Every day of the week
      </p>

      <div
        role="img"
        aria-label={`Every day of the week: ${normalized
          .map((n, i) => `${WEEKDAY_FULL[i]} ${n}`)
          .join(", ")}`}
        className="grid grid-cols-7 items-end gap-2"
      >
        {normalized.map((count, idx) => {
          const isPeak = idx === peakIndex;
          const barHeightPx =
            maxVal > 0 && count > 0
              ? Math.max(6, Math.round((count / maxVal) * 48))
              : 6;

          return (
            <div
              key={`${WEEKDAY_FULL[idx]}-${idx}`}
              className="flex flex-col items-center justify-end gap-1"
            >
              <span className="font-mono text-[10px] leading-none tabular-nums text-[#14110F]/75">
                {count}
              </span>
              <div className="flex h-[48px] w-full items-end justify-center">
                <div
                  data-rise-bar={idx}
                  style={{ height: `${barHeightPx}px` }}
                  className={`w-full max-w-[20px] rounded-t-[5px] transition-[height] duration-300 motion-reduce:transition-none ${
                    count > 0 ? "bg-[#14110F]" : "bg-[#D8D0C4]"
                  } ${isPeak ? "ring-2 ring-[#FF6A13]" : ""}`}
                />
              </div>
              <span
                aria-hidden="true"
                className="font-mono text-[11px] font-medium leading-none text-[#14110F]/70"
              >
                {WEEKDAY_LABELS[idx]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WeekdayBars;
