/**
 * Analytical single-cylinder WebGL carousel renderer for the Projects section.
 *
 * Every vertex on every card sits on ONE rigid vertical cylinder seen from
 * outside at distance D from the axis with focal length f = D - R:
 *   theta = centerTheta + aLocal.x * (2 * thetaF)
 *   denom = D - R * cos(theta)
 *   xPx   = f * R * sin(theta) / denom
 *   yPx   = aLocal.y * cardH * (D - R) / denom
 *
 * Includes:
 * - Endless 3-card loop wrapping at +-1.5 * pitch with smooth opacity fade
 * - Per-fragment cylindrical shading mix(0.88, 1.0, max(0, cos(theta)))
 * - Soft vertical gloss streak on front card only (max +7%, 6% gaussian width)
 * - Crisp SDF rounded corners with 1.5px antialiasing
 * - Bottom-only luminance-driven dark scrim (top 55% untouched)
 * - Pre-baked contact shadow ellipse below each card (no live blur)
 * - Mipmaps (WebGL2) + max anisotropic filtering up to 16
 * - Context loss handling
 * - Dev-only window.__projectsRing.getProjectedRects() inspection hook
 */

import {
  loopOpacityForAngle,
  projectHeightRatio,
  projectXNorm,
  wrapAngleToLoop,
  type CylinderLayout,
} from "./cylinderLayout";

export interface CylinderCardInput {
  slug: string;
  coverSrc: string;
  luminance: number;
}

export interface ProjectedCardRect {
  slug: string;
  index: number;
  centerAngleRad: number;
  opacity: number;
  leftNorm: number;
  rightNorm: number;
  widthNorm: number;
  leftPx: number;
  rightPx: number;
  centerHeightPx: number;
  leftEdgeHeightRatio: number;
  rightEdgeHeightRatio: number;
}

export interface ProjectedRingSnapshot {
  viewportW: number;
  viewportH: number;
  mode: string;
  angleRad: number;
  layout: {
    A: number;
    R: number;
    D: number;
    f: number;
    kappa: number;
    thetaF: number;
    gap: number;
    pitch: number;
    cardH: number;
    stageH: number;
  };
  cards: ProjectedCardRect[];
  front: ProjectedCardRect | null;
  left: ProjectedCardRect | null;
  right: ProjectedCardRect | null;
}

export interface CylinderRenderer {
  render(angleRad: number, cssW: number, cssH: number, layout: CylinderLayout): void;
  getProjectedRects(): ProjectedRingSnapshot;
  hitTest(clientX: number, clientY: number, stageRect: DOMRect): number | null;
  dispose(): void;
}

