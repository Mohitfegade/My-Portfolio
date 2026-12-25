import { getAllCoverMetas, getVisibleProjects } from "@/lib/projects/getProject";
import ProjectsClient from "./ProjectsClient";

const ALIGN_TITLE_TO_RING = true;

export function ProjectsSection() {
  const projects = getVisibleProjects();
  if (projects.length === 0) return null;

  const coverMetas = getAllCoverMetas();

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="relative w-full scroll-mt-[calc(var(--nav-height,72px)+16px)] overflow-x-clip bg-[var(--bg)] py-[var(--section-pad-y)] text-[var(--ink)]"
    >
      <div
        className={
          ALIGN_TITLE_TO_RING
            ? "mx-auto w-full px-6 md:px-[4.2%]"
            : "mx-auto w-full max-w-[1440px] px-6"
        }
      >
        <div className="mb-8 flex items-end justify-between">
          <h2
            id="projects-heading"
            className="font-display text-[clamp(36px,5.2vw,58px)] leading-[0.94] tracking-tight text-[#14110F]"
          >
            Built to ship
          </h2>
        </div>
      </div>

      <ProjectsClient projects={projects} coverMetas={coverMetas} />
    </section>
  );
}

export default ProjectsSection;
