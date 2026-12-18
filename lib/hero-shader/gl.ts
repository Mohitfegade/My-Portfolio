export type GLContext = WebGL2RenderingContext | WebGLRenderingContext;

export interface CompiledProgram {
  program: WebGLProgram;
  vert: WebGLShader;
  frag: WebGLShader;
  dispose: () => void;
}

export interface GLResources {
  program?: CompiledProgram | null;
  buffer?: WebGLBuffer | null;
  texture?: WebGLTexture | null;
}

const DEFAULT_ATTRS: WebGLContextAttributes = {
  alpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
  powerPreference: "high-performance",
};

/** Creates a WebGL2 context, falling back cleanly to WebGL1. */
export function createGLContext(
  canvas: HTMLCanvasElement,
  attrs?: WebGLContextAttributes
): GLContext | null {
  if (typeof canvas?.getContext !== "function") return null;
  const opts = attrs ? { ...DEFAULT_ATTRS, ...attrs } : DEFAULT_ATTRS;
  return (
    (canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null) ??
    (canvas.getContext("webgl", opts) as WebGLRenderingContext | null) ??
    (canvas.getContext("experimental-webgl", opts) as WebGLRenderingContext | null)
  );
}

/** Compiles a vertex or fragment shader; logs readable errors only in non-production. */
export function compileShader(
  gl: GLContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      const kind = type === gl.VERTEX_SHADER ? "VERTEX" : "FRAGMENT";
      const log = gl.getShaderInfoLog(shader) ?? "unknown error";
      console.error(`[hero-shader] ${kind} compile error:\n${log}`);
    }
    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

/** Compiles and links a WebGL program with a self-contained dispose helper. */
export function createProgram(
  gl: GLContext,
  vertSrc: string,
  fragSrc: string
): CompiledProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  if (!vert) return null;

  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!frag) {
    gl.deleteShader(vert);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }

  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      const log = gl.getProgramInfoLog(program) ?? "unknown error";
      console.error(`[hero-shader] Program link error:\n${log}`);
    }
    gl.detachShader(program, vert);
    gl.detachShader(program, frag);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    gl.deleteProgram(program);
    return null;
  }

  return {
    program,
    vert,
    frag,
    dispose: () => {
      if (gl.isContextLost()) return;
      gl.detachShader(program, vert);
      gl.detachShader(program, frag);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteProgram(program);
    },
  };
}

/** Creates a single full-screen triangle buffer covering NDC [-1..1] with zero seams. */
export function createFullscreenTriangle(gl: GLContext): WebGLBuffer | null {
  const buffer = gl.createBuffer();
  if (!buffer) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  return buffer;
}

/** Binds the full-screen triangle buffer to the program's active vertex attribute. */
export function bindFullscreenTriangle(
  gl: GLContext,
  program: WebGLProgram,
  buffer: WebGLBuffer
): number {
  const count = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES) as number;
  if (!count) return -1;
  const info = gl.getActiveAttrib(program, 0);
  if (!info) return -1;
  const loc = gl.getAttribLocation(program, info.name);
  if (loc < 0) return -1;

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  return loc;
}

/** Uploads an image as a CLAMP_TO_EDGE + LINEAR 2D texture. */
export function createImageTexture(
  gl: GLContext,
  img: TexImageSource,
  flipY = true
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  return tex;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/** Parses CSS hex (#RGB/#RGBA/#RRGGBB/#RRGGBBAA) or rgb/rgba() into normalized [r, g, b]. */
export function cssColorToRgb(color: string): [number, number, number] {
  const s = color.trim();
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      if (Number.isFinite(r + g + b)) return [r / 255, g / 255, b / 255];
    } else if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (Number.isFinite(r + g + b)) return [r / 255, g / 255, b / 255];
    }
  }

  const m = /^rgba?\(([^)]+)\)$/i.exec(s);
  if (m) {
    const parts = m[1].split("/")[0].trim().split(/[\s,]+/);
    if (parts.length >= 3) {
      const toChannel = (token: string) => {
        const val = parseFloat(token);
        if (!Number.isFinite(val)) return 0;
        return clamp01(token.endsWith("%") ? val / 100 : val / 255);
      };
      return [toChannel(parts[0]), toChannel(parts[1]), toChannel(parts[2])];
    }
  }

  return [0, 0, 0];
}

/** Binds webglcontextlost (with preventDefault) and webglcontextrestored, returning an unbind fn. */
export function bindContextEvents(
  canvas: HTMLCanvasElement,
  onLost: () => void,
  onRestored: () => void
): () => void {
  const handleLost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  const handleRestored = () => {
    onRestored();
  };

  canvas.addEventListener("webglcontextlost", handleLost);
  canvas.addEventListener("webglcontextrestored", handleRestored);

  return () => {
    canvas.removeEventListener("webglcontextlost", handleLost);
    canvas.removeEventListener("webglcontextrestored", handleRestored);
  };
}

/** Disposes buffer, texture, shaders, and program cleanly. */
export function disposeGLResources(gl: GLContext, res: GLResources): void {
  const lost = gl.isContextLost();
  if (!lost) {
    if (res.texture) gl.deleteTexture(res.texture);
    if (res.buffer) gl.deleteBuffer(res.buffer);
  }
  res.program?.dispose();
  res.texture = null;
  res.buffer = null;
  res.program = null;
}
