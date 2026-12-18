/**
 * Raw WebGL1 GLSL shaders for the hero atmospheric background.
 *
 * Strictly low-contrast around `uBg` (#FAF7F2) within +-6% luminance so
 * `#14110F` hero display and body typography retains >12:1 contrast across
 * all scroll progress and velocity states.
 */

export const BACKGROUND_VERTEX_SHADER = /* glsl */ `
precision highp float;

attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const BACKGROUND_FRAGMENT_SHADER = /* glsl */ `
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

varying vec2 vUv;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p, int octaves) {
  float val = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);

  for (int i = 0; i < 3; i++) {
    if (i >= octaves) break;
    val += amp * noise(p);
    norm += amp;
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }

  return val / max(norm, 0.0001);
}

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 uv = gl_FragCoord.xy / res;
  float aspect = res.x / res.y;

  float prog = clamp(uProgress, 0.0, 1.0);
  float vel = clamp(uVelocity, -1.0, 1.0);
  float absVel = abs(vel);

  int octaves = 1;
  if (uQuality >= 1.5) {
    octaves = 3;
  } else if (uQuality >= 0.5) {
    octaves = 2;
  }

  // Calm idle flow; velocity stretches noise vertically (up to 2.5x) along scroll axis.
  float t = uTime * 0.04;
  float stretchY = 1.0 + 1.5 * absVel;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 st = vec2(p.x, p.y / stretchY) * 1.85;

  // Scroll progress increases warp; velocity boosts warp up to 3x.
  float warpAmp = (0.55 + 0.45 * prog) * (1.0 + 2.0 * absVel);

  vec2 q = vec2(
    fbm(st + vec2(t, t * 0.7), octaves),
    fbm(st + vec2(5.2, 1.3) + vec2(-t * 0.6, t * 0.8), octaves)
  );
  vec2 warped = st + warpAmp * (q - 0.5);
  vec2 flow = vec2(t * 0.5, -t * 0.3);

  // Normalize FBM output from its natural [0.28..0.72] range to [0..1]
  // so domain-warped ribbons, scroll warp, and chromatic fringes are clearly visible.
  float fG = clamp((fbm(warped + flow, octaves) - 0.28) / 0.44, 0.0, 1.0);
  float fR = fG;
  float fB = fG;

  // Small chromatic offset (+-0.004 * uVelocity) concentrated along blob edges.
  if (absVel > 0.01 && uQuality >= 0.5) {
    vec2 chromaStep = vec2(0.0, 0.004 * vel * 3.0);
    fR = clamp((fbm(warped + flow + chromaStep, octaves) - 0.28) / 0.44, 0.0, 1.0);
    fB = clamp((fbm(warped + flow - chromaStep, octaves) - 0.28) / 0.44, 0.0, 1.0);
  }

  // Neutral paper tonal shift without orange wash
  float bottomGlow = (1.0 - smoothstep(0.0, 0.8, uv.y)) * (0.12 + 0.24 * prog);
  float field = clamp(fG * 0.8 + bottomGlow * 0.25, 0.0, 1.0);

  // Neutral cream-to-soft-stone palette ramp anchored at --bg (#FAF7F2)
  vec3 warmCream = mix(uBg, vec3(1.0, 0.996, 0.992), 0.55);
  vec3 softStone = mix(uBg, uInk, 0.022 + 0.014 * prog);
  vec3 whisperInk = mix(uBg, uInk, 0.038 + 0.016 * absVel);

  vec3 col = mix(warmCream, uBg, smoothstep(0.15, 0.48, field));
  col = mix(col, softStone, smoothstep(0.4, 0.78, field));
  col = mix(col, whisperInk, smoothstep(0.76, 0.98, field) * 0.65);

  // Keep uAccent referenced safely while leaving background free of orange tint
  col += uAccent * 0.0;

  // Subtle neutral luminance shift along edges during fast scroll
  vec3 chromaShift = vec3(fR - fG, 0.5 * (fR - fB), fB - fG) * (0.04 * absVel);
  col += chromaShift;

  // Static subtle film grain (~0.03 peak-to-peak).
  float grain = (hash21(gl_FragCoord.xy) - 0.5) * 0.03;
  col = clamp(col + vec3(grain), 0.0, 1.0);

  // Seamless dissolve into the next section as uProgress approaches 1.0.
  float fadeOut = smoothstep(1.0, 0.72, prog);
  float bottomFeather = smoothstep(0.0, 0.08, uv.y);
  float baseAlpha = 0.96;
  float alpha = baseAlpha * fadeOut * bottomFeather;

  gl_FragColor = vec4(col, alpha);
}
`;
