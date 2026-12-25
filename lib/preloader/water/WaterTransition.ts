import {
  MATCH_ASPECT_TOLERANCE,
  MISMATCH_WIDTH,
  PRELOADER_ASSETS,
} from "@/lib/preloader/config";
import { aspectMatch, coverTransform } from "@/lib/preloader/coverMath";
import {
  createWaterGLContext,
  disposeWaterGLResources,
  initWaterGLResources,
  isSourceFrameBlack,
  uploadWaterTexture,
  type WaterGLResources,
} from "@/lib/preloader/water/gl";
import {
  WATER_FRAGMENT_SHADER,
  WATER_VERTEX_SHADER,
} from "@/lib/preloader/water/shaders";

export type WaterSource = HTMLVideoElement | HTMLImageElement;

export interface WaterOptions {
  center: [number, number];
  amplitude: number;
  freq: number;
  width: number;
  decay: number;
  glow: number;
  wobble: number;
  durationMs: number;
  quality: 0 | 1 | 2;
}

export interface WaterTransition {
  start(): Promise<void>;
  finishNow(): void;
  dispose(): void;
}

export interface WaterScrubController {
  render(t: number, overrideOpts?: Partial<WaterOptions>): void;
  resize(): void;
  dispose(): void;
}

function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

function getSourceDimensions(source: WaterSource): { w: number; h: number } {
  if (source instanceof HTMLVideoElement) {
    return {
      w: source.videoWidth || 1280,
      h: source.videoHeight || 720,
    };
  }
  return {
    w: source.naturalWidth || source.width || 1280,
    h: source.naturalHeight || source.height || 720,
  };
}

function loadFallbackStill(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = PRELOADER_ASSETS.lastStill;
  });
}

