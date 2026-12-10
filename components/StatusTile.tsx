"use client";

import type { MouseEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import BentoCard from "@/components/BentoCard";
import aboutData from "@/data/about";

export interface StatusTileProps {
  text?: string;
  ctaLabel?: string;
  ctaHref?: string;
  className?: string;
}

export function StatusTile({
  text = aboutData.status.text,
  ctaLabel = aboutData.status.ctaLabel,
  ctaHref = aboutData.status.ctaHref,
  className = "",
}: StatusTileProps) {
  const prefersReducedMotion = useReducedMotion();

  const handleCtaClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!ctaHref || !ctaHref.startsWith("#") || ctaHref.length <= 1) return;
    const target = document.getElementById(ctaHref.slice(1));
    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });

    if (typeof window !== "undefined" && window.history?.replaceState) {
      window.history.replaceState(null, "", ctaHref);
    }
  };

  return (
    <BentoCard
      tilt
      maxTiltDeg={3}
      hoverLift
      className={`h-full p-5 sm:p-6 flex flex-col justify-between gap-5 ${className}`.trim()}
    >
      <div className="flex flex-col gap-3">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#14110F]/70">
          STATUS
        </span>

        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="relative inline-flex h-3 w-3 shrink-0 items-center justify-center"
          >
            {!prefersReducedMotion && (
              <motion.span
                initial={false}
                animate={{
                  scale: [1, 1.85, 1],
                  opacity: [0.55, 0, 0.55],
                }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute inset-0 rounded-full bg-[#FF6A13]"
              />
            )}
            <motion.span
              initial={false}
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      scale: [1, 1.08, 1],
                      opacity: [1, 0.85, 1],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 2.2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
              }
              className="relative h-2.5 w-2.5 rounded-full bg-[#FF6A13]"
            />
          </span>

          <p className="font-sans text-lg sm:text-xl font-semibold tracking-tight text-[#14110F]">
            {text}
          </p>
        </div>
      </div>

      <div className="pt-1">
        <a
          href={ctaHref}
          onClick={handleCtaClick}
          className="group/cta inline-flex w-full sm:w-auto items-center justify-between sm:justify-center gap-2 rounded-full bg-[#14110F] px-4 py-2.5 font-sans text-sm font-medium text-[#FFFDF8] transition-colors duration-200 hover:bg-[#FF6A13] hover:text-[#14110F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A13] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF8] motion-reduce:transition-none"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5 motion-reduce:transition-none motion-reduce:transform-none"
          />
        </a>
      </div>
    </BentoCard>
  );
}

export default StatusTile;
