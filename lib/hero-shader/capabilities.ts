import {
  HERO_SHADER_MAX_DPR,
  HERO_SHADER_SCALE_BY_QUALITY,
} from "./config";
import type { Quality } from "./types";

export interface HeroShaderCapabilities {
  webglSupported: boolean;
  prefersReducedMotion: boolean;
  saveData: boolean;
  isMobile: boolean;
  hardwareConcurrency: number;
  deviceMemory: number | null;
  initialQuality: Quality;
  initialScale: number;
  maxDpr: number;
  allowed: boolean;
  reason: string | null;
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

function safeMatchMedia(query: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

/**
 * Probes WebGL2/WebGL1 availability using a temporary offscreen canvas
 * and explicitly loses the probe context so no GPU context is leaked.
 */
function probeWebGLSupport(): boolean {
  if (typeof document === "undefined") {
    return false;
  }

  let canvas: HTMLCanvasElement | null = null;
  try {
    canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;

    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null) ??
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (!gl) {
      return false;
    }

    const loseContextExt = gl.getExtension("WEBGL_lose_context");
    loseContextExt?.loseContext();
    return true;
  } catch {
    return false;
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

function selectInitialQuality(
  isMobile: boolean,
  hardwareConcurrency: number,
  deviceMemory: number | null
): Quality {
  const hasCoreCount = hardwareConcurrency > 0;

  if (hasCoreCount && hardwareConcurrency <= 2) {
    return 0;
  }

  if (
    isMobile ||
    (hasCoreCount && hardwareConcurrency <= 4) ||
    (deviceMemory !== null && deviceMemory <= 4)
  ) {
    return 1;
  }

  return 2;
}

function resolveDisallowedReason(
  webglSupported: boolean,
  prefersReducedMotion: boolean,
  saveData: boolean
): string | null {
  if (prefersReducedMotion) return "prefers-reduced-motion";
  if (saveData) return "save-data";
  if (!webglSupported) return "webgl-unsupported";
  return null;
}

/**
 * Detects device hardware, user preferences, and WebGL support for the hero shader.
 * Safe to call during SSR (returns `allowed: false` without touching browser globals).
 */
export function detectHeroShaderCapabilities(): HeroShaderCapabilities {
  if (typeof window === "undefined") {
    return {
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
  }

  const nav =
    typeof navigator !== "undefined" ? (navigator as NavigatorWithHints) : null;

  const prefersReducedMotion = safeMatchMedia(
    "(prefers-reduced-motion: reduce)"
  );
  const saveData = nav?.connection?.saveData === true;
  const isMobile =
    safeMatchMedia("(pointer: coarse)") ||
    (typeof window.innerWidth === "number" && window.innerWidth < 768);

  const rawCores = nav?.hardwareConcurrency;
  const hardwareConcurrency =
    typeof rawCores === "number" && Number.isFinite(rawCores) && rawCores > 0
      ? rawCores
      : 0;

  const rawMemory = nav?.deviceMemory;
  const deviceMemory =
    typeof rawMemory === "number" && Number.isFinite(rawMemory) && rawMemory > 0
      ? rawMemory
      : null;

  const webglSupported = probeWebGLSupport();
  const initialQuality = selectInitialQuality(
    isMobile,
    hardwareConcurrency,
    deviceMemory
  );
  const initialScale = HERO_SHADER_SCALE_BY_QUALITY[initialQuality];
  const allowed = webglSupported && !prefersReducedMotion && !saveData;
  const reason = allowed
    ? null
    : resolveDisallowedReason(webglSupported, prefersReducedMotion, saveData);

  return {
    webglSupported,
    prefersReducedMotion,
    saveData,
    isMobile,
    hardwareConcurrency,
    deviceMemory,
    initialQuality,
    initialScale,
    maxDpr: HERO_SHADER_MAX_DPR,
    allowed,
    reason,
  };
}
