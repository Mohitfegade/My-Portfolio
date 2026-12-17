"use client";

import { c } from "@/lib/story/stageUnits";

export interface LeftTabProps {
  visible?: boolean;
  label?: string;
  onClick?: () => void;
  className?: string;
}

/**
 * White rounded bookmark ear peeking from the left edge of the open spread.
 */
export function LeftTab({
  visible = true,
  label = "ID · COVER",
  onClick,
  className = "",
}: LeftTabProps) {
  if (!visible) return null;

  const boxStyle: React.CSSProperties = {
    left: c(-0.78),
    bottom: c(0.65),
    width: c(0.95),
    height: c(2.25),
    borderTopLeftRadius: c(0.32),
    borderBottomLeftRadius: c(0.32),
    background: "linear-gradient(180deg, #FBF8F2 0%, #EDE7DA 100%)",
    border: "1px solid rgba(20, 17, 15, 0.14)",
    boxShadow: "-4px 6px 14px rgba(0, 0, 0, 0.22)",
  };

  const inner = (
    <div className="flex h-full w-full items-center justify-center pr-[22%]">
      <span
        className="font-mono uppercase text-[#14110F]/70"
        style={{
          fontSize: c(0.14),
          letterSpacing: "0.18em",
          writingMode: "vertical-rl",
          transform: "rotate(180deg)",
        }}
      >
        {label}
      </span>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Jump to Identity page"
        style={boxStyle}
        className={`pointer-events-auto absolute z-[12] hidden cursor-pointer transition-transform duration-200 hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13] md:block ${className}`.trim()}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      aria-hidden="true"
      style={boxStyle}
      className={`pointer-events-none absolute z-[12] hidden md:block ${className}`.trim()}
    >
      {inner}
    </div>
  );
}

export default LeftTab;
