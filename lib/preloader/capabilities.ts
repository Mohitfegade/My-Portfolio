/**
 * Capability detection determining whether to play the full trimmed video
 * + WebGL water ripple or fall back to still-frame / CSS / reduced-motion paths.
 */

export type PreloaderPath =
  | "video-water"
  | "video-css"
  | "still-water"
  | "still-css"
  | "reduced-motion";

export interface PreloaderCapabilities {
  path: PreloaderPath;
  reason: string;
  reducedMotion: boolean;
  saveData: boolean;
  slowNetwork: boolean;
  webgl: boolean;
  quality: 0 | 1 | 2;
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Cheap API-availability check that avoids creating a WebGL context on mount.
 * Actual context creation is deferred until the ripple transition starts;
 * if creation fails at that time, the preloader falls back to CSS reveal.
 */
export function hasWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      typeof window.WebGL2RenderingContext === "function" ||
      typeof window.WebGLRenderingContext === "function"
    );
  } catch {
    return false;
  }
}

export function detectPreloaderQuality(): 0 | 1 | 2 {
  if (typeof window === "undefined") return 2;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const width = window.innerWidth || 1280;
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const isMobile = width < 768;

  if (mem <= 2 || cores <= 2) return 0;
  if (isMobile || mem <= 4 || cores <= 4) return 1;
  return 2;
}

export function detectPreloaderCapabilities(): PreloaderCapabilities {
  if (typeof window === "undefined") {
    return {
      path: "video-water",
      reason: "ssr-default",
      reducedMotion: false,
      saveData: false,
      slowNetwork: false,
      webgl: true,
      quality: 2,
    };
  }

  const reducedMotion = Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  );
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
  const saveData = Boolean(conn?.saveData);
  const slowNetwork =
    conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g";
  const webgl = hasWebGLSupport();
  const quality = detectPreloaderQuality();

  if (reducedMotion) {
    return {
      path: "reduced-motion",
      reason: "prefers-reduced-motion",
      reducedMotion,
      saveData,
      slowNetwork,
      webgl,
      quality,
    };
  }

  if (saveData || slowNetwork) {
    return {
      path: webgl ? "still-water" : "still-css",
      reason: saveData ? "save-data" : "slow-network",
      reducedMotion,
      saveData,
      slowNetwork,
      webgl,
      quality,
    };
  }

  return {
    path: webgl ? "video-water" : "video-css",
    reason: webgl ? "full" : "no-webgl",
    reducedMotion,
    saveData,
    slowNetwork,
    webgl,
    quality,
  };
}
