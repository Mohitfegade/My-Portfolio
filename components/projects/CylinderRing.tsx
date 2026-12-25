"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { gsap } from "@/lib/gsap/register";
import {
  solveLayout,
  type CylinderLayout,
  type LayoutOverrideParams,
} from "@/lib/projects/cylinderLayout";
import {
  createCylinderRenderer,
  type CylinderRenderer,
  type ProjectedRingSnapshot,
} from "@/lib/projects/cylinderWebGL";
import { ProjectsQualityGovernor } from "@/lib/projects/quality";
import type { Project, ProjectCoverMeta } from "@/lib/projects/types";
import ProjectCard from "./ProjectCard";
import RingControls from "./RingControls";
import { useRingGestures } from "./useRingGestures";
import "./projects.css";

export interface CylinderRingProps {
  projects: Project[];
  coverMetas: Record<string, ProjectCoverMeta>;
  onOpenProject: (project: Project, sourceRect: DOMRect, triggerEl: HTMLElement) => void;
  onAngleSnapshot?: (angleDeg: number) => void;
  onLayoutSnapshot?: (snapshot: ProjectedRingSnapshot | null) => void;
  overrides?: LayoutOverrideParams & {
    reducedMotion?: boolean;
  };
}

export function CylinderRing({
  projects,
  coverMetas,
  onOpenProject,
  onAngleSnapshot,
  onLayoutSnapshot,
  overrides,
}: CylinderRingProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CylinderRenderer | null>(null);
  const angleRadRef = useRef(0);
  const activeIndexRef = useRef(0);
  const introPlayedRef = useRef(false);
  const governor = useMemo(() => new ProjectsQualityGovernor(), []);

  const initialLayout = useMemo(
    () =>
      solveLayout({
        viewportW: 1440,
        viewportH: 900,
        mode: "wide",
        overrides,
      }),
    [overrides],
  );
  const layoutRef = useRef<CylinderLayout>(initialLayout);
  const overridesRef = useRef(overrides);
  const pitchRef = useRef(initialLayout.pitch);
  const cardWidthRef = useRef(initialLayout.cardW);
  const sizeRef = useRef({ w: 1440, h: initialLayout.stageH });

  useEffect(() => {
    overridesRef.current = overrides;
  }, [overrides]);

  const [layout, setLayout] = useState<CylinderLayout>(initialLayout);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showHint, setShowHint] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [hoveringCard, setHoveringCard] = useState(false);
  const [shouldMountGL, setShouldMountGL] = useState(false);

  const effectiveReduced = overrides?.reducedMotion ?? reducedMotion;

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const computeAndApplyLayout = useCallback(
    (vw: number, vh: number) => {
      const mode = vw < 1024 ? "tablet" : "wide";
      const next = solveLayout({ viewportW: vw, viewportH: vh, mode, overrides });
      // Preserve active card index smoothly on resize without jumping
      const prevPitch = pitchRef.current;
      if (prevPitch > 0 && Math.abs(next.pitch - prevPitch) > 0.0001) {
        const fractionalIndex = -angleRadRef.current / prevPitch;
        angleRadRef.current = -fractionalIndex * next.pitch;
      }
      layoutRef.current = next;
      pitchRef.current = next.pitch;
      cardWidthRef.current = next.cardW;
      sizeRef.current = { w: vw, h: next.stageH };
      setLayout(next);
      if (rendererRef.current) {
        rendererRef.current.render(angleRadRef.current, vw, next.stageH, next);
        onLayoutSnapshot?.(rendererRef.current.getProjectedRects());
      }
    },
    [overrides, onLayoutSnapshot],
  );

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updateViewport = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsMobile(vw < 640);
      setReducedMotion(Boolean(mq?.matches));
      if (vw >= 640) {
        computeAndApplyLayout(vw, vh);
      }
    };
    const rafId = window.requestAnimationFrame(updateViewport);

    const onMotion = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq?.addEventListener?.("change", onMotion);
    window.addEventListener("resize", updateViewport, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      mq?.removeEventListener?.("change", onMotion);
      window.removeEventListener("resize", updateViewport);
    };
  }, [computeAndApplyLayout]);

  const applyTransforms = useCallback(
    (angleRad: number, moving: boolean) => {
      setIsRotating(moving);
      const r = rendererRef.current;
      if (r) {
        r.render(angleRad, sizeRef.current.w, sizeRef.current.h, layoutRef.current);
        if (!moving) {
          onLayoutSnapshot?.(r.getProjectedRects());
        }
      }
      onAngleSnapshot?.((angleRad * 180) / Math.PI);
    },
    [onAngleSnapshot, onLayoutSnapshot],
  );

  // Defer WebGL mount until #projects is near/in viewport so hero LCP/TBT stay unblocked
  useEffect(() => {
    if (isMobile || effectiveReduced || projects.length === 0 || shouldMountGL) return;
    const stage = stageRef.current;
    if (!stage) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setShouldMountGL(true));
      return () => window.cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldMountGL(true);
          io.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [isMobile, effectiveReduced, projects.length, shouldMountGL]);

  // Mount single WebGL curved-cylinder renderer
  useEffect(() => {
    if (isMobile || effectiveReduced || !shouldMountGL || projects.length === 0) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const renderer = createCylinderRenderer(
      canvas,
      projects.map((p) => ({
        slug: p.slug,
        coverSrc: p.coverSrc,
        luminance: coverMetas[p.slug]?.luminance ?? 0.5,
      })),
      layoutRef.current,
    );
    rendererRef.current = renderer;

    const handleSize = () => {
      const rect = stage.getBoundingClientRect();
      const vw = Math.max(1, rect.width);
      const vh = window.innerHeight;
      const mode = vw < 1024 ? "tablet" : "wide";
      const next = solveLayout({
        viewportW: vw,
        viewportH: vh,
        mode,
        overrides: overridesRef.current,
      });
      layoutRef.current = next;
      pitchRef.current = next.pitch;
      cardWidthRef.current = next.cardW;
      sizeRef.current = { w: vw, h: next.stageH };
      setLayout(next);
      renderer?.render(angleRadRef.current, vw, next.stageH, next);
      onLayoutSnapshot?.(renderer?.getProjectedRects() ?? null);
    };
    handleSize();

    const ro = new ResizeObserver(handleSize);
    ro.observe(stage);

    return () => {
      ro.disconnect();
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, [isMobile, effectiveReduced, shouldMountGL, projects, coverMetas, onLayoutSnapshot]);

  // Intro spin once when 40% in view
  useEffect(() => {
    if (isMobile || effectiveReduced || introPlayedRef.current) return;
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !introPlayedRef.current) {
          introPlayedRef.current = true;
          io.disconnect();
          const startAngle = -layoutRef.current.pitch * 2;
          const proxy = { angle: startAngle };
          angleRadRef.current = startAngle;
          applyTransforms(startAngle, true);
          gsap.to(proxy, {
            angle: 0,
            duration: 1.1,
            ease: "power3.out",
            onUpdate: () => {
              angleRadRef.current = proxy.angle;
              applyTransforms(proxy.angle, true);
            },
            onComplete: () => {
              angleRadRef.current = 0;
              applyTransforms(0, false);
              setActiveIndex(0);
            },
          });
        }
      },
      { threshold: 0.4 },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [isMobile, effectiveReduced, applyTransforms]);

  const gestures = useRingGestures({
    stageRef,
    count: projects.length,
    pitchRef,
    cardWidthRef,
    angleRef: angleRadRef,
    applyTransforms,
    onActiveChange: setActiveIndex,
    onFirstInteract: () => setShowHint(false),
    governor,
    enabled: !isMobile && !effectiveReduced,
  });

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (gestures.wasDragging()) return;
    const renderer = rendererRef.current;
    const stage = stageRef.current;
    if (!renderer || !stage) return;
    const hitIdx = renderer.hitTest(e.clientX, e.clientY, stage.getBoundingClientRect());
    if (hitIdx === null) return;
    if (hitIdx === activeIndexRef.current) return;
    gestures.rotateToIndex(hitIdx);
  };

  const handleStageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const renderer = rendererRef.current;
    const stage = stageRef.current;
    if (!renderer || !stage) return;
    const hitIdx = renderer.hitTest(e.clientX, e.clientY, stage.getBoundingClientRect());
    setHoveringCard(hitIdx !== null);
  };

  const handleFrontClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (gestures.wasDragging()) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    const active = projects[activeIndex] ?? projects[0];
    const rect = e.currentTarget.getBoundingClientRect();
    onOpenProject(active, rect, e.currentTarget);
  };

  if (projects.length === 0) return null;

  if (effectiveReduced) {
    return (
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-6 md:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard
            key={project.slug}
            project={project}
            coverMeta={coverMetas[project.slug]}
            priority={false}
            disableDim
            onCardClick={(e) => {
              e.preventDefault();
              onOpenProject(project, e.currentTarget.getBoundingClientRect(), e.currentTarget);
            }}
          />
        ))}
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="projects-snap-row">
        {projects.map((project) => (
          <div key={project.slug} className="projects-snap-item">
            <ProjectCard
              project={project}
              coverMeta={coverMetas[project.slug]}
              priority={false}
              disableDim
              onCardClick={(e) => {
                e.preventDefault();
                onOpenProject(project, e.currentTarget.getBoundingClientRect(), e.currentTarget);
              }}
            />
          </div>
        ))}
      </div>
    );
  }

  const activeProject = projects[activeIndex] ?? projects[0];
  const frontWidthPx = Math.round(
    (layout.projected.front[1] - layout.projected.front[0]) * layout.viewportW,
  );
  const frontHeightPx = Math.round(layout.cardH);
  const frontOffsetUpPx = Math.round(layout.cardH * 0.04);

  return (
    <div className="w-full">
      <div
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label="Featured projects"
        tabIndex={0}
        onClick={handleStageClick}
        onMouseMove={handleStageMouseMove}
        onMouseLeave={() => setHoveringCard(false)}
        className={`projects-ring-stage overflow-x-clip focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FF6A13] ${
          hoveringCard ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
        }`}
        style={{ height: `${layout.stageH}px` }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Crisp DOM overlay locked to the analytical front card bounds */}
        <a
          href={`/projects/${activeProject.slug}`}
          onClick={handleFrontClick}
          draggable={false}
          data-project-card={activeProject.slug}
          aria-label={`${activeProject.title} — ${activeProject.blurb}`}
          className={`relative z-[3] flex flex-col justify-end rounded-[20px] p-[clamp(18px,2.2vw,30px)] text-[#FFFDF8] transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6A13] ${
            isRotating ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
          style={{
            width: `${frontWidthPx}px`,
            height: `${frontHeightPx}px`,
            transform: `translate3d(0, ${-frontOffsetUpPx}px, 0)`,
          }}
        >
          <div className="flex items-end justify-between gap-4">
            <div className="max-w-[68%]">
              <h3 className="font-sans text-[clamp(18px,2.1vw,28px)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#FFFDF8]">
                {activeProject.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 font-sans text-[clamp(12px,1.0vw,15px)] leading-[1.35] text-[#FFFDF8]/92">
                {activeProject.blurb}
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-white/25 bg-black/60 px-5 py-2 font-sans text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-black/80">
              Learn more
            </span>
          </div>
        </a>
      </div>

      <RingControls
        count={projects.length}
        activeIndex={activeIndex}
        activeTitle={activeProject.title}
        showHint={showHint}
        onPrev={() => gestures.rotateByStep(-1)}
        onNext={() => gestures.rotateByStep(1)}
        onSelect={(idx) => gestures.rotateToIndex(idx)}
      />
    </div>
  );
}

export default CylinderRing;
