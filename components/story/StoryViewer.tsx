"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import type { StoryItem } from "@/lib/story/types";
import { isTodo } from "@/lib/todo";

const DEFAULT_FRAME_DURATION_MS = 5000;
const TAP_MAX_DURATION_MS = 240;
const TAP_MAX_DISTANCE_PX = 14;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface ResolvedFrame {
  src: string;
  mediaType: "image" | "mp4";
  alt: string;
  caption?: string;
  durationMs: number;
}

interface ResolvedStory {
  id: string;
  label: string;
  coverSrc: string;
  frames: ResolvedFrame[];
}

interface ViewerSession {
  stories: ResolvedStory[];
  startIndex: number;
  triggerEl: HTMLElement | null;
  sessionId: number;
}

const listeners = new Set<() => void>();
let currentSession: ViewerSession | null = null;
let nextSessionId = 1;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeViewer(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getViewerSnapshot(): ViewerSession | null {
  return currentSession;
}

function getViewerServerSnapshot(): ViewerSession | null {
  return null;
}

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function readStringProp(obj: object, key: string): string {
  if (key in obj) {
    const value = (obj as Record<string, unknown>)[key];
    if (typeof value === "string") return value;
  }
  return "";
}

function readNumberProp(obj: object, key: string): number | undefined {
  if (key in obj) {
    const value = (obj as Record<string, unknown>)[key];
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return undefined;
}

function getStoryLabel(story: StoryItem): string {
  return (
    readStringProp(story, "title") ||
    readStringProp(story, "label") ||
    readStringProp(story, "name") ||
    "Story"
  );
}

function getStoryCover(story: StoryItem): string {
  return (
    readStringProp(story, "coverSrc") ||
    readStringProp(story, "thumbnailSrc") ||
    readStringProp(story, "cover")
  );
}

function detectMediaType(frame: object, src: string): "image" | "mp4" {
  const rawType = (
    readStringProp(frame, "type") ||
    readStringProp(frame, "kind") ||
    readStringProp(frame, "mediaType")
  ).toLowerCase();

  if (rawType === "mp4" || rawType === "video") {
    return "mp4";
  }

  const normalizedSrc = src.split("?")[0]?.toLowerCase() ?? "";
  if (normalizedSrc.endsWith(".mp4") || normalizedSrc.endsWith(".webm")) {
    return "mp4";
  }

  return "image";
}

function resolveStory(story: StoryItem): ResolvedStory | null {
  const label = getStoryLabel(story);
  if (isTodo(label)) return null;

  const coverSrc = getStoryCover(story);
  const rawFrames =
    "frames" in story && Array.isArray((story as Record<string, unknown>).frames)
      ? ((story as Record<string, unknown>).frames as unknown[])
      : null;

  const frames: ResolvedFrame[] = [];

  if (rawFrames) {
    for (const entry of rawFrames) {
      if (!entry || typeof entry !== "object") continue;
      const src = readStringProp(entry, "src").trim();
      if (!src || isTodo(src)) continue;
      const alt = readStringProp(entry, "alt").trim() || label;
      const rawCaption = readStringProp(entry, "caption").trim();
      const caption = rawCaption && !isTodo(rawCaption) ? rawCaption : undefined;
      const durationMs =
        readNumberProp(entry, "durationMs") ?? DEFAULT_FRAME_DURATION_MS;
      frames.push({
        src,
        mediaType: detectMediaType(entry, src),
        alt,
        caption,
        durationMs,
      });
    }
  } else if (coverSrc && !isTodo(coverSrc)) {
    frames.push({
      src: coverSrc,
      mediaType: "image",
      alt: label,
      durationMs: DEFAULT_FRAME_DURATION_MS,
    });
  }

  if (frames.length === 0) return null;

  const resolvedCover =
    coverSrc && !isTodo(coverSrc) ? coverSrc : frames[0].src;

  return {
    id: readStringProp(story, "id") || label,
    label,
    coverSrc: resolvedCover,
    frames,
  };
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

/**
 * Opens the full-screen story highlight viewer at `startIndex`, returning focus
 * to `triggerEl` when closed.
 */
export function openStoryViewer(
  stories: StoryItem[],
  startIndex = 0,
  triggerEl: HTMLElement | null = null,
): void {
  const indexed = stories
    .map((story, idx) => ({ resolved: resolveStory(story), originalIndex: idx }))
    .filter(
      (entry): entry is { resolved: ResolvedStory; originalIndex: number } =>
        entry.resolved !== null,
    );

  if (indexed.length === 0) return;

  const targetMatch = indexed.findIndex(
    (entry) => entry.originalIndex === startIndex,
  );
  const clampedIndex =
    targetMatch >= 0
      ? targetMatch
      : Math.max(0, Math.min(startIndex, indexed.length - 1));

  currentSession = {
    stories: indexed.map((entry) => entry.resolved),
    startIndex: clampedIndex,
    triggerEl,
    sessionId: nextSessionId++,
  };
  emitChange();
}

export function closeStoryViewer(): void {
  if (currentSession === null) return;
  currentSession = null;
  emitChange();
}

interface StoryViewerDialogProps {
  session: ViewerSession;
  onClose: () => void;
}

function StoryViewerDialog({ session, onClose }: StoryViewerDialogProps) {
  const titleId = useId();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [storyIndex, setStoryIndex] = useState(session.startIndex);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failedMediaKey, setFailedMediaKey] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const pointerDownRef = useRef<{
    time: number;
    x: number;
    y: number;
    pointerId: number;
  } | null>(null);

  const elapsedRef = useRef(0);
  const lastFrameKeyRef = useRef("");

  const stories = session.stories;
  const activeStory = stories[storyIndex] ?? stories[0];
  const frames = activeStory.frames;
  const activeFrame = frames[frameIndex] ?? frames[0];
  const frameKey = `${storyIndex}:${frameIndex}:${activeFrame.src}`;
  const isMediaFailed = failedMediaKey === frameKey;

  const goNext = useCallback(() => {
    setIsPaused(false);
    setProgress(0);
    if (frameIndex + 1 < frames.length) {
      setFrameIndex((prev) => prev + 1);
      return;
    }
    if (storyIndex + 1 < stories.length) {
      setStoryIndex((prev) => prev + 1);
      setFrameIndex(0);
      return;
    }
    onClose();
  }, [frameIndex, frames.length, onClose, stories.length, storyIndex]);

  const goPrev = useCallback(() => {
    setIsPaused(false);
    setProgress(0);
    if (frameIndex > 0) {
      setFrameIndex((prev) => prev - 1);
      return;
    }
    if (storyIndex > 0) {
      const prevStoryIndex = storyIndex - 1;
      const prevFramesCount = stories[prevStoryIndex]?.frames.length ?? 1;
      setStoryIndex(prevStoryIndex);
      setFrameIndex(Math.max(0, prevFramesCount - 1));
      return;
    }
    elapsedRef.current = 0;
  }, [frameIndex, stories, storyIndex]);

  // Focus the close button on mount.
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      if (closeButtonRef.current) {
        closeButtonRef.current.focus({ preventScroll: true });
      } else {
        dialogRef.current?.focus({ preventScroll: true });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Keyboard navigation (Escape, ArrowRight, ArrowLeft, Tab focus trap).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
        return;
      }

      if (event.key === " ") {
        event.preventDefault();
        setIsPaused((prev) => !prev);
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
  }, [goNext, goPrev, onClose]);

  // Auto-advance timer for image frames (disabled under prefers-reduced-motion).
  useEffect(() => {
    const currentKey = `${storyIndex}:${frameIndex}`;
    if (lastFrameKeyRef.current !== currentKey) {
      lastFrameKeyRef.current = currentKey;
      elapsedRef.current = 0;
    }

    if (
      prefersReducedMotion ||
      isPaused ||
      activeFrame.mediaType !== "image"
    ) {
      return;
    }

    const durationMs = activeFrame.durationMs || DEFAULT_FRAME_DURATION_MS;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const delta = now - lastTs;
      lastTs = now;
      elapsedRef.current += delta;
      const ratio = Math.min(elapsedRef.current / durationMs, 1);
      setProgress(ratio);

      if (ratio >= 1) {
        goNext();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    activeFrame.durationMs,
    activeFrame.mediaType,
    frameIndex,
    goNext,
    isPaused,
    prefersReducedMotion,
    storyIndex,
  ]);

  // Pause/resume mp4 playback while holding pointer down.
  useEffect(() => {
    if (activeFrame.mediaType !== "mp4") return;
    const video = videoRef.current;
    if (!video) return;

    if (isPaused) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [activeFrame.mediaType, frameKey, isPaused]);

  const handleStagePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    pointerDownRef.current = {
      time: performance.now(),
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
    };
    setIsPaused(true);
  };

  const handleStagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const down = pointerDownRef.current;
    pointerDownRef.current = null;
    setIsPaused(false);

    if (!down || down.pointerId !== event.pointerId) return;

    const elapsed = performance.now() - down.time;
    const distance = Math.hypot(event.clientX - down.x, event.clientY - down.y);

    if (elapsed <= TAP_MAX_DURATION_MS && distance <= TAP_MAX_DISTANCE_PX) {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const isLeftHalf = event.clientX < rect.left + rect.width / 2;
      if (isLeftHalf) {
        goPrev();
      } else {
        goNext();
      }
    }
  };

  const handleStagePointerCancel = () => {
    pointerDownRef.current = null;
    setIsPaused(false);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#14110F]/90 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="relative flex h-full max-h-[86vh] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#14110F] text-[#FAF7F2] shadow-2xl outline-none aspect-[9/16]"
      >
        {/* Top chrome: segmented progress bars + story header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-[#14110F]/85 via-[#14110F]/45 to-transparent px-3.5 pt-3 pb-8">
          <div
            className="flex items-center gap-1"
            role="progressbar"
            aria-label="Story progress"
            aria-valuemin={1}
            aria-valuemax={frames.length}
            aria-valuenow={frameIndex + 1}
          >
            {frames.map((_, idx) => {
              const fillRatio =
                idx < frameIndex
                  ? 1
                  : idx > frameIndex
                    ? 0
                    : prefersReducedMotion
                      ? 1
                      : progress;

              return (
                <div
                  key={`${activeStory.id}-seg-${idx}`}
                  className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  <div
                    className="h-full origin-left rounded-full bg-[#FAF7F2]"
                    style={{
                      transform: `scaleX(${fillRatio})`,
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="pointer-events-auto mt-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/40 bg-[#26201C]">
                <Image
                  src={activeStory.coverSrc}
                  alt=""
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="truncate font-sans text-xs font-semibold tracking-wide text-[#FAF7F2]"
                >
                  {activeStory.label}
                </h2>
                <p className="font-mono text-[10px] text-[#FAF7F2]/70 tabular-nums">
                  {String(frameIndex + 1).padStart(2, "0")}/
                  {String(frames.length).padStart(2, "0")}
                  {isPaused ? " · Paused" : ""}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? "Resume story" : "Pause story"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#14110F]/60 text-[#FAF7F2] transition-colors hover:border-[#D63A7A] hover:text-[#D63A7A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
              >
                {isPaused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close story viewer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#14110F]/60 text-[#FAF7F2] transition-colors hover:border-[#D63A7A] hover:text-[#D63A7A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive tap & hold media stage */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerCancel}
          className="relative flex-1 select-none touch-none bg-[#1C1714]"
        >
          {isMediaFailed ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-[#FAF7F2]/75">
              <p className="font-mono text-xs uppercase tracking-[0.14em]">
                Story unavailable
              </p>
              <p className="text-xs text-[#FAF7F2]/55">{activeFrame.alt}</p>
            </div>
          ) : activeFrame.mediaType === "mp4" ? (
            <video
              ref={videoRef}
              key={frameKey}
              src={activeFrame.src}
              playsInline
              muted
              autoPlay
              onEnded={() => {
                if (!prefersReducedMotion) {
                  goNext();
                }
              }}
              onTimeUpdate={(event) => {
                const video = event.currentTarget;
                if (video.duration > 0) {
                  setProgress(Math.min(video.currentTime / video.duration, 1));
                }
              }}
              onError={() => setFailedMediaKey(frameKey)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Image
              key={frameKey}
              src={activeFrame.src}
              alt={activeFrame.alt}
              fill
              sizes="(max-width: 640px) 95vw, 420px"
              priority
              onError={() => setFailedMediaKey(frameKey)}
              className="object-cover"
            />
          )}

          {/* Accessible prev / next controls for keyboard & pointer users */}
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onPointerUp={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              goPrev();
            }}
            aria-label="Previous story frame"
            className="absolute left-2.5 top-1/2 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#14110F]/45 text-[#FAF7F2]/90 backdrop-blur-xs transition-colors hover:border-[#D63A7A] hover:bg-[#14110F]/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onPointerUp={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            aria-label="Next story frame"
            className="absolute right-2.5 top-1/2 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#14110F]/45 text-[#FAF7F2]/90 backdrop-blur-xs transition-colors hover:border-[#D63A7A] hover:bg-[#14110F]/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6A13]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          {activeFrame.caption ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#14110F]/85 via-[#14110F]/40 to-transparent px-4 pt-10 pb-4">
              <p className="font-sans text-xs leading-relaxed text-[#FAF7F2]/95">
                {activeFrame.caption}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * Portal host mounted once inside the Story section to display active story highlights.
 */
export function StoryViewerHost() {
  const isClient = useIsClient();
  const session = useSyncExternalStore(
    subscribeViewer,
    getViewerSnapshot,
    getViewerServerSnapshot,
  );

  const isOpen = session !== null;
  const wasOpenRef = useRef(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const previousOverflowRef = useRef<string>("");

  // Track trigger element while open and restore focus when closed.
  useEffect(() => {
    if (session) {
      wasOpenRef.current = true;
      triggerRef.current =
        session.triggerEl ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null);
      return;
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = triggerRef.current;
      triggerRef.current = null;
      if (target?.isConnected) {
        target.focus({ preventScroll: true });
      }
    }
  }, [session]);

  // Lock body scroll while viewer is open.
  useEffect(() => {
    if (!isOpen) return;

    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflowRef.current;
    };
  }, [isOpen]);

  if (!isClient || !session) {
    return null;
  }

  return createPortal(
    <StoryViewerDialog
      key={session.sessionId}
      session={session}
      onClose={closeStoryViewer}
    />,
    document.body,
  );
}

export default StoryViewerHost;
