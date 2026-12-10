"use client";

import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { BentoCard } from "@/components/BentoCard";
import aboutData from "@/data/about";
import defaultProjects from "@/data/projects";
import { useCountUp, useInViewOnce } from "@/lib/sectionMotion";

export interface StatsTileProps {
  projectCount?: number;
  communityCount?: number;
  yearOfStudy?: number;
  labels?: {
    projects: string;
    communities: string;
    year: string;
  };
  className?: string;
}

function formatStatValue(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return String(safe).padStart(2, "0");
}

export function StatsTile({
  projectCount = defaultProjects.length,
  communityCount = aboutData.credentials.length,
  yearOfStudy = aboutData.stats.yearOfStudy,
  labels = {
    projects: aboutData.stats.projectsLabel,
    communities: aboutData.stats.communitiesLabel,
    year: aboutData.stats.yearLabel,
  },
  className = "",
}: StatsTileProps) {
  const containerRef = useRef<HTMLDListElement>(null);
  const inView = useInViewOnce(containerRef);
  const prefersReducedMotion = useReducedMotion();

  const animatedProjects = useCountUp(projectCount, inView);
  const animatedCommunities = useCountUp(communityCount, inView);
  const animatedYear = useCountUp(yearOfStudy, inView);

  const items = [
    {
      key: "projects",
      target: projectCount,
      animated: animatedProjects,
      label: labels.projects,
    },
    {
      key: "communities",
      target: communityCount,
      animated: animatedCommunities,
      label: labels.communities,
    },
    {
      key: "year",
      target: yearOfStudy,
      animated: animatedYear,
      label: labels.year,
    },
  ] as const;

  return (
    <BentoCard
      tilt
      maxTiltDeg={3}
      as="article"
      ariaLabel="Key portfolio statistics"
      className={`flex flex-col justify-center p-6 sm:p-7 ${className}`.trim()}
    >
      <dl
        ref={containerRef}
        className="grid grid-cols-3 divide-x divide-[#E9E3DA]"
      >
        {items.map((item, index) => {
          const displayed = formatStatValue(
            prefersReducedMotion ? item.target : item.animated
          );
          const finalValue = formatStatValue(item.target);
          const colPadding =
            index === 0
              ? "pr-3 sm:pr-5"
              : index === 1
                ? "px-3 sm:px-5"
                : "pl-3 sm:pl-5";

          return (
            <div
              key={item.key}
              className={`flex flex-col-reverse justify-end gap-2 ${colPadding}`}
            >
              <dt className="font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.12em] leading-snug text-[#14110F]/70">
                {item.label}
              </dt>
              <dd className="font-display text-4xl sm:text-5xl leading-[0.95] tracking-tight text-[#14110F] tabular-nums">
                <span aria-hidden="true">{displayed}</span>
                <span className="sr-only">{finalValue}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </BentoCard>
  );
}

export default StatsTile;
