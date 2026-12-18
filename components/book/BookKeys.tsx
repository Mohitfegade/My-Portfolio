"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useBook } from "@/components/book/useFlipController";
import { preloadPageSoundOnGesture } from "@/lib/book/pageSound";
import type { SpreadId } from "@/lib/story/types";

export interface BookKeysProps {
  bookRootRef?: RefObject<HTMLElement | null>;
}

const STORY_HASHES = new Set<string>([
  "#about",
  "#social",
  "#story-youtube",
  "#story-instagram",
  "#story-linkedin",
  "#consumption",
  "#my-consumption",
  "#roadmap",
  "#hello",
  "#thank-you",
  "#thankyou",
]);

const SOCIAL_SPREAD_ORDER: readonly SpreadId[] = [
  "youtube",
  "instagram",
  "linkedin",
];

function resolveSpreadIdForHash(
  rawHash: string,
  spreads: readonly { id: SpreadId }[],
): SpreadId | null {
  const hash = rawHash.trim().toLowerCase();
  if (!STORY_HASHES.has(hash)) return null;

  const availableIds = new Set(spreads.map((spread) => spread.id));

  if (hash === "#about") {
    return availableIds.has("about") ? "about" : null;
  }

  if (hash === "#social" || hash === "#story-youtube") {
    if (availableIds.has("youtube")) return "youtube";
    for (const socialId of SOCIAL_SPREAD_ORDER) {
      if (availableIds.has(socialId)) return socialId;
    }
    return null;
  }

  if (hash === "#story-instagram") {
    return availableIds.has("instagram") ? "instagram" : null;
  }

  if (hash === "#story-linkedin") {
    return availableIds.has("linkedin") ? "linkedin" : null;
  }

  if (hash === "#consumption" || hash === "#my-consumption") {
    return availableIds.has("consumption") ? "consumption" : null;
  }

  if (hash === "#roadmap") {
    return availableIds.has("roadmap") ? "roadmap" : null;
  }

  if (hash === "#hello") {
    if (availableIds.has("hello")) return "hello";
    return availableIds.has("thankyou") ? "thankyou" : null;
  }

  if (hash === "#thank-you" || hash === "#thankyou") {
    return availableIds.has("thankyou") ? "thankyou" : null;
  }

  return null;
}

function isEditableElement(node: EventTarget | Element | null): boolean {
  if (!(node instanceof HTMLElement)) return false;
  const tagName = node.tagName;
  if (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    node.isContentEditable
  ) {
    return true;
  }
  return (
    node.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

function hasOpenDialog(target: EventTarget | null): boolean {
  if (
    typeof document !== "undefined" &&
    document.querySelector(
      '[role="dialog"][aria-modal="true"], dialog[open], [data-book-dialog="open"]',
    ) !== null
  ) {
    return true;
  }
  if (target instanceof Element && target.closest('[role="dialog"], dialog[open]')) {
    return true;
  }
  return false;
}

function extractMatchingStoryHash(anchor: HTMLAnchorElement): string | null {
  const rawHref = anchor.getAttribute("href");
  if (!rawHref) return null;

  let hash = "";
  if (rawHref.startsWith("#")) {
    hash = rawHref;
  } else if (rawHref.includes("#")) {
    if (
      typeof window !== "undefined" &&
      anchor.origin === window.location.origin &&
      anchor.pathname === window.location.pathname
    ) {
      hash = anchor.hash;
    }
  }

  if (!hash) return null;
  const normalized = hash.trim().toLowerCase();
  return STORY_HASHES.has(normalized) ? normalized : null;
}

/**
 * Keyboard navigation, story hash routing, link click handling,
 * and polite screen-reader chapter announcements for the Legacy Passport Book.
 */
export function BookKeys({ bookRootRef }: BookKeysProps) {
  const {
    spreads,
    openIndex,
    totalSpreads,
    activeSpread,
    goTo,
    goToId,
    prev,
    next,
  } = useBook();

  const latestRef = useRef({
    spreads,
    totalSpreads,
    goTo,
    goToId,
    prev,
    next,
  });

  useEffect(() => {
    latestRef.current = {
      spreads,
      totalSpreads,
      goTo,
      goToId,
      prev,
      next,
    };
  }, [spreads, totalSpreads, goTo, goToId, prev, next]);

  const hasHandledInitialHashRef = useRef(false);

  useEffect(() => {
    const rootEl = bookRootRef?.current ?? document.getElementById("story");
    if (!rootEl) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return;
      }

      const activeElement = document.activeElement;
      if (activeElement && !rootEl.contains(activeElement)) {
        return;
      }

      if (isEditableElement(event.target) || isEditableElement(activeElement)) {
        return;
      }

      if (hasOpenDialog(event.target)) {
        return;
      }

      const state = latestRef.current;
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          preloadPageSoundOnGesture();
          state.prev();
          break;
        case "ArrowRight":
          event.preventDefault();
          preloadPageSoundOnGesture();
          state.next();
          break;
        case "Home":
          event.preventDefault();
          preloadPageSoundOnGesture();
          state.goTo(0);
          break;
        case "End":
          event.preventDefault();
          preloadPageSoundOnGesture();
          if (state.totalSpreads > 0) state.goTo(state.totalSpreads + 1);
          break;
        default:
          break;
      }
    };

    rootEl.addEventListener("keydown", handleKeyDown);
    return () => {
      rootEl.removeEventListener("keydown", handleKeyDown);
    };
  }, [bookRootRef]);

  useEffect(() => {
    const scrollToBook = () => {
      const target =
        document.getElementById("story") ?? bookRootRef?.current ?? null;
      if (!target) return;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    };

    const navigateToHash = (rawHash: string, instant = false): boolean => {
      const state = latestRef.current;
      const targetId = resolveSpreadIdForHash(rawHash, state.spreads);
      if (!targetId) return false;

      state.goToId(targetId, { instant });
      window.requestAnimationFrame(scrollToBook);
      return true;
    };

    if (!hasHandledInitialHashRef.current) {
      hasHandledInitialHashRef.current = true;
      if (window.location.hash) {
        navigateToHash(window.location.hash, true);
      }
    }

    const handleHashChange = () => {
      if (window.location.hash) {
        navigateToHash(window.location.hash);
      }
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const matchedHash = extractMatchingStoryHash(anchor);
      if (!matchedHash) return;

      event.preventDefault();

      if (window.location.hash.toLowerCase() !== matchedHash) {
        window.history.pushState(null, "", matchedHash);
      }

      navigateToHash(matchedHash);
    };

    window.addEventListener("hashchange", handleHashChange);
    document.addEventListener("click", handleDocumentClick);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [bookRootRef]);

  const announcement =
    openIndex === 0
      ? "Legacy Passport front cover"
      : openIndex > totalSpreads
        ? "Legacy Passport back cover"
        : activeSpread
          ? `Chapter: ${activeSpread.tabLabel}`
          : "Legacy Passport";

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement}
    </div>
  );
}

export default BookKeys;
