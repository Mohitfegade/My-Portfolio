"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { enqueueBootTask, startBootScheduler } from "@/lib/boot/scheduler";
import { detectHeroShaderCapabilities } from "@/lib/hero-shader/capabilities";

const HeroShaderCanvas = dynamic(() => import("./HeroShaderCanvas"), {
  ssr: false,
  loading: () => null,
});

export interface HeroShaderProps {
  heroRef: RefObject<HTMLElement | null>;
}

/**
 * Lightweight client wrapper that defers WebGL capability detection through
 * the boot scheduler until after the preloader exits (or idle when inactive),
 * keeping the static CSS hero as LCP with zero CLS.
 */
export function HeroShader({ heroRef }: HeroShaderProps) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const taskSeqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    taskSeqRef.current += 1;

    enqueueBootTask({
      id: `hero-shader-${taskSeqRef.current}`,
      priority: 40,
      run: () => {
        if (cancelled) return;
        const caps = detectHeroShaderCapabilities();
        if (caps.allowed) {
          setEnabled(true);
        }
      },
    });
    void startBootScheduler({ waitForPreloader: true });

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setEnabled(false);
        setVisible(false);
      }
    };

    mq?.addEventListener?.("change", handleMotionChange);

    return () => {
      cancelled = true;
      mq?.removeEventListener?.("change", handleMotionChange);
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

  if (!enabled) {
    return null;
  }

  return (
    <div
      data-hero-shader="true"
      data-intentional-motion="true"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-[400ms] ease-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <HeroShaderCanvas heroRef={heroRef} />
    </div>
  );
}

export default HeroShader;
