"use client";

import { useCallback, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { gsap } from "@/lib/gsap/register";
import type { Project } from "@/lib/projects/types";
import ProjectDetail from "./ProjectDetail";

export interface ProjectOverlayProps {
  project: Project;
  sourceRect: DOMRect | null;
  allProjects: Project[];
  onClose: () => void;
  onSelectProject: (slug: string) => void;
}

export function ProjectOverlay({
  project,
  sourceRect,
  allProjects,
  onClose,
  onSelectProject,
}: ProjectOverlayProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef(false);

  const idx = allProjects.findIndex((p) => p.slug === project.slug);
  const prevProject =
    allProjects.length > 1 && idx !== -1
      ? allProjects[(idx - 1 + allProjects.length) % allProjects.length]
      : null;
  const nextProject =
    allProjects.length > 1 && idx !== -1
      ? allProjects[(idx + 1) % allProjects.length]
      : null;

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const container = scrollRef.current;
    if (!container) {
      onClose();
      return;
    }
    gsap.to(container, {
      opacity: 0,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => onClose(),
    });
  }, [onClose]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const reduced = Boolean(
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
    );

    const bg = bgRef.current;
    const content = contentRef.current;
    const staggerEls = content?.querySelectorAll("[data-detail-stagger='true']");

    if (reduced) {
      gsap.fromTo(
        scrollRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: "power1.out" },
      );
    } else {
      if (bg) {
        gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" });
      }

      // Shared-element clone fly from card cover rect into detail hero rect
      const heroEl = content?.querySelector<HTMLElement>("[data-detail-hero-cover='true']");
      if (sourceRect && heroEl) {
        const targetRect = heroEl.getBoundingClientRect();
        const clone = document.createElement("img");
        clone.src = project.coverSrc;
        clone.alt = "";
        clone.setAttribute("aria-hidden", "true");
        clone.style.position = "fixed";
        clone.style.left = `${sourceRect.left}px`;
        clone.style.top = `${sourceRect.top}px`;
        clone.style.width = `${sourceRect.width}px`;
        clone.style.height = `${sourceRect.height}px`;
        clone.style.objectFit = "cover";
        clone.style.objectPosition = "top center";
        clone.style.borderRadius = "20px";
        clone.style.zIndex = "49";
        clone.style.pointerEvents = "none";
        document.body.appendChild(clone);

        heroEl.style.opacity = "0";
        gsap.to(clone, {
          left: targetRect.left,
          top: targetRect.top,
          width: targetRect.width,
          height: targetRect.height,
          borderRadius: "0px",
          duration: 0.72,
          ease: "power3.inOut",
          onComplete: () => {
            heroEl.style.opacity = "1";
            clone.remove();
          },
        });
      }

      if (staggerEls && staggerEls.length > 0) {
        gsap.fromTo(
          staggerEls,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.06,
            delay: 0.38,
            ease: "power3.out",
          },
        );
      }
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [project.slug, project.coverSrc, sourceRect, handleClose]);

  return (
    <div
      ref={scrollRef}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      className="fixed inset-0 z-[45] overflow-y-auto bg-[#FAF7F2]"
    >
      <div
        ref={bgRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[#FAF7F2]"
      />

      <button
        type="button"
        onClick={handleClose}
        aria-label="Close project details"
        className="fixed top-20 right-5 z-[48] inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#14110F]/20 bg-[#FFFDF8]/95 text-[#14110F] shadow-sm transition-colors hover:bg-[#14110F] hover:text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <div ref={contentRef} className="relative z-[46]">
        <ProjectDetail
          project={project}
          prevProject={prevProject}
          nextProject={nextProject}
          isOverlay
          onCloseOverlay={handleClose}
          onNavigateProject={onSelectProject}
        />
      </div>
    </div>
  );
}

export default ProjectOverlay;
