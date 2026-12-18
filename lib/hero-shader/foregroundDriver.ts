import { gsap, ScrollTrigger } from "@/lib/gsap/register";
import {
  HERO_SHADER_IDLE_FPS,
  HERO_SHADER_MAX_DPR,
  HERO_SHADER_SCALE_BY_QUALITY,
} from "@/lib/hero-shader/config";
import { createShaderGovernor } from "@/lib/hero-shader/governor";
import {
  bindContextEvents,
  bindFullscreenTriangle,
  createFullscreenTriangle,
  createGLContext,
  createProgram,
  cssColorToRgb,
  disposeGLResources,
  type GLContext,
  type GLResources,
} from "@/lib/hero-shader/gl";
import { readHeroPalette } from "@/lib/hero-shader/palette";
import {
  FOREGROUND_FRAGMENT_SHADER,
  FOREGROUND_VERTEX_SHADER,
} from "@/lib/hero-shader/shaders/foreground";
import type { Quality } from "@/lib/hero-shader/types";

export type ForegroundKind = "headline" | "portrait";

export interface ForegroundTexturePayload {
  source: TexImageSource;
  /** Texture placement inside the canvas in normalized GL coordinates [rx, ry, rw, rh]. */
  rect: readonly [number, number, number, number];
}

export interface HeroForegroundDriverOptions {
  heroEl: HTMLElement;
  canvas: HTMLCanvasElement;
  kind: ForegroundKind;
  initialQuality?: Quality;
  resolveTexture: (cssW: number, cssH: number, dpr: number) => ForegroundTexturePayload | null;
  onFirstFrame?: () => void;
  onUnavailable?: () => void;
}

export interface HeroForegroundDriver {
  refreshTexture: () => void;
  dispose: () => void;
}

const VELOCITY_SCALE_PX_PER_SEC = 2400;
const TARGET_VELOCITY_DECAY_RATE = 4.6;
const VELOCITY_SMOOTH_RATE = 9;
const PROGRESS_SMOOTH_RATE = 12;
const POINTER_SMOOTH_RATE = 10;
const IDLE_FRAME_INTERVAL_MS = 1000 / HERO_SHADER_IDLE_FPS - 2.5;
const MAX_SIM_DT_SEC = 0.1;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v <= min ? min : v >= max ? max : v;
}

function readCappedDpr(): number {
  if (typeof window === "undefined") return 1;
  return Math.min(Math.max(window.devicePixelRatio || 1, 1), HERO_SHADER_MAX_DPR);
}

/**
 * Shared GSAP ScrollTrigger + WebGL controller for Hero foreground layers
 * ("headline" text canvas texture & "portrait" image texture).
 */
