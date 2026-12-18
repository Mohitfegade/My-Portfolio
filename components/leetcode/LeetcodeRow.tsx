export interface LeetcodeRowProps {
  label: string;
  color: string;
  solved: number;
  total: number;
  categorySlug?: string;
}

export function LeetcodeRow({
  label,
  color,
  solved,
  total,
  categorySlug,
}: LeetcodeRowProps) {
  const safeSolved = Number.isFinite(solved) ? Math.max(0, solved) : 0;
  const safeTotal = Number.isFinite(total) ? Math.max(0, total) : 0;
  const pct =
    safeTotal > 0
      ? Math.min(100, Math.max(0, Math.round((safeSolved / safeTotal) * 1000) / 10))
      : 0;

  return (
    <div
      data-cat-hover={categorySlug}
      className="flex h-[42px] flex-col justify-center gap-1 rounded-lg px-1.5 transition-colors hover:bg-[#14110F]/[0.04]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            style={{ backgroundColor: color }}
            className="h-3 w-3 shrink-0 rounded-[3px] border border-[#14110F]/15"
          />
          <span className="truncate font-sans text-[14px] font-bold leading-none text-[#14110F]">
            {label}
          </span>
        </div>

        <span className="shrink-0 font-mono text-[13px] font-bold leading-none tabular-nums text-[#14110F]">
          {safeSolved.toLocaleString("en-US")} / {safeTotal.toLocaleString("en-US")}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={`${label} problems solved`}
        aria-valuenow={safeSolved}
        aria-valuemin={0}
        aria-valuemax={Math.max(safeTotal, safeSolved, 1)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[#14110F]/10"
      >
        <div
          style={{ width: `${pct}%`, backgroundColor: color }}
          className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
        />
      </div>
    </div>
  );
}

export default LeetcodeRow;
