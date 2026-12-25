import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Project } from "@/lib/projects/types";
import { siteData } from "@/data/site";
import { isTodo } from "@/lib/todo";
import ProjectGallery from "./ProjectGallery";

export interface ProjectDetailProps {
  project: Project;
  prevProject?: Project | null;
  nextProject?: Project | null;
  isOverlay?: boolean;
  onCloseOverlay?: () => void;
  onNavigateProject?: (slug: string) => void;
}

const STATUS_LABEL: Record<Project["status"], string> = {
  live: "Live",
  "in-progress": "In progress",
  prototype: "Prototype",
};

export function ProjectDetail({
  project,
  prevProject,
  nextProject,
  isOverlay = false,
  onCloseOverlay,
  onNavigateProject,
}: ProjectDetailProps) {
  const hasDate = Boolean(project.dateLabel && !isTodo(project.dateLabel));
  const facts = [
    { label: "Role", value: project.role },
    { label: "Team", value: project.team },
    { label: "Duration", value: project.duration },
    { label: "Date", value: project.dateLabel },
  ].filter((f) => f.value && !isTodo(f.value));

  const cleanStack = project.stack.filter((s) => s && !isTodo(s));
  const hasLive = Boolean(project.links.live && !isTodo(project.links.live));
  const hasGithub = Boolean(
    project.links.github && !isTodo(project.links.github),
  );
  const hasCaseStudy = Boolean(
    project.links.caseStudy && !isTodo(project.links.caseStudy),
  );
  const hasProblem = Boolean(
    project.overview.problem && !isTodo(project.overview.problem),
  );
  const hasSolution = Boolean(
    project.overview.solution && !isTodo(project.overview.solution),
  );
  const cleanFeatures = project.features.filter((f) => f && !isTodo(f));
  const cleanGallery = project.gallery.filter(
    (g) => g.src && !isTodo(g.src) && g.alt && !isTodo(g.alt),
  );
  const hasArchitecture = Boolean(
    project.architectureSrc && !isTodo(project.architectureSrc),
  );
  const hasChallenges = Boolean(
    project.challenges && !isTodo(project.challenges),
  );
  const cleanOutcomes = (project.outcomes ?? []).filter(
    (o) => o.label && !isTodo(o.label) && o.value && !isTodo(o.value),
  );

  return (
    <article className="min-h-screen bg-[#FAF7F2] text-[#14110F]">
      {/* Full-width Hero */}
      <div
        data-detail-hero-cover="true"
        className="relative h-[56vh] min-h-[340px] max-h-[600px] w-full overflow-hidden bg-[#14110F]"
      >
        <Image
          src={project.coverSrc}
          alt={`${project.title} hero cover`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#14110F]/85 via-[#14110F]/35 to-[#14110F]/25"
        />

        <div className="relative z-[2] mx-auto flex h-full w-full max-w-[1160px] flex-col justify-between px-6 pt-24 pb-10 text-[#FFFDF8]">
          <div>
            {isOverlay && onCloseOverlay ? (
              <button
                type="button"
                onClick={onCloseOverlay}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#FFFDF8] hover:bg-white hover:text-[#14110F]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All projects</span>
              </button>
            ) : (
              <Link
                href="/#projects"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#FFFDF8] hover:bg-white hover:text-[#14110F]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All projects</span>
              </Link>
            )}
          </div>

          <div data-detail-stagger="true" className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.14em]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/50 px-3 py-1">
                {project.status === "live" ? (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]"
                  />
                ) : null}
                {STATUS_LABEL[project.status]}
              </span>
              {hasDate ? (
                <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">
                  {project.dateLabel}
                </span>
              ) : null}
            </div>

            <h1 className="font-display text-[clamp(44px,8vw,86px)] uppercase leading-[0.92] tracking-tight">
              {project.title}
            </h1>
            {project.tagline && !isTodo(project.tagline) ? (
              <p className="font-sans text-[clamp(16px,2vw,22px)] text-[#FFFDF8]/90">
                {project.tagline}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto max-w-[1160px] space-y-12 px-6 py-12">
        {/* Facts & Links */}
        {facts.length > 0 || cleanStack.length > 0 || hasLive || hasGithub || hasCaseStudy ? (
          <div
            data-detail-stagger="true"
            className="flex flex-wrap items-start justify-between gap-6 border-b border-[#14110F]/12 pb-8"
          >
            <div className="space-y-4">
              {facts.length > 0 ? (
                <dl className="flex flex-wrap gap-8 font-mono text-xs">
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="uppercase tracking-[0.14em] text-[#14110F]/70">
                        {fact.label}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#14110F]">
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {cleanStack.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {cleanStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full border border-[#14110F]/15 bg-[#FFFDF8] px-3 py-1 font-mono text-xs text-[#14110F]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasLive ? (
                <a
                  href={project.links.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#FF6A13] px-5 py-2.5 font-sans text-sm font-medium text-[#14110F] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
                >
                  <span>Live demo</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}

              {hasGithub ? (
                <a
                  href={project.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#14110F]/20 bg-[#FFFDF8] px-5 py-2.5 font-sans text-sm font-medium text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}

              {hasCaseStudy ? (
                <a
                  href={project.links.caseStudy}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#14110F]/20 bg-[#FFFDF8] px-5 py-2.5 font-sans text-sm font-medium text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
                >
                  <span>Case study</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Overview (renders whichever of problem / solution is present) */}
        {hasProblem || hasSolution ? (
          <section data-detail-stagger="true" className="grid gap-8 md:grid-cols-2">
            {hasProblem ? (
              <div className="rounded-2xl border border-[#14110F]/10 bg-[#FFFDF8] p-6">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Problem
                </p>
                <p className="mt-3 font-sans text-base leading-relaxed text-[#14110F]/85">
                  {project.overview.problem}
                </p>
              </div>
            ) : null}

            {hasSolution ? (
              <div className="rounded-2xl border border-[#14110F]/10 bg-[#FFFDF8] p-6">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#14110F]/70">
                  Solution
                </p>
                <p className="mt-3 font-sans text-base leading-relaxed text-[#14110F]/85">
                  {project.overview.solution}
                </p>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Key Features */}
        {cleanFeatures.length > 0 ? (
          <section data-detail-stagger="true" className="space-y-4">
            <h2 className="font-display text-3xl uppercase tracking-tight text-[#14110F]">
              Key features
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {cleanFeatures.map((feature, idx) => (
                <li
                  key={feature}
                  className="flex items-start gap-3 rounded-xl border border-[#14110F]/10 bg-[#FFFDF8] p-4"
                >
                  <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-sans text-sm leading-relaxed text-[#14110F]/85">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Gallery */}
        {cleanGallery.length > 0 ? (
          <div data-detail-stagger="true">
            <ProjectGallery items={cleanGallery} />
          </div>
        ) : null}

        {/* Optional Architecture Diagram */}
        {hasArchitecture && project.architectureSrc ? (
          <section data-detail-stagger="true" className="space-y-4">
            <h2 className="font-display text-3xl uppercase tracking-tight text-[#14110F]">
              Architecture
            </h2>
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#14110F]/12 bg-[#FFFDF8]">
              <Image
                src={project.architectureSrc}
                alt={`${project.title} architecture diagram`}
                fill
                loading="lazy"
                sizes="(max-width: 1160px) calc(100vw - 48px), 1112px"
                className="object-contain"
              />
            </div>
          </section>
        ) : null}

        {/* Challenges */}
        {hasChallenges ? (
          <section data-detail-stagger="true" className="space-y-3">
            <h2 className="font-display text-3xl uppercase tracking-tight text-[#14110F]">
              Challenges &amp; learnings
            </h2>
            <p className="max-w-3xl font-sans text-base leading-relaxed text-[#14110F]/85">
              {project.challenges}
            </p>
          </section>
        ) : null}

        {/* Outcomes */}
        {cleanOutcomes.length > 0 ? (
          <section data-detail-stagger="true" className="space-y-4">
            <h2 className="font-display text-3xl uppercase tracking-tight text-[#14110F]">
              Outcomes
            </h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {cleanOutcomes.map((o) => (
                <div
                  key={o.label}
                  className="rounded-2xl border border-[#14110F]/10 bg-[#FFFDF8] p-5"
                >
                  <p className="font-display text-4xl text-[#14110F]">{o.value}</p>
                  <p className="mt-1 font-mono text-xs uppercase tracking-wider text-[#14110F]/70">
                    {o.label}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Previous / Next */}
        {prevProject || nextProject ? (
          <nav
            aria-label="More projects"
            className="flex flex-wrap items-center justify-between gap-4 border-t border-[#14110F]/12 pt-8"
          >
            {prevProject ? (
              isOverlay && onNavigateProject ? (
                <button
                  type="button"
                  onClick={() => onNavigateProject(prevProject.slug)}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#14110F] hover:text-[var(--accent-text)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{prevProject.title}</span>
                </button>
              ) : (
                <Link
                  href={`/projects/${prevProject.slug}`}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#14110F] hover:text-[var(--accent-text)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{prevProject.title}</span>
                </Link>
              )
            ) : (
              <span />
            )}

            {nextProject ? (
              isOverlay && onNavigateProject ? (
                <button
                  type="button"
                  onClick={() => onNavigateProject(nextProject.slug)}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#14110F] hover:text-[var(--accent-text)]"
                >
                  <span>{nextProject.title}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={`/projects/${nextProject.slug}`}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#14110F] hover:text-[var(--accent-text)]"
                >
                  <span>{nextProject.title}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )
            ) : null}
          </nav>
        ) : null}

        {/* Closing Let's talk band */}
        <section className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#14110F] px-8 py-10 text-[#FFFDF8]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FF6A13]">
              Let&apos;s talk
            </p>
            <h2 className="mt-1 font-display text-4xl uppercase tracking-tight">
              Want to build together?
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/#footer"
              onClick={onCloseOverlay}
              className="rounded-full bg-[#FF6A13] px-5 py-2.5 font-sans text-sm font-medium text-[#14110F] hover:opacity-90"
            >
              Contact
            </Link>
            <a
              href={siteData.resume.path}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-white/25 px-5 py-2.5 font-sans text-sm font-medium text-[#FFFDF8] hover:bg-white hover:text-[#14110F]"
            >
              Resume
            </a>
          </div>
        </section>
      </div>
    </article>
  );
}

export default ProjectDetail;