function applyCanvasScale(
  canvas: HTMLCanvasElement,
  gl: WebGLRenderingContext,
  quality: 0 | 1 | 2,
): { cssW: number; cssH: number } {
  const cssW = Math.max(1, canvas.clientWidth || window.innerWidth);
  const cssH = Math.max(1, canvas.clientHeight || window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const resScale = quality === 2 ? 1.0 : quality === 1 ? 0.75 : 0.5;
  const pxW = Math.max(1, Math.round(cssW * dpr * resScale));
  const pxH = Math.max(1, Math.round(cssH * dpr * resScale));

  if (canvas.width !== pxW || canvas.height !== pxH) {
    canvas.width = pxW;
    canvas.height = pxH;
  }
  gl.viewport(0, 0, pxW, pxH);
  return { cssW, cssH };
}

function drawFrame(
  res: WaterGLResources,
  t: number,
  cssW: number,
  cssH: number,
  srcW: number,
  srcH: number,
  opts: WaterOptions,
): void {
  const { gl, uniforms } = res;
  const cover = coverTransform(srcW, srcH, cssW, cssH);
  const effectiveWidth = aspectMatch(
    srcW,
    srcH,
    cssW,
    cssH,
    MATCH_ASPECT_TOLERANCE,
  )
    ? opts.width
    : Math.max(opts.width, MISMATCH_WIDTH);

  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(res.program);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, res.texture);
  gl.uniform1i(uniforms.uSrc, 0);
  gl.uniform1f(uniforms.uT, t);
  gl.uniform2f(uniforms.uRes, cssW, cssH);
  gl.uniform2f(uniforms.uCoverScale, cover.scale[0], cover.scale[1]);
  gl.uniform2f(uniforms.uCoverOffset, cover.offset[0], cover.offset[1]);
  gl.uniform2f(uniforms.uCenter, opts.center[0], opts.center[1]);
  gl.uniform1f(uniforms.uAmp, opts.amplitude);
  gl.uniform1f(uniforms.uFreq, opts.freq);
  gl.uniform1f(uniforms.uWidth, effectiveWidth);
  gl.uniform1f(uniforms.uDecay, opts.decay);
  gl.uniform1f(uniforms.uGlow, opts.glow);
  gl.uniform1f(uniforms.uWobble, opts.wobble);

  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/**
 * Creates a one-shot WebGL water-ripple transition from `source` to transparent.
 * Returns `null` when WebGL is unavailable.
 */
export function createWaterTransition(
  canvas: HTMLCanvasElement,
  source: WaterSource,
  opts: WaterOptions,
): WaterTransition | null {
  const gl = createWaterGLContext(canvas);
  if (!gl) return null;

  const res = initWaterGLResources(
    gl,
    WATER_VERTEX_SHADER,
    WATER_FRAGMENT_SHADER,
  );
  if (!res) return null;

  let activeSource: WaterSource = source;
  let { cssW, cssH } = applyCanvasScale(canvas, gl, opts.quality);
  let { w: srcW, h: srcH } = getSourceDimensions(activeSource);

  let disposed = false;
  let finished = false;
  let contextLost = false;
  let rafId: number | null = null;
  let resolveStart: (() => void) | null = null;
  let uploaded = false;

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    finishInternal();
  };

  canvas.addEventListener("webglcontextlost", handleContextLost, false);

  const ensureUploaded = async (): Promise<boolean> => {
    if (uploaded) return true;
    if (disposed || contextLost) return false;

    const looksBad =
      activeSource instanceof HTMLVideoElement &&
      (activeSource.readyState < 2 || isSourceFrameBlack(activeSource));

    if (!looksBad && uploadWaterTexture(gl, res.texture, activeSource)) {
      uploaded = true;
      return true;
    }

    const fallbackImg = await loadFallbackStill();
    if (!fallbackImg || disposed || contextLost) return false;
    activeSource = fallbackImg;
    const dims = getSourceDimensions(fallbackImg);
    srcW = dims.w;
    srcH = dims.h;
    uploaded = uploadWaterTexture(gl, res.texture, fallbackImg);
    return uploaded;
  };

  const finishInternal = () => {
    if (finished) return;
    finished = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (!contextLost) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    const done = resolveStart;
    resolveStart = null;
    done?.();
  };

  // Paint initial frame at uT=0 if source is immediately readable
  if (
    !(activeSource instanceof HTMLVideoElement) ||
    (activeSource.readyState >= 2 && !isSourceFrameBlack(activeSource))
  ) {
    if (uploadWaterTexture(gl, res.texture, activeSource)) {
      uploaded = true;
      drawFrame(res, 0, cssW, cssH, srcW, srcH, opts);
    }
  }

  return {
    start(): Promise<void> {
      if (finished || disposed) return Promise.resolve();
      return new Promise<void>((resolve) => {
        resolveStart = resolve;
        void ensureUploaded().then((ok) => {
          if (!ok || finished || disposed || contextLost) {
            finishInternal();
            return;
          }

          const size = applyCanvasScale(canvas, gl, opts.quality);
          cssW = size.cssW;
          cssH = size.cssH;

          const startTime = performance.now();
          const duration = Math.max(100, opts.durationMs);

          const tick = (now: number) => {
            if (finished || disposed || contextLost) return;
            const rawT = Math.min(1, (now - startTime) / duration);
            const easedT = easeInOutCubic(rawT);
            drawFrame(res, easedT, cssW, cssH, srcW, srcH, opts);

            if (rawT >= 1) {
              finishInternal();
              return;
            }
            rafId = window.requestAnimationFrame(tick);
          };

          drawFrame(res, 0, cssW, cssH, srcW, srcH, opts);
          rafId = window.requestAnimationFrame(tick);
        });
      });
    },

    finishNow(): void {
      finishInternal();
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      finishInternal();
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      disposeWaterGLResources(res);
    },
  };
}

/**
 * Interactive scrub controller used by `/dev/preloader-lab`.
 */
export function createWaterScrubController(
  canvas: HTMLCanvasElement,
  source: WaterSource,
  initialOpts: WaterOptions,
): WaterScrubController | null {
  const gl = createWaterGLContext(canvas);
  if (!gl) return null;

  const res = initWaterGLResources(
    gl,
    WATER_VERTEX_SHADER,
    WATER_FRAGMENT_SHADER,
  );
  if (!res) return null;

  if (!uploadWaterTexture(gl, res.texture, source)) {
    disposeWaterGLResources(res);
    return null;
  }

  let currentOpts = { ...initialOpts };
  let { cssW, cssH } = applyCanvasScale(canvas, gl, currentOpts.quality);
  const { w: srcW, h: srcH } = getSourceDimensions(source);

  return {
    render(t: number, overrideOpts?: Partial<WaterOptions>) {
      if (overrideOpts) {
        currentOpts = { ...currentOpts, ...overrideOpts };
        const size = applyCanvasScale(canvas, gl, currentOpts.quality);
        cssW = size.cssW;
        cssH = size.cssH;
      }
      drawFrame(res, Math.max(0, Math.min(1, t)), cssW, cssH, srcW, srcH, currentOpts);
    },
    resize() {
      const size = applyCanvasScale(canvas, gl, currentOpts.quality);
      cssW = size.cssW;
      cssH = size.cssH;
    },
    dispose() {
      disposeWaterGLResources(res);
    },
  };
}
