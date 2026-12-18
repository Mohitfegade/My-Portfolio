import {
  BACKGROUND_FRAGMENT_SHADER,
  BACKGROUND_VERTEX_SHADER,
} from "@/lib/hero-shader/shaders/background";
import {
  PORTRAIT_FRAGMENT_SHADER,
  PORTRAIT_VERTEX_SHADER,
} from "@/lib/hero-shader/shaders/portrait";
import {
  HERO_SHADER_MAX_DPR,
  HERO_SHADER_SCALE_BY_QUALITY,
} from "@/lib/hero-shader/config";
import {
  bindContextEvents,
  bindFullscreenTriangle,
  createFullscreenTriangle,
  createGLContext,
  createImageTexture,
  createProgram,
  cssColorToRgb,
  disposeGLResources,
  type GLContext,
  type GLResources,
} from "@/lib/hero-shader/gl";
import type {
  HeroRenderer,
  HeroRendererOpts,
  Quality,
} from "@/lib/hero-shader/types";

interface Uniforms {
  uTime: WebGLUniformLocation | null;
  uProgress: WebGLUniformLocation | null;
  uVelocity: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uQuality: WebGLUniformLocation | null;
  uBg: WebGLUniformLocation | null;
  uInk: WebGLUniformLocation | null;
  uAccent: WebGLUniformLocation | null;
  uTex: WebGLUniformLocation | null;
  uPortraitRect: WebGLUniformLocation | null;
  qualityIsInt: boolean;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return 0;
  return v <= min ? min : v >= max ? max : v;
}

function queryUniforms(gl: GLContext, program: WebGLProgram): Uniforms {
  const loc = (name: string) => gl.getUniformLocation(program, name);
  let qualityIsInt = false;
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info && info.name === "uQuality") {
      qualityIsInt = info.type === gl.INT;
      break;
    }
  }
  return {
    uTime: loc("uTime"),
    uProgress: loc("uProgress"),
    uVelocity: loc("uVelocity"),
    uResolution: loc("uResolution"),
    uQuality: loc("uQuality"),
    uBg: loc("uBg"),
    uInk: loc("uInk"),
    uAccent: loc("uAccent"),
    uTex: loc("uTex"),
    uPortraitRect: loc("uPortraitRect"),
    qualityIsInt,
  };
}

/**
 * Creates a WebGL2/WebGL1 hero shader renderer bound to `canvas`.
 * Returns `null` when running on the server, if WebGL is unavailable,
 * or if shader compilation/linking fails.
 */
