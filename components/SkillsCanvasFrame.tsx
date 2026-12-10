"use client";

import type { ReactNode, RefObject } from "react";
import { SKILLS_COPY } from "@/data/skills";
import SectionDivider from "./SectionDivider";

export interface SkillsCanvasFrameProps {
  children: ReactNode;
  controls?: ReactNode;
  canvasRef?: RefObject<HTMLDivElement | null>;
  hasDraggedOnce?: boolean;
  showDivider?: boolean;
  className?: string;
}

function SkillsTopDivider() {
  return <SectionDivider variant="about-to-skills" className="mb-8 sm:mb-10" />;
}

export function SkillsCanvasFrame({
  children,
  controls,
  canvasRef,
  hasDraggedOnce = false,
  showDivider = true,
  className = "",
}: SkillsCanvasFrameProps) {
  return (
    <>
      {showDivider ? <SkillsTopDivider /> : null}

      <div
        ref={canvasRef}
        style={{ touchAction: "pan-y" }}
        className={`relative mx-auto h-[clamp(600px,78svh,660px)] w-full max-w-[1440px] touch-pan-y overflow-hidden rounded-[32px] border border-[#D8D0C4] bg-[#FFFDF8] shadow-[inset_0_2px_18px_rgba(20,17,15,0.04)] sm:h-[clamp(460px,62svh,560px)] ${className}`.trim()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-35"
          style={{
            backgroundImage: "radial-gradient(#BDB3A5 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[110px]"
        />

        <p
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-4 left-5 z-[2] select-none font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#6E655C] transition-opacity duration-300 ease-out motion-reduce:transition-none sm:bottom-5 sm:left-7 ${
            hasDraggedOnce ? "opacity-0" : "opacity-100"
          }`}
        >
          {SKILLS_COPY.dragHint}
        </p>

        {controls ? (
          <div className="relative z-[30] px-4 pt-4 sm:px-6 sm:pt-5">
            {controls}
          </div>
        ) : null}

        {children}
      </div>
    </>
  );
}

export default SkillsCanvasFrame;
