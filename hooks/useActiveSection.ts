"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ActiveSectionLink {
  href: string;
}

export interface UseActiveSectionOptions {
  links: readonly ActiveSectionLink[];
  activeHref?: string;
}

export interface UseActiveSectionReturn {
  activeHref: string;
  lockToHref: (href: string, durationMs?: number) => void;
  updateFromScroll: (scrollPosition?: number) => void;
}

export function useActiveSection({
  links,
  activeHref: controlledHref,
}: UseActiveSectionOptions): UseActiveSectionReturn {
  const [internalActive, setInternalActive] = useState<string>(
    controlledHref ?? "",
  );
  const clickLockUntilRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);

  const resolveActiveSection = useCallback(
    (scrollPosition: number) => {
      if (controlledHref !== undefined) return;
      if (Date.now() < clickLockUntilRef.current) return;

      const sectionEntries = links
        .filter((link) => link.href.startsWith("#") && link.href.length > 1)
        .map((link) => ({
          href: link.href,
          el: document.getElementById(link.href.slice(1)),
        }))
        .filter(
          (entry): entry is { href: string; el: HTMLElement } =>
            entry.el !== null,
        );

      if (sectionEntries.length === 0) return;

      // Keep top-of-page hero active state empty.
      if (scrollPosition <= 40) {
        const firstTop = sectionEntries[0].el.getBoundingClientRect().top;
        if (firstTop > window.innerHeight * 0.35) {
          setInternalActive("");
          return;
        }
      }

      const viewportBottom = scrollPosition + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (viewportBottom >= docHeight - 16) {
        setInternalActive(sectionEntries[sectionEntries.length - 1].href);
        return;
      }

      const triggerLine = window.innerHeight * 0.35;
      let matchedHref = "";

      for (const entry of sectionEntries) {
        if (entry.el.getBoundingClientRect().top <= triggerLine) {
          matchedHref = entry.href;
        }
      }

      setInternalActive(matchedHref);
    },
    [controlledHref, links],
  );

  const lockToHref = useCallback(
    (href: string, durationMs = 750) => {
      clickLockUntilRef.current = Date.now() + durationMs;
      if (controlledHref !== undefined) return;
      if (href === "#home" || href === "#top" || href === "#") {
        setInternalActive("");
      } else {
        setInternalActive(href);
      }
    },
    [controlledHref],
  );

  useEffect(() => {
    const syncFromLocation = () => {
      if (controlledHref !== undefined) return;
      const hash = window.location.hash;
      if (hash && links.some((link) => link.href === hash)) {
        setInternalActive(hash);
      } else {
        resolveActiveSection(window.scrollY);
      }
    };

    const scheduleUpdate = () => {
      if (rafIdRef.current !== null) return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        resolveActiveSection(window.scrollY);
      });
    };

    const initialRaf = window.requestAnimationFrame(syncFromLocation);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", syncFromLocation);

    return () => {
      window.cancelAnimationFrame(initialRaf);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", syncFromLocation);
    };
  }, [controlledHref, links, resolveActiveSection]);

  return {
    activeHref: controlledHref ?? internalActive,
    lockToHref,
    updateFromScroll: (pos) =>
      resolveActiveSection(pos ?? (typeof window !== "undefined" ? window.scrollY : 0)),
  };
}

export default useActiveSection;