const VERT_SRC = `
attribute vec2 aLocal; // x in [-0.5, 0.5], y in [-0.5, 0.5]
varying vec2 vUv;
varying float vTheta;

uniform vec2 uViewport;
uniform float uR;
uniform float uD;
uniform float uF;
uniform float uCardH;
uniform float uCardTheta; // wrapped card center angle (rad)
uniform float uThetaF;    // half-angle of one card (rad)
uniform float uCenterYOffset;

void main() {
  vUv = vec2(aLocal.x + 0.5, 0.5 - aLocal.y);

  float theta = uCardTheta + aLocal.x * (2.0 * uThetaF);
  vTheta = theta;

  float denom = max(1.0, uD - uR * cos(theta));
  float sx = (uF * uR * sin(theta)) / denom;
  float sy = (aLocal.y * uCardH * (uD - uR)) / denom + uCenterYOffset;

  vec2 clip = vec2(sx / (uViewport.x * 0.5), sy / (uViewport.y * 0.5));
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vUv;
varying float vTheta;

uniform sampler2D uTex;
uniform vec2 uCardSize;
uniform vec2 uTexSize;
uniform float uCornerRadius;
uniform float uScrimAlpha;
uniform float uCardTheta;
uniform float uPitch;
uniform float uCardOpacity;

float roundedBoxSDF(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

void main() {
  if (uCardOpacity <= 0.002) discard;

  // Back-face cull beyond horizon
  if (cos(vTheta) <= 0.01) discard;

  vec2 px = (vUv - 0.5) * uCardSize;
  float dist = roundedBoxSDF(px, uCardSize * 0.5, uCornerRadius);
  // Crisp 1.5px SDF antialiasing
  float cornerAlpha = 1.0 - smoothstep(-0.75, 0.75, dist);
  if (cornerAlpha <= 0.002) discard;

  // Object-fit: cover centered
  float cardAspect = uCardSize.x / max(1.0, uCardSize.y);
  float texAspect = uTexSize.x / max(1.0, uTexSize.y);
  vec2 coverUv = vUv;
  if (cardAspect > texAspect) {
    float sy = texAspect / cardAspect;
    coverUv.y = vUv.y * sy + (1.0 - sy) * 0.5;
  } else {
    float sx = cardAspect / texAspect;
    coverUv.x = vUv.x * sx + (1.0 - sx) * 0.5;
  }

  vec3 col = texture2D(uTex, clamp(coverUv, 0.0, 1.0)).rgb;

  // Bottom-only luminance-driven dark scrim (top 50% untouched)
  float scrimT = smoothstep(0.50, 1.0, vUv.y);
  col = mix(col, vec3(0.047, 0.039, 0.035), scrimT * scrimT * uScrimAlpha);

  // Per-fragment cylindrical shading: max 12% darkening at extreme edge
  float cylShade = mix(0.88, 1.0, max(0.0, cos(vTheta)));
  col *= cylShade;

  // Soft vertical gloss streak near center of FRONT card only (max +7%, gaussian width 6%)
  float frontWeight = 1.0 - smoothstep(0.0, 0.65, abs(uCardTheta) / max(0.01, uPitch));
  float gDist = (vUv.x - 0.5) / 0.06;
  float gloss = exp(-0.5 * gDist * gDist) * 0.07 * frontWeight;
  col = min(col + vec3(gloss), vec3(1.0));

  float outAlpha = cornerAlpha * uCardOpacity;
  gl_FragColor = vec4(col * outAlpha, outAlpha);
}
`;

