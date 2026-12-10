"use client";

import type { CSSProperties, ReactNode, RefObject } from "react";
import { useCardSpotlight } from "@/hooks/useCardSpotlight";

export interface BentoCardProps {
  children: ReactNode;
  className?: string;
  tilt?: boolean;
  maxTiltDeg?: number;
  hoverLift?: boolean;
  interactive?: boolean;
  as?: "div" | "article" | "section";
  ariaLabel?: string;
  tabIndex?: number;
}

const SPOTLIGHT_OVERLAY_STYLE: CSSProperties = {
  background:
    "radial-gradient(420px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), rgba(255, 106, 19, 0.09), rgba(255, 244, 232, 0.045) 45%, transparent 72%)",
  opacity: "var(--spotlight-opacity, 0)",
};

export function BentoCard({
  children,
  className = "",
  tilt = true,
  maxTiltDeg,
  hoverLift = true,
  interactive = true,
  as = "div",
  ariaLabel,
  tabIndex,
}: BentoCardProps) {
  const { ref, isInteractive } = useCardSpotlight<HTMLElement>({
    tilt,
    maxTiltDeg,
    disabled: !interactive,
  });

  const liftClasses =
    isInteractive && hoverLift !== false
      ? "transition-[translate] duration-200 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      : "";

  const cardStyle: CSSProperties | undefined =
    isInteractive && tilt !== false
      ? {
          transform:
            "perspective(900px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))",
        }
      : undefined;

  const Tag = as;

  return (
    <Tag
      ref={ref as RefObject<HTMLDivElement | null>}
      aria-label={ariaLabel}
      tabIndex={tabIndex}
      style={cardStyle}
      className={`relative overflow-hidden rounded-[24px] border border-[#D8D0C4] bg-[#FFFDF8] shadow-[0_12px_32px_-20px_rgba(20,17,15,0.14)] focus-visible:outline-2 focus-visible:outline-[#FF6A13] focus-visible:outline-offset-2 ${liftClasses} ${className}`.trim()}
    >
      <div
        aria-hidden="true"
        style={SPOTLIGHT_OVERLAY_STYLE}
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ease-out motion-reduce:transition-none"
      />
      {children}
    </Tag>
  );
}

export default BentoCard;
