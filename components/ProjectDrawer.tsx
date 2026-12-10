"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  X,
} from "lucide-react";
import { MOTION_EASE } from "@/lib/motion";
import type { Project, ProjectScreenshot } from "@/types/work";

export interface ProjectDrawerProps {
  project: Project | null;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (el) =>
      el.getClientRects().length > 0 &&
      window.getComputedStyle(el).visibility !== "hidden",
  );
}

function normalizeUrl(url?: string): string | null {
  const trimmed = url?.trim();
  return trimmed ? trimmed : null;
}

interface ScreenshotCarouselProps {
  projectName: string;
  accentColor: string;
  screenshots: ProjectScreenshot[];
  prefersReducedMotion: boolean;
}

function ScreenshotCarousel({
  projectName,
  accentColor,
  screenshots,
  prefersReducedMotion,
}: ScreenshotCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, true>>({});

  if (screenshots.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % screenshots.length;
  const current = screenshots[safeIndex];
  const hasMultiple = screenshots.length > 1;
  const isSvg = current.src.toLowerCase().endsWith(".svg");
  const hasFailed = Boolean(failedSrcs[current.src]);

  const goPrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + screenshots.length) % screenshots.length);
  };

  const goNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % screenshots.length);
  };

  const goTo = (index: number) => {
    if (index === safeIndex) return;
    setDirection(index > safeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  const handleCarouselKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (!hasMultiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
  };

  return (
    <div
      className="mt-6"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${projectName} screenshots`}
      onKeyDown={handleCarouselKeyDown}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--ink)]/15 bg-[var(--bg)]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${current.src}-${safeIndex}`}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: direction * 20 }
            }
            animate={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: direction * -20 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.22,
              ease: MOTION_EASE,
            }}
            className="relative h-full w-full"
          >
            {hasFailed ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--ink)]/60">
                  Preview unavailable
                </p>
                <p className="max-w-xs text-xs text-[var(--ink)]/75">
                  {current.alt}
                </p>
              </div>
            ) : (
              <Image
                src={current.src}
                alt={current.alt}
                fill
                sizes="(max-width: 767px) 100vw, 480px"
                unoptimized={isSvg}
                onError={() =>
                  setFailedSrcs((prev) => ({ ...prev, [current.src]: true }))
                }
                className="object-cover"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous screenshot"
              className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--ink)]/15 bg-[var(--surface)]/90 text-[var(--ink)] shadow-sm backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next screenshot"
              className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--ink)]/15 bg-[var(--surface)]/90 text-[var(--ink)] shadow-sm backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-xs text-[var(--ink)]/65">
          {current.caption ?? current.alt}
        </p>

        {hasMultiple && (
          <div className="flex shrink-0 items-center gap-3">
            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label="Screenshot slides"
            >
              {screenshots.map((shot, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={`${shot.src}-${idx}`}
                    type="button"
                    onClick={() => goTo(idx)}
                    aria-label={`View screenshot ${idx + 1} of ${screenshots.length}`}
                    aria-current={isActive ? "true" : undefined}
                    className={`h-2 rounded-full transition-all ${
                      isActive
                        ? "w-5 bg-[var(--accent)]"
                        : "w-2 bg-[var(--ink)]/25 hover:bg-[var(--ink)]/45"
                    }`}
                  />
                );
              })}
            </div>
            <span
              aria-live="polite"
              className="font-mono text-[11px] tabular-nums text-[var(--ink)]/55"
            >
              {String(safeIndex + 1).padStart(2, "0")}/
              {String(screenshots.length).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface DrawerContentProps {
  project: Project;
  titleId: string;
  descriptionId: string;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  prefersReducedMotion: boolean;
}

function DrawerContent({
  project,
  titleId,
  descriptionId,
  closeButtonRef,
  onClose,
  prefersReducedMotion,
}: DrawerContentProps) {
  const liveUrl = normalizeUrl(project.links?.live);
  const githubUrl = normalizeUrl(project.links?.github);
  const hasActions = Boolean(liveUrl || githubUrl);

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-[var(--ink)]/10 px-5 py-4 sm:px-7">
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--ink)]/15 bg-[var(--bg)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink)]/85">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: project.color || "var(--accent)" }}
          />
          <span>{project.status}</span>
        </span>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--ink)]/15 bg-[var(--bg)] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
        <div>
          <h2
            id={titleId}
            className="font-display text-4xl uppercase leading-[0.95] tracking-tight text-[var(--ink)] sm:text-5xl"
          >
            {project.name}
          </h2>
          {project.oneLiner && (
            <p className="mt-2.5 text-base font-medium leading-snug text-[var(--ink)]/80">
              {project.oneLiner}
            </p>
          )}
        </div>

        <ScreenshotCarousel
          projectName={project.name}
          accentColor={project.color || "var(--accent)"}
          screenshots={project.screenshots}
          prefersReducedMotion={prefersReducedMotion}
        />

        <div className="mt-6 space-y-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)]/55">
              Role
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--ink)]">
              {project.role}
            </p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)]/55">
              Overview
            </p>
            <p
              id={descriptionId}
              className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]/80 sm:text-[15px]"
            >
              {project.description}
            </p>
          </div>

          {project.stack.length > 0 && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)]/55">
                Stack
              </p>
              <ul
                aria-label="Technology stack"
                className="mt-2 flex flex-wrap gap-2"
              >
                {project.stack.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-md border border-[var(--ink)]/15 bg-[var(--bg)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]/85"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {hasActions && (
        <footer className="flex flex-wrap items-center gap-3 border-t border-[var(--ink)]/10 bg-[var(--surface)] px-5 py-4 sm:px-7">
          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-90 sm:flex-none"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Live</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}

          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--ink)]/20 bg-[var(--bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:flex-none"
            >
              <Code2 className="h-4 w-4" aria-hidden="true" />
              <span>GitHub</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </footer>
      )}
    </>
  );
}