export function createHeroForegroundDriver({
  heroEl,
  canvas,
  kind,
  initialQuality = 2,
  resolveTexture,
  onFirstFrame,
  onUnavailable,
}: HeroForegroundDriverOptions): HeroForegroundDriver {
  if (typeof window === "undefined" || typeof document === "undefined" || !heroEl || !canvas) {
    onUnavailable?.();
    return { refreshTexture: () => {}, dispose: () => {} };
  }

  const rawGl = createGLContext(canvas, {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });

  if (!rawGl) {
    onUnavailable?.();
    return { refreshTexture: () => {}, dispose: () => {} };
  }

  const gl: GLContext = rawGl;

  const res: GLResources = { program: null, buffer: null, texture: null };
  let disposed = false;
  let contextLost = false;
  let tickerAttached = false;
  let triggerActive = false;
  let hasRenderedFirstFrame = false;
  let firstFrameFired = false;
  let didDrawLastTick = false;

  let quality: Quality = initialQuality;
  const governor = createShaderGovernor(initialQuality);

  let targetProgress = 0;
  let progress = 0;
  let targetVelocity = 0;
  let velocity = 0;
  let targetHover = 0;
  let hover = 0;
  let targetPtrX = 0.5;
  let targetPtrY = 0.5;
  let ptrX = 0.5;
  let ptrY = 0.5;

  let lastScrollTs = 0;
  let prevTickTs = 0;
  let lastDrawTs = 0;
  let timeSec = 0;

  let cachedCssW = Math.max(1, Math.round(canvas.clientWidth || 1));
  let cachedCssH = Math.max(1, Math.round(canvas.clientHeight || 1));
  let cachedDpr = readCappedDpr();
  let cachedRect: DOMRect | null = canvas.getBoundingClientRect();
  let texRect: readonly [number, number, number, number] = [0, 0, 1, 1];
  let hasTexture = false;

  const palette = readHeroPalette();
  const bgRgb = cssColorToRgb(palette.bg);
  const inkRgb = cssColorToRgb(palette.ink);
  const accentRgb = cssColorToRgb(palette.accent);

  let uniforms: {
    uTime: WebGLUniformLocation | null;
    uProgress: WebGLUniformLocation | null;
    uVelocity: WebGLUniformLocation | null;
    uHover: WebGLUniformLocation | null;
    uPointer: WebGLUniformLocation | null;
    uKind: WebGLUniformLocation | null;
    uTexRect: WebGLUniformLocation | null;
    uResolution: WebGLUniformLocation | null;
    uQuality: WebGLUniformLocation | null;
    uBg: WebGLUniformLocation | null;
    uInk: WebGLUniformLocation | null;
    uAccent: WebGLUniformLocation | null;
    uTex: WebGLUniformLocation | null;
  } | null = null;

  function initProgram(context: GLContext): boolean {
    if (context.isContextLost()) return false;
    const compiled = createProgram(
      context,
      FOREGROUND_VERTEX_SHADER,
      FOREGROUND_FRAGMENT_SHADER
    );
    if (!compiled) return false;

    const buffer = createFullscreenTriangle(context);
    if (!buffer) {
      compiled.dispose();
      return false;
    }

    res.program = compiled;
    res.buffer = buffer;

    const loc = (n: string) => context.getUniformLocation(compiled.program, n);
    uniforms = {
      uTime: loc("uTime"),
      uProgress: loc("uProgress"),
      uVelocity: loc("uVelocity"),
      uHover: loc("uHover"),
      uPointer: loc("uPointer"),
      uKind: loc("uKind"),
      uTexRect: loc("uTexRect"),
      uResolution: loc("uResolution"),
      uQuality: loc("uQuality"),
      uBg: loc("uBg"),
      uInk: loc("uInk"),
      uAccent: loc("uAccent"),
      uTex: loc("uTex"),
    };

    context.useProgram(compiled.program);
    bindFullscreenTriangle(context, compiled.program, buffer);
    return true;
  }

  function applyCanvasSize(): void {
    if (disposed) return;
    const scale = HERO_SHADER_SCALE_BY_QUALITY[quality];
    const bw = Math.max(1, Math.round(cachedCssW * cachedDpr * scale));
    const bh = Math.max(1, Math.round(cachedCssH * cachedDpr * scale));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    if (!contextLost && !gl.isContextLost()) {
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
  }

  function uploadTexture(): void {
    if (disposed || contextLost || gl.isContextLost()) return;
    const payload = resolveTexture(cachedCssW, cachedCssH, cachedDpr);
    if (!payload) return;

    if (!res.texture) {
      const tex = gl.createTexture();
      if (!tex) return;
      res.texture = tex;
    }

    gl.bindTexture(gl.TEXTURE_2D, res.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, payload.source);

    texRect = payload.rect;
    hasTexture = true;
  }

  if (!initProgram(gl)) {
    disposeGLResources(gl, res);
    onUnavailable?.();
    return { refreshTexture: () => {}, dispose: () => {} };
  }

  applyCanvasSize();
  uploadTexture();

  function renderFrame(): void {
    if (disposed || contextLost || !res.program || !res.buffer || !uniforms || !res.texture || !hasTexture) {
      return;
    }
    if (gl.isContextLost()) return;

    const { program } = res.program;
    gl.useProgram(program);
    bindFullscreenTriangle(gl, program, res.buffer);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (uniforms.uTime !== null) gl.uniform1f(uniforms.uTime, timeSec);
    if (uniforms.uProgress !== null) gl.uniform1f(uniforms.uProgress, progress);
    if (uniforms.uVelocity !== null) gl.uniform1f(uniforms.uVelocity, velocity);
    if (uniforms.uHover !== null) gl.uniform1f(uniforms.uHover, hover);
    if (uniforms.uPointer !== null) gl.uniform2f(uniforms.uPointer, ptrX, ptrY);
    if (uniforms.uKind !== null) gl.uniform1f(uniforms.uKind, kind === "portrait" ? 1 : 0);
    if (uniforms.uTexRect !== null) {
      gl.uniform4f(uniforms.uTexRect, texRect[0], texRect[1], texRect[2], texRect[3]);
    }
    if (uniforms.uResolution !== null) gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
    if (uniforms.uQuality !== null) gl.uniform1f(uniforms.uQuality, quality);
    if (uniforms.uBg !== null) gl.uniform3f(uniforms.uBg, bgRgb[0], bgRgb[1], bgRgb[2]);
    if (uniforms.uInk !== null) gl.uniform3f(uniforms.uInk, inkRgb[0], inkRgb[1], inkRgb[2]);
    if (uniforms.uAccent !== null) gl.uniform3f(uniforms.uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);

    if (uniforms.uTex !== null) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, res.texture);
      gl.uniform1i(uniforms.uTex, 0);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!firstFrameFired) {
      firstFrameFired = true;
      onFirstFrame?.();
    }
  }

  function stopTicker(): void {
    if (!tickerAttached) return;
    tickerAttached = false;
    gsap.ticker.remove(onTick);
    prevTickTs = 0;
    didDrawLastTick = false;
  }

  function onTick(): void {
    if (disposed || contextLost || document.hidden || !triggerActive) {
      stopTicker();
      return;
    }

    if (!hasTexture) {
      uploadTexture();
      if (!hasTexture) return;
    }

    const now = performance.now();
    const rawDtMs = prevTickTs > 0 ? now - prevTickTs : 1000 / 60;
    prevTickTs = now;

    if (didDrawLastTick) {
      didDrawLastTick = false;
      const nextQ = governor.recordFrame(rawDtMs);
      if (nextQ !== null && nextQ !== quality) {
        quality = nextQ;
        applyCanvasSize();
      }
    }

    const dt = Math.min(Math.max(rawDtMs / 1000, 0), MAX_SIM_DT_SEC);
    timeSec += dt;

    if (targetVelocity !== 0 && now - lastScrollTs > 32) {
      targetVelocity *= Math.exp(-dt * TARGET_VELOCITY_DECAY_RATE);
      if (Math.abs(targetVelocity) < 0.0005) targetVelocity = 0;
    }

    const velAlpha = 1 - Math.exp(-dt * VELOCITY_SMOOTH_RATE);
    const progAlpha = 1 - Math.exp(-dt * PROGRESS_SMOOTH_RATE);
    const ptrAlpha = 1 - Math.exp(-dt * POINTER_SMOOTH_RATE);

    velocity += (targetVelocity - velocity) * velAlpha;
    progress += (targetProgress - progress) * progAlpha;
    hover += (targetHover - hover) * ptrAlpha;
    ptrX += (targetPtrX - ptrX) * ptrAlpha;
    ptrY += (targetPtrY - ptrY) * ptrAlpha;

    if (targetVelocity === 0 && Math.abs(velocity) < 0.0005) velocity = 0;
    if (Math.abs(targetProgress - progress) < 0.0001) progress = targetProgress;

    const isIdle =
      Math.abs(velocity) < 0.01 &&
      Math.abs(progress - targetProgress) < 0.001 &&
      hover < 0.02;

    if (isIdle && hasRenderedFirstFrame && now - lastDrawTs < IDLE_FRAME_INTERVAL_MS) {
      return;
    }

    renderFrame();
    lastDrawTs = now;
    hasRenderedFirstFrame = true;
    didDrawLastTick = true;
  }

  function startTicker(): void {
    if (disposed || tickerAttached || !triggerActive || contextLost || document.hidden) {
      return;
    }
    tickerAttached = true;
    prevTickTs = 0;
    didDrawLastTick = false;
    gsap.ticker.add(onTick);
  }

  const unbindContext = bindContextEvents(
    canvas,
    () => {
      contextLost = true;
      res.program = null;
      res.buffer = null;
      res.texture = null;
      uniforms = null;
      hasTexture = false;
      stopTicker();
    },
    () => {
      contextLost = false;
      if (!disposed && initProgram(gl)) {
        applyCanvasSize();
        uploadTexture();
        if (triggerActive && !document.hidden) startTicker();
      }
    }
  );

  const onPointerMove = (e: PointerEvent) => {
    if (disposed || !cachedRect || cachedRect.width <= 0 || cachedRect.height <= 0) return;
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;

    const rx = texRect[2] > 0.001 ? texRect[0] : 0;
    const ry = texRect[3] > 0.001 ? texRect[1] : 0;
    const rw = texRect[2] > 0.001 ? texRect[2] : 1;
    const rh = texRect[3] > 0.001 ? texRect[3] : 1;

    const canvasNormX = (e.clientX - cachedRect.left) / cachedRect.width;
    const canvasNormY = 1 - (e.clientY - cachedRect.top) / cachedRect.height;

    const uvX = (canvasNormX - rx) / rw;
    const uvY = (canvasNormY - ry) / rh;

    if (uvX >= -0.08 && uvX <= 1.08 && uvY >= -0.08 && uvY <= 1.08) {
      targetPtrX = clamp(uvX, 0, 1);
      targetPtrY = clamp(uvY, 0, 1);
      targetHover = 1;
    } else {
      targetHover = 0;
    }
  };

  const onPointerLeave = () => {
    targetHover = 0;
  };

  const onScrollUpdateRect = () => {
    if (disposed) return;
    cachedRect = canvas.getBoundingClientRect();
  };

  heroEl.addEventListener("pointermove", onPointerMove, { passive: true });
  heroEl.addEventListener("pointerleave", onPointerLeave, { passive: true });

  const onVisibilityChange = () => {
    if (disposed) return;
    if (document.hidden) stopTicker();
    else if (triggerActive && !contextLost) startTicker();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          if (disposed) return;
          const nextW = Math.max(1, Math.round(canvas.clientWidth || cachedCssW));
          const nextH = Math.max(1, Math.round(canvas.clientHeight || cachedCssH));
          const nextDpr = readCappedDpr();
          cachedRect = canvas.getBoundingClientRect();
          if (nextW !== cachedCssW || nextH !== cachedCssH || nextDpr !== cachedDpr) {
            cachedCssW = nextW;
            cachedCssH = nextH;
            cachedDpr = nextDpr;
            applyCanvasSize();
            uploadTexture();
          }
        })
      : null;

  resizeObserver?.observe(canvas);

  const isHeroTriggerActive = (st: globalThis.ScrollTrigger): boolean => {
    if (st.isActive) return true;
    const y = window.scrollY;
    return y >= 0 && y <= st.start + 1 && y < st.end;
  };

  const triggerRef = ScrollTrigger.create({
    trigger: heroEl,
    start: "top top",
    end: "bottom top",
    onUpdate: (self) => {
      if (disposed) return;
      targetProgress = clamp(self.progress, 0, 1);
      targetVelocity = clamp(self.getVelocity() / VELOCITY_SCALE_PX_PER_SEC, -1, 1);
      lastScrollTs = performance.now();
      cachedRect = canvas.getBoundingClientRect();
    },
    onToggle: (self) => {
      if (disposed) return;
      triggerActive = isHeroTriggerActive(self);
      if (triggerActive) startTicker();
      else stopTicker();
    },
    onRefresh: (self) => {
      if (disposed) return;
      cachedRect = canvas.getBoundingClientRect();
      targetProgress = clamp(self.progress, 0, 1);
      triggerActive = isHeroTriggerActive(self);
      if (triggerActive) startTicker();
      else stopTicker();
    },
  });

  window.addEventListener("scroll", onScrollUpdateRect, { passive: true });

  targetProgress = clamp(triggerRef.progress, 0, 1);
  progress = targetProgress;
  triggerActive = isHeroTriggerActive(triggerRef);

  if (triggerActive && !document.hidden) {
    startTicker();
  }

  return {
    refreshTexture: () => {
      if (!disposed) {
        cachedRect = canvas.getBoundingClientRect();
        applyCanvasSize();
        uploadTexture();
      }
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      stopTicker();
      triggerRef.kill();
      resizeObserver?.disconnect();
      heroEl.removeEventListener("pointermove", onPointerMove);
      heroEl.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScrollUpdateRect);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unbindContext();
      disposeGLResources(gl, res);
      uniforms = null;
    },
  };
}
