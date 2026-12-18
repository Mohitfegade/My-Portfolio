"use client";

import { useEffect, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { detectHeroShaderCapabilities } from "@/lib/hero-shader/capabilities";

const HeroShaderCanvas = dynamic(() => import("./HeroShaderCanvas"), {
  ssr: false,
  loading: () => null,
});

export interface HeroShaderProps {
  heroRef: RefObject<HTMLElement | null>;
}

/**
 * Lightweight client wrapper that defers WebGL capability detection until
 * after initial hero paint, keeping the static CSS hero as LCP with zero CLS.
 */
export function HeroShader({ heroRef }: HeroShaderProps) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleId: number | null = null;
    let timeoutId: number | null = null;

    const evaluate = () => {
      if (cancelled) return;
      const caps = detectHeroShaderCapabilities();
      if (caps.allowed) {
        setEnabled(true);
      }
    };

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(evaluate, { timeout: 1500 });
    } else {
      timeoutId = window.setTimeout(evaluate, 150);
    }

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setEnabled(false);
      }
    };

    mq?.addEventListener?.("change", handleMotionChange);

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      mq?.removeEventListener?.("change", handleMotionChange);
    };
  }, []);

  if (!enabled) {
    return null;
  }

  return (
    <div
      data-hero-shader="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1]"
    >
      <HeroShaderCanvas heroRef={heroRef} />
    </div>
  );
}

export default HeroShader;
