"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DeskMat } from "@/components/story/scene/DeskMat";
import { LeafShadows } from "@/components/story/scene/LeafShadows";
import "./scene.css";

export interface StageProps {
  children: ReactNode;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Full-bleed viewport-filling desk stage (SPEC 1 & SPEC 4):
 * - width 100vw, height max(100vh, 640px), unit `c = stageHeight / 13.9`
 * - Layer stack: DeskMat (z-0) -> LeafShadows "under" (z-2, 0.65) -> Book + Ornaments (z-10..30) -> LeafShadows "over" (z-40, 0.30)
 */
export function Stage({
  children,
  reducedMotion = false,
  className = "",
}: StageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={stageRef}
      className={`passport-stage-band ${className}`.trim()}
    >
      <div className="passport-stage-viewport">
        <DeskMat />
        <LeafShadows layer="under" inView={inView} reducedMotion={reducedMotion} />
        <div className="relative z-10 h-full w-full">{children}</div>
        <LeafShadows layer="over" inView={inView} reducedMotion={reducedMotion} />
      </div>
    </div>
  );
}

export default Stage;
