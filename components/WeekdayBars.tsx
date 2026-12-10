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

  return (
    <div className="mt-6">
      <p className="mb-3 font-sans text-xs font-bold text-[#14110F]">
        Every day of the week
      </p>

      <div
        role="img"
        aria-label={`Every day of the week: ${normalized
          .map((n, i) => `${WEEKDAY_FULL[i]} ${n}`)
          .join(", ")}`}
        className="grid h-32 grid-cols-7 items-end gap-2 pt-3"
      >
        {normalized.map((count, idx) => {
          const isPeak = count === maxVal && count > 0;
          const heightPct =
            maxVal > 0 && count > 0
              ? Math.max(12, Math.round((count / maxVal) * (isPeak ? 100 : 88)))
              : 4;

          return (
            <div
              key={`${WEEKDAY_FULL[idx]}-${idx}`}
              className="flex h-full flex-col items-center justify-end gap-1"
            >
              <span className="font-mono text-[10px] tabular-nums text-[#14110F]/75">
                {count}
              </span>
              <div className="flex h-20 w-full items-end justify-center">
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[20px] rounded-t-[6px] transition-[height] duration-300 motion-reduce:transition-none ${
                    count > 0 ? "bg-[#14110F]" : "bg-[#D8D0C4]"
                  } ${isPeak ? "ring-2 ring-[#FF6A13]/40" : ""}`}
                />
              </div>
              <span
                aria-hidden="true"
                className="font-mono text-[11px] font-medium text-[#14110F]/70"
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
