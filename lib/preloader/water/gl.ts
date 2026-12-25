/**
 * Minimal WebGL helpers for the preloader water transition.
 * One program, one full-screen triangle, one uploaded source texture.
 */

export interface WaterGLResources {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  buffer: WebGLBuffer;
  texture: WebGLTexture;
  uniforms: {
    uSrc: WebGLUniformLocation | null;
    uT: WebGLUniformLocation | null;
    uRes: WebGLUniformLocation | null;
    uCoverScale: WebGLUniformLocation | null;
    uCoverOffset: WebGLUniformLocation | null;
    uCenter: WebGLUniformLocation | null;
    uAmp: WebGLUniformLocation | null;
    uFreq: WebGLUniformLocation | null;
    uWidth: WebGLUniformLocation | null;
    uDecay: WebGLUniformLocation | null;
    uGlow: WebGLUniformLocation | null;
    uWobble: WebGLUniformLocation | null;
  };
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[water-shader] compile error:", gl.getShaderInfoLog(shader));
    }
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createWaterGLContext(
  canvas: HTMLCanvasElement,
): WebGLRenderingContext | null {
  const attrs: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  };
  try {
    return (
      (canvas.getContext("webgl2", attrs) as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl", attrs) as WebGLRenderingContext | null) ||
      (canvas.getContext("experimental-webgl", attrs) as WebGLRenderingContext | null)
    );
  } catch {
    return null;
  }
}

export function initWaterGLResources(
  gl: WebGLRenderingContext,
  vertexSrc: string,
  fragmentSrc: string,
): WaterGLResources | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertexSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSrc);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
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
  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[water-shader] link error:", gl.getProgramInfoLog(program));
    }
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!buffer || !texture) {
    if (buffer) gl.deleteBuffer(buffer);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // Full-screen triangle covers [-1,1] clip space with zero diagonal seam.
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );

  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);

  gl.useProgram(program);

  return {
    gl,
    program,
    buffer,
    texture,
    uniforms: {
      uSrc: gl.getUniformLocation(program, "uSrc"),
      uT: gl.getUniformLocation(program, "uT"),
      uRes: gl.getUniformLocation(program, "uRes"),
      uCoverScale: gl.getUniformLocation(program, "uCoverScale"),
      uCoverOffset: gl.getUniformLocation(program, "uCoverOffset"),
      uCenter: gl.getUniformLocation(program, "uCenter"),
      uAmp: gl.getUniformLocation(program, "uAmp"),
      uFreq: gl.getUniformLocation(program, "uFreq"),
      uWidth: gl.getUniformLocation(program, "uWidth"),
      uDecay: gl.getUniformLocation(program, "uDecay"),
      uGlow: gl.getUniformLocation(program, "uGlow"),
      uWobble: gl.getUniformLocation(program, "uWobble"),
    },
  };
}

/**
 * Checks whether an uploaded video/image frame appears completely black
 * (e.g. GPU decoder hasn't exposed the frame yet).
 */
export function isSourceFrameBlack(
  source: HTMLVideoElement | HTMLImageElement,
): boolean {
  try {
    const probe = document.createElement("canvas");
    probe.width = 8;
    probe.height = 8;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(source, 0, 0, 8, 8);
    const data = ctx.getImageData(0, 0, 8, 8).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += data[i] + data[i + 1] + data[i + 2];
    }
    return sum === 0;
  } catch {
    return true;
  }
}

export function uploadWaterTexture(
  gl: WebGLRenderingContext,
  texture: WebGLTexture,
  source: HTMLVideoElement | HTMLImageElement,
): boolean {
  try {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return gl.getError() === gl.NO_ERROR;
  } catch {
    return false;
  }
}

export function disposeWaterGLResources(res: WaterGLResources): void {
  const { gl, program, buffer, texture } = res;
  try {
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  } catch {
    // Ignore errors if context was already lost
  }
}
