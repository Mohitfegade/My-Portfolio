"use client";

import Image from "next/image";
import type { MouseEvent } from "react";
import type { Project, ProjectCoverMeta } from "@/lib/projects/types";
import "./projects.css";

export interface ProjectCardProps {
  project: Project;
  coverMeta?: ProjectCoverMeta;
  priority?: boolean;
  onCardClick?: (e: MouseEvent<HTMLAnchorElement>, project: Project) => void;
  onFocusCard?: () => void;
  dimOpacity?: number;
  disableDim?: boolean;
  tabIndex?: number;
}

function scrimOpacityFromLuminance(lum: number): number {
  // Higher bottom luminance gets a darker scrim so white text stays >= 4.5:1
  return Math.max(0.58, Math.min(0.84, 0.44 + lum * 0.44));
}

export function ProjectCard({
  project,
  coverMeta,
  priority = false,
  onCardClick,
  onFocusCard,
  dimOpacity = 0,
  disableDim = false,
  tabIndex = 0,
}: ProjectCardProps) {
  const lum = coverMeta?.luminance ?? 0.5;
  const scrimAlpha = scrimOpacityFromLuminance(lum);
  const blurSrc = project.coverSrc.replace(/cover\.webp$/i, "cover-blur.webp");

  return (
    <a
      href={`/projects/${project.slug}`}
      onClick={(e) => onCardClick?.(e, project)}
      onFocus={onFocusCard}
      tabIndex={tabIndex}
      draggable={false}
      data-project-card={project.slug}
      aria-label={`${project.title} — ${project.blurb}`}
      className="projects-card group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13]"
    >
      {/* Layer 1: Full-bleed cover */}
      <Image
        src={project.coverSrc}
        alt={`${project.title} project preview`}
        fill
        priority={priority}
        sizes="(max-width: 639px) 86vw, (max-width: 1023px) 44vw, 680px"
        className="projects-card-cover"
        draggable={false}
        data-project-cover={project.slug}
      />

      {/* Layer 2: Static pre-blurred bottom copy (replaces backdrop-filter) */}
      <Image
        src={blurSrc}
        alt=""
        aria-hidden="true"
        width={640}
        height={332}
        loading={priority ? "eager" : "lazy"}
        className="projects-card-blur"
        draggable={false}
      />

      {/* Layer 3: Bottom-only luminance-driven dark scrim for >= 4.5:1 contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%]"
        style={{
          background: `linear-gradient(to top, rgba(12, 10, 9, ${scrimAlpha.toFixed(2)}) 0%, rgba(12, 10, 9, ${(scrimAlpha * 0.58).toFixed(2)}) 52%, transparent 100%)`,
        }}
      />

      {/* Content */}
      <div className="relative z-[2] flex h-full w-full flex-col justify-end p-[4.5cqw]">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 max-w-[70%]">
            <h3 className="font-sans text-[clamp(14px,4.4cqw,30px)] font-semibold leading-[1.1] tracking-[-0.02em] text-[#FFFDF8]">
              {project.title}
            </h3>
            <p className="mt-[1cqw] line-clamp-2 font-sans text-[clamp(10px,2.5cqw,16px)] leading-[1.3] text-[#FFFDF8]/92">
              {project.blurb}
            </p>
          </div>

          <span className="projects-card-pill shrink-0 rounded-full px-[3cqw] py-[1.4cqw] font-sans text-[clamp(10px,2.3cqw,14px)] font-medium leading-none">
            Learn more
          </span>
        </div>
      </div>

      {/* Depth dimming overlay controlled directly by cylinder ring */}
      {!disableDim ? (
        <div
          aria-hidden="true"
          data-card-dim={project.slug}
          className="pointer-events-none absolute inset-0 z-[3] bg-[#14110F]"
          style={{ opacity: dimOpacity }}
        />
      ) : null}
    </a>
  );
}

export default ProjectCard;
