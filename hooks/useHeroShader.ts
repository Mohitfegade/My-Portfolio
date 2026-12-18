"use client";

import { useState, useSyncExternalStore, type RefObject } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap/register";
import {
  detectHeroShaderCapabilities,
  type HeroShaderCapabilities,
} from "@/lib/hero-shader/capabilities";
import {
  HERO_SHADER_MAX_DPR,
  HERO_SHADER_MODE,
  HERO_SHADER_SCALE_BY_QUALITY,
} from "@/lib/hero-shader/config";
import { readHeroPalette, type HeroPalette } from "@/lib/hero-shader/palette";
import {
  bindPortraitRefresh,
  inspectPortraitMotion,
  measurePortraitPlane,
  setDomPortraitHidden,
} from "@/lib/hero-shader/portraitPlane";
import { createHeroScrollDriver } from "@/lib/hero-shader/scrollDriver";
import type {
  HeroRendererOpts,
  HeroShaderMode,
  Quality,
} from "@/lib/hero-shader/types";

export interface UseHeroShaderOptions {
  heroRef: RefObject<HTMLElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  mode?: HeroShaderMode;
  quality?: Quality;
  scale?: number;
  palette?: HeroPalette;
  portrait?: HeroRendererOpts["portrait"];
  disabled?: boolean;
  /** Dev-only: bypasses reduced-motion / saveData checks when explicitly enabled. */
  forceEnable?: boolean;
  /** Dev-only: ignores URL search-param overrides when true. */
  disableUrlOverrides?: boolean;
}

export interface UseHeroShaderResult {
  ready: boolean;
  supported: boolean;
}

interface DevShaderOverrides {
  disabled?: boolean;
  mode?: HeroShaderMode;
  quality?: Quality;
  scale?: number;
  forceEnable?: boolean;
}

const SSR_CAPABILITIES: HeroShaderCapabilities = {
  webglSupported: false,
  prefersReducedMotion: false,
  saveData: false,
  isMobile: false,
  hardwareConcurrency: 0,
  deviceMemory: null,
  initialQuality: 0,
  initialScale: HERO_SHADER_SCALE_BY_QUALITY[0],
  maxDpr: HERO_SHADER_MAX_DPR,
  allowed: false,
  reason: "ssr",
};

let cachedClientCapabilities: HeroShaderCapabilities | null = null;

function getServerCapabilities(): HeroShaderCapabilities {
  return SSR_CAPABILITIES;
}

function getClientCapabilities(): HeroShaderCapabilities {
  if (!cachedClientCapabilities) {
    cachedClientCapabilities = detectHeroShaderCapabilities();
  }
  return cachedClientCapabilities;
}

function subscribeCapabilities(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const refresh = () => {
    const prev = cachedClientCapabilities;
    if (!prev) {
      cachedClientCapabilities = detectHeroShaderCapabilities();
      onStoreChange();
      return;
    }
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const navConn = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    const saveData = Boolean(navConn.connection?.saveData);
    if (
      prev.prefersReducedMotion === reduced &&
      prev.saveData === saveData
    ) {
      return;
    }
    cachedClientCapabilities = {
      ...prev,
      prefersReducedMotion: reduced,
      saveData,
      allowed: prev.webglSupported && !reduced && !saveData,
    };
    onStoreChange();
  };

  const motionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  const navWithConnection = navigator as Navigator & {
    connection?: EventTarget;
  };

  motionQuery?.addEventListener?.("change", refresh);
  navWithConnection?.connection?.addEventListener?.("change", refresh);

  return () => {
    motionQuery?.removeEventListener?.("change", refresh);
    navWithConnection?.connection?.removeEventListener?.("change", refresh);
  };
}

function readDevOverrides(): DevShaderOverrides {
  if (
    process.env.NODE_ENV === "production" ||
    typeof window === "undefined"
  ) {
    return {};
  }

  const params = new URLSearchParams(window.location.search);
  const overrides: DevShaderOverrides = {};

  const shaderParam = params.get("heroShader");
  if (shaderParam === "off" || shaderParam === "none" || shaderParam === "false") {
    overrides.disabled = true;
  } else if (shaderParam === "background" || shaderParam === "portrait") {
    overrides.mode = shaderParam;
  }

  const qualityParam = params.get("heroQuality");
  if (qualityParam === "0" || qualityParam === "1" || qualityParam === "2") {
    overrides.quality = Number(qualityParam) as Quality;
  }

  const scaleParam = params.get("heroScale");
  if (scaleParam !== null) {
    const parsedScale = Number.parseFloat(scaleParam);
    if (Number.isFinite(parsedScale) && parsedScale > 0 && parsedScale <= 2) {
      overrides.scale = parsedScale;
    }
  }

  const forceParam = params.get("heroForce");
  if (forceParam === "1" || forceParam === "true") {
    overrides.forceEnable = true;
  }

  return overrides;
}

/**
 * Mounts and manages the WebGL hero shader scroll driver inside a client component
 * using `useGSAP`, returning `{ ready, supported }` so the canvas can fade in over
 * 400ms on first frame while keeping the CSS hero as LCP with zero CLS.
 */
