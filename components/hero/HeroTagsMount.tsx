"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { enqueueBootTask, startBootScheduler } from "@/lib/boot/scheduler";
import { detectHeroTagsCapabilities } from "@/lib/hero-tags/capabilities";

const HeroTags = dynamic(() => import("./HeroTags"), {
  ssr: false,
  loading: () => null,
});

export interface HeroTagsMountProps {
  heroRef: RefObject<HTMLElement | null>;
}

/**
 * Lazy-loads the free-space hero tag effect through the boot scheduler after
 * the preloader exits (or idle when inactive) so LCP and preloader playback
 * stay untouched.
 */
export function HeroTagsMount({ heroRef }: HeroTagsMountProps) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const taskSeqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    taskSeqRef.current += 1;

    enqueueBootTask({
      id: `hero-tags-${taskSeqRef.current}`,
      priority: 50,
      run: () => {
        if (cancelled) return;
        if (detectHeroTagsCapabilities().allowed) {
          setEnabled(true);
        }
      },
    });
    void startBootScheduler({ waitForPreloader: true });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let innerRafId = 0;
    const outerRafId = window.requestAnimationFrame(() => {
      innerRafId = window.requestAnimationFrame(() => {
        setVisible(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(outerRafId);
      if (innerRafId) {
        window.cancelAnimationFrame(innerRafId);
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      data-intentional-motion="true"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 transition-opacity duration-[400ms] ease-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <HeroTags heroRef={heroRef} />
    </div>
  );
}

export default HeroTagsMount;
