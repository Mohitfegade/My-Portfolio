"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useHeroShader } from "@/hooks/useHeroShader";
import { ScrollTrigger } from "@/lib/gsap/register";
import { HERO_SHADER_MODE } from "@/lib/hero-shader/config";

export interface HeroShaderCanvasProps {
  heroRef: RefObject<HTMLElement | null>;
}

/**
 * Client-only WebGL canvas for the hero shader. Loaded strictly via `next/dynamic`
 * with `ssr: false`, fades in over 400ms after the first rendered frame, and
 * triggers a single `ScrollTrigger.refresh()` once fonts and portrait image settle.
 */
export function HeroShaderCanvas({ heroRef }: HeroShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasRefreshedRef = useRef(false);

  const { ready, supported } = useHeroShader({
    heroRef,
    canvasRef,
    mode: HERO_SHADER_MODE,
  });

  useEffect(() => {
    if (hasRefreshedRef.current) return;
    const heroEl = heroRef.current;
    if (!heroEl) return;

    let aborted = false;

    const fontsReady: Promise<unknown> =
      typeof document !== "undefined" && document.fonts?.ready
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve();

    const portraitImg =
      heroEl.querySelector<HTMLImageElement>('[data-cursor="view"] img') ??
      heroEl.querySelector<HTMLImageElement>("img");

    let cleanupImgListeners: (() => void) | null = null;

    const portraitReady: Promise<void> =
      !portraitImg || portraitImg.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            const settle = () => {
              cleanupImgListeners?.();
              cleanupImgListeners = null;
              resolve();
            };
            portraitImg.addEventListener("load", settle, { once: true });
            portraitImg.addEventListener("error", settle, { once: true });
            cleanupImgListeners = () => {
              portraitImg.removeEventListener("load", settle);
              portraitImg.removeEventListener("error", settle);
            };
          });

    Promise.all([fontsReady, portraitReady]).then(() => {
      if (aborted || hasRefreshedRef.current) return;
      hasRefreshedRef.current = true;
      ScrollTrigger.refresh();
    });

    return () => {
      aborted = true;
      cleanupImgListeners?.();
      cleanupImgListeners = null;
    };
  }, [heroRef]);

  if (!supported) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      data-hero-shader-canvas="true"
      aria-hidden="true"
      tabIndex={-1}
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-400 ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}

export default HeroShaderCanvas;