const SHADOW_VERT_SRC = `
attribute vec2 aQuad; // x, y in [-0.5, 0.5]
varying vec2 vUv;

uniform vec2 uViewport;
uniform vec2 uCenter;
uniform vec2 uSize;

void main() {
  vUv = aQuad + 0.5;
  vec2 pos = uCenter + aQuad * uSize;
  vec2 clip = vec2(pos.x / (uViewport.x * 0.5), pos.y / (uViewport.y * 0.5));
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const SHADOW_FRAG_SRC = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uShadowTex;
uniform float uOpacity;

void main() {
  vec4 s = texture2D(uShadowTex, vUv);
  float a = s.a * uOpacity;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  src: string,
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[cylinder-gl] shader error:", gl.getShaderInfoLog(s));
    }
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string,
): WebGLProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vert || !frag) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function buildCurvedStripGeometry(segments: number): Float32Array {
  const verts = new Float32Array((segments + 1) * 2 * 2);
  let k = 0;
  for (let i = 0; i <= segments; i += 1) {
    const x = i / segments - 0.5;
    verts[k++] = x;
    verts[k++] = -0.5;
    verts[k++] = x;
    verts[k++] = 0.5;
  }
  return verts;
}

function buildBakedShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.translate(256, 64);
  ctx.scale(1, 0.23);
  const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 236);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.14)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.06)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 236, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return c;
}

export function createCylinderRenderer(
  canvas: HTMLCanvasElement,
  cards: CylinderCardInput[],
  initialLayout: CylinderLayout,
): CylinderRenderer | null {
  const gl2 = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: false,
    stencil: false,
  }) as WebGL2RenderingContext | null;
  const isWebGL2 = Boolean(gl2);
  const gl =
    gl2 ||
    (canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
      stencil: false,
    }) as WebGLRenderingContext | null);

  if (!gl) return null;

  const anisoExt =
    gl.getExtension("EXT_texture_filter_anisotropic") ||
    gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic") ||
    gl.getExtension("MOZ_EXT_texture_filter_anisotropic");
  const maxAniso = anisoExt
    ? Math.min(16, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1)
    : 1;

  const cardProgram = createProgram(gl, VERT_SRC, FRAG_SRC);
  const shadowProgram = createProgram(gl, SHADOW_VERT_SRC, SHADOW_FRAG_SRC);
  if (!cardProgram || !shadowProgram) return null;

  const SEGMENTS = 64;
  const stripBuffer = gl.createBuffer();
  const quadBuffer = gl.createBuffer();
  if (!stripBuffer || !quadBuffer) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, stripBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, buildCurvedStripGeometry(SEGMENTS), gl.STATIC_DRAW);

  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]),
    gl.STATIC_DRAW,
  );

  const aLocal = gl.getAttribLocation(cardProgram, "aLocal");
  const aQuad = gl.getAttribLocation(shadowProgram, "aQuad");

  const cardUniforms = {
    uViewport: gl.getUniformLocation(cardProgram, "uViewport"),
    uR: gl.getUniformLocation(cardProgram, "uR"),
    uD: gl.getUniformLocation(cardProgram, "uD"),
    uF: gl.getUniformLocation(cardProgram, "uF"),
    uCardH: gl.getUniformLocation(cardProgram, "uCardH"),
    uCardTheta: gl.getUniformLocation(cardProgram, "uCardTheta"),
    uThetaF: gl.getUniformLocation(cardProgram, "uThetaF"),
    uCenterYOffset: gl.getUniformLocation(cardProgram, "uCenterYOffset"),
    uTex: gl.getUniformLocation(cardProgram, "uTex"),
    uCardSize: gl.getUniformLocation(cardProgram, "uCardSize"),
    uTexSize: gl.getUniformLocation(cardProgram, "uTexSize"),
    uCornerRadius: gl.getUniformLocation(cardProgram, "uCornerRadius"),
    uScrimAlpha: gl.getUniformLocation(cardProgram, "uScrimAlpha"),
    uPitch: gl.getUniformLocation(cardProgram, "uPitch"),
    uCardOpacity: gl.getUniformLocation(cardProgram, "uCardOpacity"),
  };

  const shadowUniforms = {
    uViewport: gl.getUniformLocation(shadowProgram, "uViewport"),
    uCenter: gl.getUniformLocation(shadowProgram, "uCenter"),
    uSize: gl.getUniformLocation(shadowProgram, "uSize"),
    uShadowTex: gl.getUniformLocation(shadowProgram, "uShadowTex"),
    uOpacity: gl.getUniformLocation(shadowProgram, "uOpacity"),
  };

  const shadowTex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    buildBakedShadowCanvas(),
  );

  let lastAngleRad = 0;
  let lastCssW = initialLayout.viewportW;
  let lastCssH = initialLayout.stageH;
  let lastLayout: CylinderLayout = initialLayout;
  let disposed = false;
  let contextLost = false;

  const textures = cards.map((card) => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([24, 21, 19, 255]),
    );

    const record = { tex, w: 1280, h: 663 };
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (disposed || contextLost) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (isWebGL2) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      if (anisoExt && maxAniso > 1) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      }
      record.w = img.naturalWidth || 1280;
      record.h = img.naturalHeight || 663;
      render(lastAngleRad, lastCssW, lastCssH, lastLayout);
    };
    img.src = card.coverSrc;
    return record;
  });

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
  };
  const handleContextRestored = () => {
    contextLost = false;
    render(lastAngleRad, lastCssW, lastCssH, lastLayout);
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);
  canvas.addEventListener("webglcontextrestored", handleContextRestored);

  const getProjectedRects = (): ProjectedRingSnapshot => {
    const { R, D, f, thetaF, pitch, cardH, stageH, A, kappa, gap, mode } = lastLayout;
    const vw = lastCssW;

    const rects: ProjectedCardRect[] = cards.map((card, i) => {
      const centerAngleRad = wrapAngleToLoop(i * pitch + lastAngleRad, pitch);
      const opacity = loopOpacityForAngle(centerAngleRad, pitch);
      const leftNorm = projectXNorm(centerAngleRad - thetaF, R, D, f, vw);
      const rightNorm = projectXNorm(centerAngleRad + thetaF, R, D, f, vw);
      const leftEdgeHeightRatio = projectHeightRatio(centerAngleRad - thetaF, R, D);
      const rightEdgeHeightRatio = projectHeightRatio(centerAngleRad + thetaF, R, D);
      const centerHeightRatio = projectHeightRatio(centerAngleRad, R, D);
      return {
        slug: card.slug,
        index: i,
        centerAngleRad,
        opacity,
        leftNorm,
        rightNorm,
        widthNorm: rightNorm - leftNorm,
        leftPx: leftNorm * vw,
        rightPx: rightNorm * vw,
        centerHeightPx: cardH * centerHeightRatio,
        leftEdgeHeightRatio,
        rightEdgeHeightRatio,
      };
    });

    const sortedByAbs = [...rects].sort(
      (a, b) => Math.abs(a.centerAngleRad) - Math.abs(b.centerAngleRad),
    );
    const front = sortedByAbs[0] ?? null;
    const left = rects.find((r) => r.centerAngleRad < -pitch * 0.45) ?? null;
    const right = rects.find((r) => r.centerAngleRad > pitch * 0.45) ?? null;

    return {
      viewportW: vw,
      viewportH: lastCssH,
      mode,
      angleRad: lastAngleRad,
      layout: { A, R, D, f, kappa, thetaF, gap, pitch, cardH, stageH },
      cards: rects,
      front,
      left,
      right,
    };
  };

  const hitTest = (clientX: number, clientY: number, stageRect: DOMRect): number | null => {
    const localX = clientX - stageRect.left;
    const localY = clientY - stageRect.top;
    const snapshot = getProjectedRects();
    // Test front-most first
    const ordered = [...snapshot.cards].sort(
      (a, b) => Math.abs(a.centerAngleRad) - Math.abs(b.centerAngleRad),
    );
    const centerY = stageRect.height * 0.5 - lastLayout.cardH * 0.04;
    for (const rect of ordered) {
      if (rect.opacity < 0.15) continue;
      if (localX < rect.leftPx || localX > rect.rightPx) continue;
      const halfH = rect.centerHeightPx * 0.52;
      if (localY < centerY - halfH || localY > centerY + halfH) continue;
      return rect.index;
    }
    return null;
  };

  const render = (
    angleRad: number,
    cssW: number,
    cssH: number,
    layout: CylinderLayout,
  ) => {
    if (disposed || contextLost) return;
    lastAngleRad = angleRad;
    lastCssW = Math.max(1, cssW);
    lastCssH = Math.max(1, cssH);
    lastLayout = layout;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.max(1, Math.round(lastCssW * dpr));
    const pxH = Math.max(1, Math.round(lastCssH * dpr));
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    gl.viewport(0, 0, pxW, pxH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const { R, D, f, thetaF, pitch, cardW, cardH } = layout;
    // Slight upward offset leaves room for the contact shadow beneath cards
    const centerYOffset = cardH * 0.04;
    const cornerRadius = Math.max(14, Math.min(24, cardH * 0.056));

    // Back-to-front painter's sort by cos(wrapped centerAngle)
    const order = cards
      .map((card, i) => {
        const thetaRad = wrapAngleToLoop(i * pitch + angleRad, pitch);
        const opacity = loopOpacityForAngle(thetaRad, pitch);
        return { i, thetaRad, card, opacity, depth: Math.cos(thetaRad) };
      })
      .sort((a, b) => a.depth - b.depth);

    // Pass 1: Soft baked contact shadow ellipses under each visible card
    gl.useProgram(shadowProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.enableVertexAttribArray(aQuad);
    gl.vertexAttribPointer(aQuad, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(shadowUniforms.uViewport, lastCssW, lastCssH);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(shadowUniforms.uShadowTex, 0);

    for (const item of order) {
      if (item.opacity <= 0.01) continue;
      const denom = Math.max(1, D - R * Math.cos(item.thetaRad));
      const scale = (D - R) / denom;
      const projLeftPx = (projectXNorm(item.thetaRad - thetaF, R, D, f, lastCssW) - 0.5) * lastCssW;
      const projRightPx = (projectXNorm(item.thetaRad + thetaF, R, D, f, lastCssW) - 0.5) * lastCssW;
      const projWidth = Math.max(12, projRightPx - projLeftPx);
      const sx = (projLeftPx + projRightPx) * 0.5;
      const shadowW = projWidth * 0.92;
      const shadowH = cardH * 0.11 * scale;
      const shadowY = centerYOffset - (cardH * 0.515 * scale) - shadowH * 0.35;
      gl.uniform2f(shadowUniforms.uCenter, sx, shadowY);
      gl.uniform2f(shadowUniforms.uSize, shadowW, shadowH);
      gl.uniform1f(shadowUniforms.uOpacity, item.opacity);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // Pass 2: Curved cylinder cards
    gl.useProgram(cardProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, stripBuffer);
    gl.enableVertexAttribArray(aLocal);
    gl.vertexAttribPointer(aLocal, 2, gl.FLOAT, false, 0, 0);

    gl.uniform2f(cardUniforms.uViewport, lastCssW, lastCssH);
    gl.uniform1f(cardUniforms.uR, R);
    gl.uniform1f(cardUniforms.uD, D);
    gl.uniform1f(cardUniforms.uF, f);
    gl.uniform1f(cardUniforms.uCardH, cardH);
    gl.uniform1f(cardUniforms.uThetaF, thetaF);
    gl.uniform1f(cardUniforms.uCenterYOffset, centerYOffset);
    gl.uniform2f(cardUniforms.uCardSize, cardW, cardH);
    gl.uniform1f(cardUniforms.uCornerRadius, cornerRadius);
    gl.uniform1f(cardUniforms.uPitch, pitch);

    for (const item of order) {
      if (item.opacity <= 0.002) continue;
      const { i, thetaRad, card, opacity } = item;
      const scrimAlpha = Math.max(0.56, Math.min(0.84, 0.42 + card.luminance * 0.44));
      const texRec = textures[i];

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texRec.tex);
      gl.uniform1i(cardUniforms.uTex, 0);
      gl.uniform1f(cardUniforms.uCardTheta, thetaRad);
      gl.uniform2f(cardUniforms.uTexSize, texRec.w, texRec.h);
      gl.uniform1f(cardUniforms.uScrimAlpha, scrimAlpha);
      gl.uniform1f(cardUniforms.uCardOpacity, opacity);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2);
    }
  };

  const renderer: CylinderRenderer = {
    render,
    getProjectedRects,
    hitTest,
    dispose() {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      for (const t of textures) gl.deleteTexture(t.tex);
      gl.deleteTexture(shadowTex);
      gl.deleteBuffer(stripBuffer);
      gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(cardProgram);
      gl.deleteProgram(shadowProgram);
    },
  };

  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
    (window as unknown as Record<string, unknown>).__projectsRing = {
      getProjectedRects,
    };
  }

  return renderer;
}
