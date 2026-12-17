"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ExternalLink,
  Play,
  X,
} from "lucide-react";
import type { SVGProps } from "react";

function YoutubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function LinkedinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}
import { MOTION_EASE } from "@/lib/motion";
import type { StoryItem } from "@/lib/story/types";
import {
  isTodo,
  shouldRenderTodoValue,
  TODO_DEV_OUTLINE_CLASS,
} from "@/lib/todo";

export const STORY_LIGHTBOX_EVENT = "story:open-lightbox";

export interface StoryLightboxEventDetail {
  item: StoryItem;
  triggerEl?: HTMLElement | null;
}

/**
 * Dispatches a global CustomEvent so any story card in any spread
 * can open the top-level LightboxHost without prop-drilling.
 */
export function openStoryLightbox(
  item: StoryItem,
  triggerEl?: HTMLElement | null,
): void {
  if (typeof window === "undefined") return;

  const resolvedTrigger =
    triggerEl ??
    (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null);

  window.dispatchEvent(
    new CustomEvent<StoryLightboxEventDetail>(STORY_LIGHTBOX_EVENT, {
      detail: { item, triggerEl: resolvedTrigger },
    }),
  );
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe[src]",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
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

function sanitizeImageSrc(raw?: string | null): string | null {
  if (!raw || isTodo(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") || trimmed.startsWith("data:image/")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw || isTodo(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function formatDisplayDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (isTodo(trimmed)) return trimmed;

  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]) - 1;
    const day = Number(isoDateOnly[3]);
    const utcDate = new Date(Date.UTC(year, month, day));
    if (!Number.isNaN(utcDate.getTime())) {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(utcDate);
    }
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    if (!Number.isNaN(parsed)) {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(parsed);
    }
  }

  return trimmed;
}

function getPlatformMeta(
  platform: StoryItem["platform"],
  hasVideoId: boolean,
) {
  if (platform === "youtube" || hasVideoId) {
    return {
      label: "YouTube",
      ctaLabel: "Watch on YouTube",
      accentColor: "#FF0000",
      Icon: YoutubeIcon,
    };
  }
  if (platform === "instagram") {
    return {
      label: "Instagram",
      ctaLabel: "Open on Instagram",
      accentColor: "#E1306C",
      Icon: InstagramIcon,
    };
  }
  return {
    label: "LinkedIn",
    ctaLabel: "Open on LinkedIn",
    accentColor: "#0A66C2",
    Icon: LinkedinIcon,
  };
}

interface LightboxModalContentProps {
  item: StoryItem;
  titleId: string;
  descriptionId: string;
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  hasDescription: boolean;
}

