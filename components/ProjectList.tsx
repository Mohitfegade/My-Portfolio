"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, ArrowUpRight, Code2 } from "lucide-react";
import { WORK_EASE, WORK_VIEWPORT } from "@/lib/workMotion";
import type { Project } from "@/types/work";

export interface ProjectListProps {
  projects: Project[];
  onSelect: (project: Project, triggerEl: HTMLElement | null) => void;
  selectedId?: string | null;
}

const listVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: WORK_EASE,
    },
  },
};

const reducedItemVariants: Variants = {
  hidden: { opacity: 1, y: 0 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0 },
  },
};

export function ProjectList({
  projects,
  onSelect,
  selectedId = null,
}: ProjectListProps) {
  const prefersReducedMotion = useReducedMotion();

  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--ink)]/12 bg-[var(--surface)] p-8 text-center text-[var(--ink)]">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--ink)]/60">
          No projects available
        </p>
      </div>
    );
  }

  return (
    <motion.ul
      aria-label="Projects list"
      variants={prefersReducedMotion ? undefined : listVariants}
      initial={prefersReducedMotion ? false : "hidden"}
      whileInView="visible"
      viewport={WORK_VIEWPORT}
      className="flex flex-col gap-4"
    >
      {projects.map((project, index) => {
        const isSelected = project.id === selectedId;
        const formattedIndex = String(index + 1).padStart(2, "0");
        const liveUrl = project.links?.live?.trim();
        const githubUrl = project.links?.github?.trim();
        const hasLinks = Boolean(liveUrl || githubUrl);

        return (
          <motion.li
            key={project.id}
            variants={prefersReducedMotion ? reducedItemVariants : itemVariants}
            aria-current={isSelected ? "true" : undefined}
            className={`group relative overflow-hidden rounded-2xl border transition-[border-color,background-color,box-shadow] duration-200 motion-reduce:transition-none ${
              isSelected
                ? "border-[var(--accent)] bg-[var(--surface)] shadow-[0_12px_32px_-16px_rgba(255,106,19,0.28)]"
                : "border-[var(--ink)]/14 bg-[var(--surface)]/85 hover:border-[var(--ink)]/35 hover:bg-[var(--surface)] hover:shadow-[0_12px_28px_-16px_rgba(20,17,15,0.14)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 w-1 transition-colors duration-200 motion-reduce:transition-none ${
                isSelected
                  ? "bg-[var(--accent)]"
                  : "bg-transparent group-hover:bg-[var(--accent)]/60"
              }`}
            />

            <article className="grid grid-cols-1 gap-5 p-5 sm:p-6 md:grid-cols-[auto_1fr_auto] md:items-center md:gap-7">
              <div className="flex items-baseline justify-between gap-4 md:block md:w-16">
                <span
                  className={`font-display text-3xl leading-none tabular-nums tracking-tight transition-colors duration-200 motion-reduce:transition-none sm:text-4xl ${
                    isSelected
                      ? "text-[var(--accent)]"
                      : "text-[var(--ink)]/30 group-hover:text-[var(--accent)]"
                  }`}
                >
                  {formattedIndex}
                </span>

                {isSelected ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink)] md:hidden">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                    />
                    Selected
                  </span>
                ) : null}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-sans text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                    {project.name}
                  </h3>

                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--ink)]/15 bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)]/75">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        isSelected ? "bg-[var(--accent)]" : "bg-[var(--ink)]/45"
                      }`}
                    />
                    <span className="truncate">{project.status}</span>
                  </span>

                  {isSelected ? (
                    <span className="hidden items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink)] md:inline-flex">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                      />
                      Selected
                    </span>
                  ) : null}
                </div>

                <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]/75 sm:text-base">
                  {project.oneLiner}
                </p>

                {project.stack.length > 0 ? (
                  <ul
                    aria-label={`${project.name} tech stack`}
                    className="mt-4 flex flex-wrap gap-1.5"
                  >
                    {project.stack.map((tech, techIndex) => (
                      <li
                        key={`${project.id}-stack-${techIndex}`}
                        className="rounded-md border border-[var(--ink)]/12 bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] tracking-wide text-[var(--ink)]/80"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--ink)]/10 pt-4 md:flex-nowrap md:justify-end md:border-t-0 md:pt-0">
                {hasLinks ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {liveUrl ? (
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--ink)]/20 bg-[var(--bg)] px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] motion-reduce:transition-none"
                      >
                        <span>Live</span>
                        <span className="sr-only">
                          {" "}
                          site for {project.name} (opens in new tab)
                        </span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[var(--accent)]"
                          aria-hidden="true"
                        />
                      </a>
                    ) : null}

                    {githubUrl ? (
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ink)]/20 bg-[var(--bg)] px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--ink)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] motion-reduce:transition-none"
                      >
                        <Code2
                          className="h-3.5 w-3.5 text-[var(--ink)]/70"
                          aria-hidden="true"
                        />
                        <span>GitHub</span>
                        <span className="sr-only">
                          {" "}
                          repository for {project.name} (opens in new tab)
                        </span>
                      </a>
                    ) : null}
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={(e) => onSelect(project, e.currentTarget)}
                  aria-haspopup="dialog"
                  aria-expanded={isSelected}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] motion-reduce:transition-none ${
                    isSelected
                      ? "bg-[var(--accent)] text-[var(--ink)]"
                      : "bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span>Details</span>
                  <span className="sr-only"> for {project.name}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

export default ProjectList;