export function createHeroRenderer(
  canvas: HTMLCanvasElement,
  opts: HeroRendererOpts
): HeroRenderer | null {
  if (typeof window === "undefined" || !canvas) return null;

  const gl = createGLContext(canvas);
  if (!gl) return null;

  const [vertSrc, fragSrc] =
    opts.mode === "portrait"
      ? [PORTRAIT_VERTEX_SHADER, PORTRAIT_FRAGMENT_SHADER]
      : [BACKGROUND_VERTEX_SHADER, BACKGROUND_FRAGMENT_SHADER];

  const bgRgb = cssColorToRgb(opts.palette.bg);
  const inkRgb = cssColorToRgb(opts.palette.ink);
  const accentRgb = cssColorToRgb(opts.palette.accent);
  const baseScale =
    typeof opts.scale === "number" && Number.isFinite(opts.scale) && opts.scale > 0
      ? opts.scale
      : 1;

  const res: GLResources = { program: null, buffer: null, texture: null };
  let uniforms: Uniforms | null = null;
  let progress = 0;
  let velocity = 0;
  let quality: Quality = 2;
  let lastCssW = canvas.clientWidth || 0;
  let lastCssH = canvas.clientHeight || 0;
  let lastDpr = window.devicePixelRatio || 1;
  let firstFrameFired = false;
  let contextLost = false;
  let disposed = false;
  let onImgLoad: (() => void) | null = null;

  function detachImgListener() {
    if (onImgLoad && opts.portrait?.img) {
      opts.portrait.img.removeEventListener("load", onImgLoad);
    }
    onImgLoad = null;
  }

  function ensurePortraitTexture(): boolean {
    const img = opts.portrait?.img;
    if (!img) return opts.mode !== "portrait";
    if (res.texture) return true;
    if (img.complete && img.naturalWidth > 0) {
      res.texture = createImageTexture(gl!, img);
      return res.texture !== null;
    }
    if (!onImgLoad) {
      onImgLoad = () => {
        onImgLoad = null;
        if (!disposed && !contextLost && !gl!.isContextLost() && !res.texture) {
          res.texture = createImageTexture(gl!, img);
        }
      };
      img.addEventListener("load", onImgLoad, { once: true });
    }
    return false;
  }

  function applySize(w: number, h: number, dpr: number) {
    if (disposed) return;
    lastCssW = w;
    lastCssH = h;
    lastDpr = dpr;
    const cappedDpr = Math.min(Math.max(dpr || 1, 0.5), HERO_SHADER_MAX_DPR);
    const scale = HERO_SHADER_SCALE_BY_QUALITY[quality] * baseScale;
    const bw = Math.max(1, Math.round(w * cappedDpr * scale));
    const bh = Math.max(1, Math.round(h * cappedDpr * scale));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    if (!contextLost && !gl!.isContextLost()) {
      gl!.viewport(0, 0, canvas.width, canvas.height);
    }
  }

  function initResources(): boolean {
    if (gl!.isContextLost()) return false;
    const compiled = createProgram(gl!, vertSrc, fragSrc);
    if (!compiled) return false;
    const buffer = createFullscreenTriangle(gl!);
    if (!buffer) {
      compiled.dispose();
      return false;
    }

    res.program = compiled;
    res.buffer = buffer;
    uniforms = queryUniforms(gl!, compiled.program);
    gl!.useProgram(compiled.program);
    bindFullscreenTriangle(gl!, compiled.program, buffer);

    if (opts.mode === "portrait" && opts.portrait?.img) {
      ensurePortraitTexture();
    }
    if (lastCssW > 0 && lastCssH > 0) {
      applySize(lastCssW, lastCssH, lastDpr);
    }
    return true;
  }

  if (!initResources()) {
    detachImgListener();
    disposeGLResources(gl, res);
    return null;
  }

  const unbindContext = bindContextEvents(
    canvas,
    () => {
      contextLost = true;
      res.program = null;
      res.buffer = null;
      res.texture = null;
      uniforms = null;
      opts.onContextLost?.();
    },
    () => {
      contextLost = false;
      if (!disposed && initResources()) {
        opts.onContextRestored?.();
      }
    }
  );

  function getPortraitRect(): [number, number, number, number] {
    const r = opts.portrait?.rect;
    if (!r) return [0, 0, 1, 1];
    if (Math.abs(r.x) <= 1 && Math.abs(r.y) <= 1 && r.w <= 1 && r.h <= 1) {
      return [r.x, r.y, r.w, r.h];
    }
    const w = lastCssW > 0 ? lastCssW : canvas.clientWidth || 1;
    const h = lastCssH > 0 ? lastCssH : canvas.clientHeight || 1;
    return [r.x / w, 1 - (r.y + r.h) / h, r.w / w, r.h / h];
  }

  return {
    setProgress(p: number) {
      progress = clamp(p, 0, 1);
    },

    setVelocity(v: number) {
      velocity = clamp(v, -1, 1);
    },

    resize(cssW: number, cssH: number, dpr: number) {
      applySize(cssW, cssH, dpr);
    },

    setQuality(q: Quality) {
      if (disposed || q === quality) return;
      quality = q;
      if (lastCssW > 0 && lastCssH > 0) {
        applySize(lastCssW, lastCssH, lastDpr);
      }
    },

    render(timeSec: number) {
      if (disposed || contextLost || !res.program || !res.buffer || !uniforms) {
        return;
      }
      if (gl.isContextLost()) return;
      if (opts.mode === "portrait" && opts.portrait?.img && !ensurePortraitTexture()) {
        return;
      }

      const { program } = res.program;
      gl.useProgram(program);
      bindFullscreenTriangle(gl, program, res.buffer);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA,
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA
      );
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (uniforms.uTime !== null) gl.uniform1f(uniforms.uTime, timeSec);
      if (uniforms.uProgress !== null) gl.uniform1f(uniforms.uProgress, progress);
      if (uniforms.uVelocity !== null) gl.uniform1f(uniforms.uVelocity, velocity);
      if (uniforms.uResolution !== null) {
        gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      }
      if (uniforms.uQuality !== null) {
        if (uniforms.qualityIsInt) gl.uniform1i(uniforms.uQuality, quality);
        else gl.uniform1f(uniforms.uQuality, quality);
      }
      if (uniforms.uBg !== null) gl.uniform3f(uniforms.uBg, bgRgb[0], bgRgb[1], bgRgb[2]);
      if (uniforms.uInk !== null) gl.uniform3f(uniforms.uInk, inkRgb[0], inkRgb[1], inkRgb[2]);
      if (uniforms.uAccent !== null) {
        gl.uniform3f(uniforms.uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);
      }
      if (uniforms.uTex !== null && res.texture) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, res.texture);
        gl.uniform1i(uniforms.uTex, 0);
      }
      if (uniforms.uPortraitRect !== null) {
        const [rx, ry, rw, rh] = getPortraitRect();
        gl.uniform4f(uniforms.uPortraitRect, rx, ry, rw, rh);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!firstFrameFired) {
        firstFrameFired = true;
        opts.onFirstFrame?.();
      }
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      detachImgListener();
      unbindContext();
      disposeGLResources(gl, res);
      uniforms = null;
    },
  };
}