export function useHeroShader(options: UseHeroShaderOptions): UseHeroShaderResult;
export function useHeroShader(
  heroRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  options?: Omit<UseHeroShaderOptions, "heroRef" | "canvasRef">
): UseHeroShaderResult;
export function useHeroShader(
  heroRefOrOptions: UseHeroShaderOptions | RefObject<HTMLElement | null>,
  canvasRefArg?: RefObject<HTMLCanvasElement | null>,
  optionsArg?: Omit<UseHeroShaderOptions, "heroRef" | "canvasRef">
): UseHeroShaderResult {
  const opts: UseHeroShaderOptions =
    "heroRef" in heroRefOrOptions
      ? heroRefOrOptions
      : {
          ...optionsArg,
          heroRef: heroRefOrOptions,
          canvasRef: canvasRefArg!,
        };

  const {
    heroRef,
    canvasRef,
    mode = HERO_SHADER_MODE,
    quality,
    scale,
    palette,
    portrait,
    disabled = false,
    forceEnable = false,
    disableUrlOverrides = false,
  } = opts;

  const caps = useSyncExternalStore(
    subscribeCapabilities,
    getClientCapabilities,
    getServerCapabilities
  );

  const devOverrides =
    !disableUrlOverrides && typeof window !== "undefined"
      ? readDevOverrides()
      : {};

  const effectiveDisabled = devOverrides.disabled ?? disabled;
  const effectiveMode = devOverrides.mode ?? mode;
  const effectiveQuality = devOverrides.quality ?? quality ?? caps.initialQuality;
  const effectiveScale = devOverrides.scale ?? scale ?? 1;
  const effectiveForceEnable = devOverrides.forceEnable ?? forceEnable;

  const allowedByCapabilities = effectiveForceEnable
    ? caps.webglSupported
    : caps.allowed;
  const canRun = !effectiveDisabled && allowedByCapabilities;

  const paletteKey = palette
    ? `${palette.bg}|${palette.ink}|${palette.accent}`
    : "auto";
  const driverKey = `${effectiveMode}:${effectiveQuality}:${effectiveScale}:${paletteKey}:${Boolean(portrait?.img)}:${canRun}`;

  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [unavailableKey, setUnavailableKey] = useState<string | null>(null);

  useGSAP(
    () => {
      const heroEl = heroRef.current;
      const canvas = canvasRef.current;
      if (!canRun || !heroEl || !canvas) {
        return;
      }

      let cancelled = false;
      let resolvedMode: HeroShaderMode = effectiveMode;
      let resolvedPortrait = portrait;
      let domPortraitImg: HTMLImageElement | null = null;
      let unbindPortraitRefresh: (() => void) | null = null;

      if (resolvedMode === "portrait" && !resolvedPortrait?.img) {
        const inspection = inspectPortraitMotion(heroEl);
        if (inspection.animatedByJs) {
          resolvedMode = "background";
          resolvedPortrait = undefined;
        } else {
          const initialMeasurement = measurePortraitPlane(
            heroEl,
            canvas.getBoundingClientRect()
          );
          if (initialMeasurement) {
            domPortraitImg = initialMeasurement.img;
            const liveRect = { ...initialMeasurement.rect };
            resolvedPortrait = { img: initialMeasurement.img, rect: liveRect };

            unbindPortraitRefresh = bindPortraitRefresh(
              heroEl,
              ScrollTrigger,
              (measurement) => {
                if (cancelled || !measurement) return;
                liveRect.x = measurement.rect.x;
                liveRect.y = measurement.rect.y;
                liveRect.w = measurement.rect.w;
                liveRect.h = measurement.rect.h;
              },
              {
                measureCanvasRect: () => canvas.getBoundingClientRect(),
              }
            );
          } else {
            resolvedMode = "background";
            resolvedPortrait = undefined;
          }
        }
      }

      const resolvedPalette = palette ?? readHeroPalette();

      const driver = createHeroScrollDriver({
        heroEl,
        canvas,
        mode: resolvedMode,
        quality: effectiveQuality,
        scale: effectiveScale,
        palette: resolvedPalette,
        portrait: resolvedPortrait,
        onFirstFrame: () => {
          if (cancelled) return;
          if (domPortraitImg) {
            setDomPortraitHidden(domPortraitImg, true);
          }
          setReadyKey(driverKey);
        },
        onUnavailable: () => {
          if (cancelled) return;
          if (domPortraitImg) {
            setDomPortraitHidden(domPortraitImg, false);
          }
          setUnavailableKey(driverKey);
        },
      });

      return () => {
        cancelled = true;
        unbindPortraitRefresh?.();
        if (domPortraitImg) {
          setDomPortraitHidden(domPortraitImg, false);
        }
        driver.dispose();
      };
    },
    {
      scope: heroRef,
      dependencies: [
        canRun,
        driverKey,
        effectiveMode,
        effectiveQuality,
        effectiveScale,
        palette,
        portrait,
      ],
      revertOnUpdate: true,
    }
  );

  const supported = canRun && unavailableKey !== driverKey;
  const ready = supported && readyKey === driverKey;

  return { ready, supported };
}

export default useHeroShader;
