/**
 * Raw WebGL1 GLSL shaders for the hero portrait plane.
 *
 * Supports optional `uPortraitRect` (`x, y, w, h` in 0..1 viewport coords)
 * and defaults to full-canvas sampling when `z` or `w` <= 0. Expects portrait
 * texture upload with `UNPACK_FLIP_Y_WEBGL = true` (bottom-left UV origin).
 */

export const PORTRAIT_VERTEX_SHADER = /* glsl */ `
precision highp float;

attribute vec2 aPosition;
uniform vec4 uPortraitRect;

varying vec2 vUv;

void main() {
  vec2 unit = aPosition * 0.5 + 0.5;
  vec4 rect = vec4(0.0, 0.0, 1.0, 1.0);
  if (uPortraitRect.z > 0.0 && uPortraitRect.w > 0.0) {
    rect = uPortraitRect;
  }

  vec2 viewPos = rect.xy + unit * rect.zw;
  vUv = unit;
  gl_Position = vec4(viewPos * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const PORTRAIT_FRAGMENT_SHADER = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform float uProgress;
uniform float uVelocity;
uniform vec2 uResolution;
uniform float uQuality;
uniform vec3 uBg;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform sampler2D uTex;

varying vec2 vUv;

void main() {
  float prog = clamp(uProgress, 0.0, 1.0);
  float vel = clamp(uVelocity, -1.0, 1.0);
  float absVel = abs(vel);

  // Velocity-driven vertical wave displacement (amplitude 0.012 * |uVelocity|).
  float wave = sin(vUv.y * 16.0 - uTime * 3.2 + vUv.x * 4.0) * (0.012 * absVel);
  vec2 displacedUv = clamp(vUv + vec2(wave * 0.35, wave), 0.0, 1.0);

  // RGB split along the vertical scroll axis (0.012 * uVelocity).
  vec2 rgbOffset = vec2(0.0, 0.012 * vel);
  vec4 texC = texture2D(uTex, displacedUv);
  vec4 texR = texture2D(uTex, clamp(displacedUv + rgbOffset, 0.0, 1.0));
  vec4 texB = texture2D(uTex, clamp(displacedUv - rgbOffset, 0.0, 1.0));

  vec3 color = vec3(texR.r, texC.g, texB.b);
  float alpha = mix(texC.a, max(texC.a, 0.5 * (texR.a + texB.a)), smoothstep(0.05, 0.4, absVel));

  // Subtle halftone dot threshold overlay when |uVelocity| > 0.6.
  float halftoneStrength = smoothstep(0.6, 0.95, absVel);
  if (halftoneStrength > 0.001) {
    float cellSize = 6.0;
    vec2 p = gl_FragCoord.xy;
    vec2 rotP = vec2(p.x * 0.7071 - p.y * 0.7071, p.x * 0.7071 + p.y * 0.7071);
    vec2 cell = fract(rotP / cellSize) - 0.5;
    float dist = length(cell);

    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    float radius = (1.0 - luma) * 0.48;
    float aa = uQuality >= 1.5 ? 0.05 : 0.08;
    float dotMask = 1.0 - smoothstep(radius - aa, radius + aa, dist);

    vec3 dotTint = mix(uInk, mix(uAccent, uBg, 0.12), 0.2);
    vec3 halftoned = mix(color, dotTint, dotMask * 0.35);
    color = mix(color, halftoned, halftoneStrength * 0.45);
  }

  // Smooth alpha fade near hero bottom at high scroll progress.
  vec2 res = max(uResolution, vec2(1.0));
  float screenY = gl_FragCoord.y / res.y;
  float bottomFade = smoothstep(0.0, 0.18 + 0.32 * prog, screenY);
  float progressFade = smoothstep(1.0, 0.72, prog);
  alpha *= mix(1.0, bottomFade, smoothstep(0.35, 0.85, prog)) * progressFade;

  gl_FragColor = vec4(color, alpha);
}
`;