function LightboxModalContent({
  item,
  titleId,
  descriptionId,
  closeButtonRef,
  onClose,
  hasDescription,
}: LightboxModalContentProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [primaryImgFailed, setPrimaryImgFailed] = useState(false);
  const [fallbackImgFailed, setFallbackImgFailed] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const rawVideoId = item.videoId?.trim();
  const videoId =
    rawVideoId && !isTodo(rawVideoId) ? rawVideoId : undefined;
  const isYouTube = item.platform === "youtube" || Boolean(videoId);
  const isInstagram = !isYouTube && item.platform === "instagram";
  const isLinkedIn = !isYouTube && item.platform === "linkedin";

  const platformMeta = getPlatformMeta(item.platform, Boolean(videoId));
  const PlatformIcon = platformMeta.Icon;

  const rawTitle = item.title?.trim();
  const displayTitle =
    rawTitle && shouldRenderTodoValue(rawTitle) ? rawTitle : undefined;

  const rawCoverSrc = item.coverSrc?.trim() ?? null;
  const coverSrc = sanitizeImageSrc(rawCoverSrc);

  const ytFallbackSrc = videoId
    ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`
    : null;

  const activeYoutubeFacadeSrc =
    !primaryImgFailed && coverSrc
      ? coverSrc
      : !fallbackImgFailed && ytFallbackSrc
        ? ytFallbackSrc
        : null;

  const activeCoverSrc = !primaryImgFailed && coverSrc ? coverSrc : null;

  const rawExcerpt = item.excerpt?.trim();
  const displayExcerpt =
    rawExcerpt &&
    shouldRenderTodoValue(rawExcerpt) &&
    rawExcerpt !== displayTitle
      ? rawExcerpt
      : undefined;

  const formattedDate = formatDisplayDate(item.dateISO);
  const displayDate =
    formattedDate && shouldRenderTodoValue(formattedDate)
      ? formattedDate
      : undefined;

  const rawTopic = item.topic?.trim();
  const displayTopic =
    rawTopic && shouldRenderTodoValue(rawTopic) ? rawTopic : undefined;

  const rawDuration = item.durationLabel?.trim();
  const displayDuration =
    rawDuration && !isTodo(rawDuration) ? rawDuration : undefined;

  const rawExternalUrl = item.url?.trim();
  const externalUrl =
    sanitizeExternalUrl(rawExternalUrl) ??
    (isYouTube && videoId
      ? `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`
      : null);

  const handlePlayVideo = () => {
    if (!videoId) return;
    setIsPlaying(true);
    requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });
  };

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-[#14110F]/12 bg-[#FAF7F2] px-5 py-3.5 sm:px-7">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#14110F]/15 bg-[#fefdfd] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#14110F]">
            <PlatformIcon
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: platformMeta.accentColor }}
              aria-hidden="true"
            />
            <span>{platformMeta.label}</span>
          </span>

          {isLinkedIn && displayTopic ? (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] ${
                isTodo(displayTopic)
                  ? TODO_DEV_OUTLINE_CLASS
                  : "border border-[#FF6A13]/30 bg-[#FF6A13]/10 text-[#14110F]"
              }`}
            >
              {displayTopic}
            </span>
          ) : null}

          {!isLinkedIn && displayTopic ? (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] ${
                isTodo(displayTopic)
                  ? TODO_DEV_OUTLINE_CLASS
                  : "border border-[#14110F]/12 bg-[#EFE9DF]/70 text-[#14110F]/75"
              }`}
            >
              {displayTopic}
            </span>
          ) : null}
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close lightbox"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#14110F]/15 bg-[#fefdfd] text-[#14110F] transition-colors hover:border-[#FF6A13] hover:text-[#FF6A13]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
        {/* YouTube facade -> privacy-enhanced embed only after Play click */}
        {isYouTube ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#14110F]/15 bg-[#14110F]">
            {isPlaying && videoId ? (
              <iframe
                ref={iframeRef}
                tabIndex={0}
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`}
                title={displayTitle ?? "YouTube video player"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            ) : (
              <>
                {activeYoutubeFacadeSrc ? (
                  <Image
                    src={activeYoutubeFacadeSrc}
                    alt={displayTitle ?? "YouTube video thumbnail"}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 720px"
                    onError={() => {
                      if (!primaryImgFailed && coverSrc) {
                        setPrimaryImgFailed(true);
                      } else {
                        setFallbackImgFailed(true);
                      }
                    }}
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#1D1916] p-6 text-center text-[#FAF7F2]/75">
                    <YoutubeIcon className="h-9 w-9 text-[#FF6A13]" aria-hidden="true" />
                    <p className="font-mono text-xs uppercase tracking-[0.14em]">
                      {videoId ? "Thumbnail unavailable" : "Video preview unavailable"}
                    </p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14110F]/75 via-[#14110F]/20 to-[#14110F]/10"
                />

                {videoId ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
                    <button
                      type="button"
                      onClick={handlePlayVideo}
                      aria-label={`Play video${displayTitle ? `: ${displayTitle}` : ""}`}
                      className="group inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FAF7F2]/80 bg-[#FF6A13] text-[#FAF7F2] shadow-lg transition-transform duration-200 hover:scale-105 hover:bg-[#ff7b2e] active:scale-95 sm:h-20 sm:w-20"
                    >
                      <Play
                        className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8"
                        aria-hidden="true"
                      />
                    </button>
                    <span className="rounded-full border border-[#FAF7F2]/20 bg-[#14110F]/75 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAF7F2] backdrop-blur-sm">
                      Click to play video
                    </span>
                  </div>
                ) : null}

                {displayDuration ? (
                  <span className="pointer-events-none absolute bottom-3 right-3 rounded-md border border-[#FAF7F2]/20 bg-[#14110F]/85 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#FAF7F2]">
                    {displayDuration}
                  </span>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {/* Instagram large cover image (never embedded) */}
        {isInstagram ? (
          <div className="overflow-hidden rounded-xl border border-[#14110F]/15 bg-[#EFE9DF]">
            {activeCoverSrc ? (
              <Image
                src={activeCoverSrc}
                alt={displayTitle ?? "Instagram post"}
                width={1200}
                height={900}
                unoptimized
                onError={() => setPrimaryImgFailed(true)}
                className="h-auto max-h-[54vh] w-full object-contain"
              />
            ) : (
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 p-6 text-center text-[#14110F]/65">
                <InstagramIcon className="h-8 w-8 text-[#E1306C]" aria-hidden="true" />
                <p className="font-mono text-xs uppercase tracking-[0.14em]">
                  {isTodo(rawCoverSrc) && shouldRenderTodoValue(rawCoverSrc)
                    ? "TODO: Cover image"
                    : "Cover preview unavailable"}
                </p>
              </div>
            )}
          </div>
        ) : null}

        {/* LinkedIn or generic optional large cover image (never embedded) */}
        {!isYouTube && !isInstagram && activeCoverSrc ? (
          <div className="overflow-hidden rounded-xl border border-[#14110F]/15 bg-[#EFE9DF]">
            <Image
              src={activeCoverSrc}
              alt={displayTitle ?? "Story cover"}
              width={1200}
              height={800}
              unoptimized
              onError={() => setPrimaryImgFailed(true)}
              className="h-auto max-h-[48vh] w-full object-contain"
            />
          </div>
        ) : null}

        {/* Copy & Metadata */}
        <div className={isYouTube || isInstagram || activeCoverSrc ? "mt-5" : ""}>
          {displayDate ? (
            <p
              className={`font-mono text-[11px] uppercase tracking-[0.16em] ${
                isTodo(displayDate)
                  ? `inline-block rounded px-2 py-0.5 ${TODO_DEV_OUTLINE_CLASS}`
                  : "text-[#14110F]/60"
              }`}
            >
              {displayDate}
            </p>
          ) : null}

          <h2
            id={titleId}
            className={`mt-1.5 font-sans text-xl font-bold leading-snug tracking-tight text-[#14110F] sm:text-2xl ${
              displayTitle && isTodo(displayTitle)
                ? `inline-block rounded px-2 py-0.5 ${TODO_DEV_OUTLINE_CLASS}`
                : ""
            }`}
          >
            {displayTitle ?? platformMeta.label}
          </h2>

          {displayExcerpt ? (
            <p
              id={hasDescription ? descriptionId : undefined}
              className={`mt-3 whitespace-pre-line text-sm leading-relaxed sm:text-[15px] ${
                isTodo(displayExcerpt)
                  ? `rounded-lg p-3 ${TODO_DEV_OUTLINE_CLASS}`
                  : "text-[#14110F]/82"
              }`}
            >
              {displayExcerpt}
            </p>
          ) : null}
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#14110F]/12 bg-[#fefdfd] px-5 py-4 sm:px-7">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#14110F]/55">
          {isYouTube
            ? isPlaying
              ? "Playing via youtube-nocookie.com"
              : "Click play or open on YouTube"
            : `View original ${platformMeta.label} post`}
        </span>

        {externalUrl ? (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#14110F] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#FF6A13]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>{platformMeta.ctaLabel}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        ) : shouldRenderTodoValue(rawExternalUrl) && rawExternalUrl ? (
          <span
            className={`inline-flex items-center rounded-lg px-3 py-2 font-mono text-xs ${TODO_DEV_OUTLINE_CLASS}`}
          >
            {platformMeta.ctaLabel} (TODO)
          </span>
        ) : null}
      </footer>
    </>
  );
}

/**
 * Top-level portal host for story cards (YouTube, Instagram, LinkedIn).
 * Mount once at page/section root; cards open it via openStoryLightbox().
 */
export function LightboxHost() {
  const isClient = useIsClient();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const titleId = useId();
  const descriptionId = useId();

  const [activeState, setActiveState] = useState<{
    item: StoryItem;
    openCount: number;
  } | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);
  const previousOverflowRef = useRef<string | null>(null);
  const wasOpenRef = useRef(false);

  const isOpen = activeState !== null;

  const handleClose = useCallback(() => {
    setActiveState(null);
  }, []);

  // Listen for story:open-lightbox CustomEvents from any spread card.
  useEffect(() => {
    const handleOpenEvent = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as StoryLightboxEventDetail | undefined;
      if (!detail?.item) return;

      if (detail.triggerEl && detail.triggerEl.isConnected) {
        triggerElRef.current = detail.triggerEl;
      } else if (!wasOpenRef.current && document.activeElement instanceof HTMLElement) {
        triggerElRef.current = document.activeElement;
      }

      setActiveState((prev) => ({
        item: detail.item,
        openCount: (prev?.openCount ?? 0) + 1,
      }));
    };

    window.addEventListener(STORY_LIGHTBOX_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener(STORY_LIGHTBOX_EVENT, handleOpenEvent);
    };
  }, []);

  // Lock body scroll while open, restore on close or unmount.
  useEffect(() => {
    if (!isOpen) return;

    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      if (previousOverflowRef.current !== null) {
        document.body.style.overflow = previousOverflowRef.current;
        previousOverflowRef.current = null;
      }
    };
  }, [isOpen]);

  // Move focus into dialog on open, restore focus to triggerEl on close.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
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
      const restoreTarget = triggerElRef.current?.isConnected
        ? triggerElRef.current
        : null;
      triggerElRef.current = null;
      restoreTarget?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  // Close on Escape and trap Tab / Shift+Tab inside the modal.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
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
  }, [isOpen, handleClose]);

  if (!isClient) {
    return null;
  }

  const activeItem = activeState?.item ?? null;
  const rawTitle = activeItem?.title?.trim();
  const rawExcerpt = activeItem?.excerpt?.trim();
  const hasDescription = Boolean(
    rawExcerpt && shouldRenderTodoValue(rawExcerpt) && rawExcerpt !== rawTitle,
  );

  return createPortal(
    <AnimatePresence>
      {activeState ? (
        <motion.div
          key="story-lightbox-root"
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            aria-hidden="true"
            onClick={handleClose}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  duration: prefersReducedMotion ? 0.01 : 0.2,
                  ease: MOTION_EASE,
                },
              },
              exit: {
                opacity: 0,
                transition: {
                  duration: prefersReducedMotion ? 0.01 : 0.16,
                  ease: MOTION_EASE,
                },
              },
            }}
            className="absolute inset-0 bg-[#14110F]/72 backdrop-blur-[3px]"
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={hasDescription ? descriptionId : undefined}
            tabIndex={-1}
            variants={{
              hidden: prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 12 },
              visible: prefersReducedMotion
                ? { opacity: 1, transition: { duration: 0.01 } }
                : {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    transition: { duration: 0.24, ease: MOTION_EASE },
                  },
              exit: prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.01 } }
                : {
                    opacity: 0,
                    scale: 0.97,
                    y: 8,
                    transition: { duration: 0.16, ease: MOTION_EASE },
                  },
            }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#14110F]/20 bg-[#FAF7F2] text-[#14110F] shadow-[0_24px_80px_rgba(20,17,15,0.38)] outline-none"
          >
            <LightboxModalContent
              key={activeState.openCount}
              item={activeState.item}
              titleId={titleId}
              descriptionId={descriptionId}
              closeButtonRef={closeButtonRef}
              onClose={handleClose}
              hasDescription={hasDescription}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default LightboxHost;
