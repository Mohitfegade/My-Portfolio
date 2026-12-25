"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Project, ProjectCoverMeta } from "@/lib/projects/types";
import CylinderRing from "./CylinderRing";

const ProjectOverlay = dynamic(() => import("./ProjectOverlay"), {
  ssr: false,
});

export interface ProjectsClientProps {
  projects: Project[];
  coverMetas: Record<string, ProjectCoverMeta>;
}

export function ProjectsClient({
  projects,
  coverMetas,
}: ProjectsClientProps) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);
  const savedScrollYRef = useRef(0);

  const openProject = useCallback(
    (project: Project, rect: DOMRect, triggerEl: HTMLElement) => {
      savedScrollYRef.current = window.scrollY;
      triggerElRef.current = triggerEl;
      setSourceRect(rect);
      setOpenSlug(project.slug);
      try {
        window.history.pushState({ projectSlug: project.slug }, "", `/projects/${project.slug}`);
      } catch {
        // Ignore history restriction
      }
    },
    [],
  );

  const closeOverlay = useCallback((fromPopState = false) => {
    setOpenSlug(null);
    setSourceRect(null);
    if (!fromPopState && window.location.pathname.startsWith("/projects/")) {
      try {
        window.history.pushState({}, "", "/#projects");
      } catch {
        // Ignore history restriction
      }
    }
    window.requestAnimationFrame(() => {
      window.scrollTo({
        top: savedScrollYRef.current,
        behavior: "instant" as ScrollBehavior,
      });
      triggerElRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      if (path.startsWith("/projects/")) {
        const slug = path.replace(/^\/projects\//, "").replace(/\/.*$/, "");
        if (projects.some((p) => p.slug === slug)) {
          setSourceRect(null);
          setOpenSlug(slug);
          return;
        }
      }
      if (openSlug !== null) {
        closeOverlay(true);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [openSlug, projects, closeOverlay]);

  const activeProject = openSlug
    ? projects.find((p) => p.slug === openSlug) ?? null
    : null;

  return (
    <>
      <CylinderRing
        projects={projects}
        coverMetas={coverMetas}
        onOpenProject={openProject}
      />

      {activeProject ? (
        <ProjectOverlay
          project={activeProject}
          sourceRect={sourceRect}
          allProjects={projects}
          onClose={() => closeOverlay(false)}
          onSelectProject={(slug) => {
            setSourceRect(null);
            setOpenSlug(slug);
            try {
              window.history.pushState({ projectSlug: slug }, "", `/projects/${slug}`);
            } catch {
              // Ignore history restriction
            }
          }}
        />
      ) : null}
    </>
  );
}

export default ProjectsClient;