export function ProjectDrawer({
  project,
  onClose,
  returnFocusRef,
}: ProjectDrawerProps) {
  const isClient = useIsClient();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const titleId = useId();
  const descriptionId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const previousOverflowRef = useRef<string | null>(null);
  const wasOpenRef = useRef(false);

  const isOpen = project !== null;

  const restoreBodyOverflow = useCallback(() => {
    if (previousOverflowRef.current !== null) {
      document.body.style.overflow = previousOverflowRef.current;
      previousOverflowRef.current = null;
    }
  }, []);

  // Lock body scroll while open and restore on close or unmount.
  useEffect(() => {
    if (!isOpen) return;

    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      restoreBodyOverflow();
    };
  }, [isOpen, restoreBodyOverflow]);

  // Capture previously focused element, move focus into drawer, and restore focus on close.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      wasOpenRef.current = true;

      const rafId = requestAnimationFrame(() => {
        if (closeButtonRef.current) {
          closeButtonRef.current.focus({ preventScroll: true });
        } else {
          dialogRef.current?.focus({ preventScroll: true });
        }
      });

      return () => cancelAnimationFrame(rafId);
    }

    if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target =
        returnFocusRef?.current?.isConnected
          ? returnFocusRef.current
          : previousFocusRef.current?.isConnected
            ? previousFocusRef.current
            : null;
      previousFocusRef.current = null;
      target?.focus({ preventScroll: true });
    }
  }, [isOpen, returnFocusRef]);

  // Handle Escape to close and Tab / Shift+Tab focus trap inside the dialog.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = getVisibleFocusables(dialog);
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isClient) {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {project ? (
        <motion.div
          key="project-drawer-root"
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[60] flex justify-end"
        >
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  duration: prefersReducedMotion ? 0.01 : 0.24,
                  ease: MOTION_EASE,
                },
              },
              exit: {
                opacity: 0,
                transition: {
                  duration: prefersReducedMotion ? 0.01 : 0.22,
                  ease: MOTION_EASE,
                },
              },
            }}
            className="absolute inset-0 bg-[var(--ink)]/25 backdrop-blur-[2px]"
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            variants={{
              hidden: prefersReducedMotion ? { opacity: 0 } : { x: "100%" },
              visible: prefersReducedMotion
                ? { opacity: 1, transition: { duration: 0.01 } }
                : {
                    x: 0,
                    transition: { duration: 0.34, ease: MOTION_EASE },
                  },
              exit: prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.01 } }
                : {
                    x: "100%",
                    transition: { duration: 0.26, ease: MOTION_EASE },
                  },
            }}
            className="relative z-10 flex h-full w-full flex-col bg-[var(--surface)] text-[var(--ink)] shadow-2xl outline-none md:max-w-[520px] md:border-l md:border-[var(--ink)]/15"
          >
            <DrawerContent
              key={project.id}
              project={project}
              titleId={titleId}
              descriptionId={descriptionId}
              closeButtonRef={closeButtonRef}
              onClose={onClose}
              prefersReducedMotion={prefersReducedMotion}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default ProjectDrawer;
