export interface JourneyDividerProps {
  className?: string;
}

export function JourneyDivider({ className = "" }: JourneyDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative max-h-[48px] w-full select-none overflow-hidden bg-[var(--bg)] pt-2 pb-1 ${className}`.trim()}
    >
      <div className="mx-3 flex flex-col items-center gap-2">
        <div className="h-px w-full bg-[#D8D0C4]/80" />
        <div className="h-3 w-[220px] rounded-t-[14px] border border-b-0 border-[#D8D0C4] bg-[#E9E3DA]/65 sm:w-[300px]" />
      </div>
    </div>
  );
}

export default JourneyDivider;
