/**
 * Raw WebGL1 GLSL shaders for Hero foreground elements:
 * - uKind < 0.5 : Headline text texture ("BUILD YOUR / LEGACY")
 * - uKind >= 0.5: Portrait texture ("Mohit's illustrated portrait")
 *
 * Designed for premultiplied-alpha canvas compositing (`vec4(color * alpha, alpha)`),
 * eliminating edge halos on dark/orange letterforms and semi-transparent portrait cutouts.
 */

export const FOREGROUND_VERTEX_SHADER = /* glsl */ `
precision highp float;

attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const FOREGROUND_FRAGMENT_SHADER = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform float uProgress;
uniform float uVelocity;
uniform float uHover;
uniform vec2 uPointer;
uniform float uKind;
uniform vec4 uTexRect;
uniform vec2 uResolution;
uniform float uQuality;
uniform vec3 uBg;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform sampler2D uTex;

varying vec2 vUv;

vec4 sampleClamped(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec4(0.0);
  }
  return texture2D(uTex, uv);
}

void main() {
  vec4 rect = vec4(0.0, 0.0, 1.0, 1.0);
  if (uTexRect.z > 0.001 && uTexRect.w > 0.001) {
    rect = uTexRect;
  }

  vec2 texUv = (vUv - rect.xy) / rect.zw;

  // Allow small bleed margin for kinetic displacement and chromatic aberration
  if (texUv.x < -0.12 || texUv.x > 1.12 || texUv.y < -0.12 || texUv.y > 1.12) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float prog = clamp(uProgress, 0.0, 1.0);
  float vel = clamp(uVelocity, -1.0, 1.0);
  float absVel = abs(vel);
  float hover = clamp(uHover, 0.0, 1.0);
  float isPortrait = step(0.5, uKind);
  float aspect = rect.z * max(uResolution.x, 1.0) / max(rect.w * max(uResolution.y, 1.0), 1.0);

  // Pointer distance in aspect-corrected texture UV space
  vec2 delta = (texUv - uPointer) * vec2(aspect, 1.0);
  float dist = length(delta);
  vec2 dir = dist > 0.0005 ? delta / dist : vec2(0.0);

  // Pin the bottom shirt edge on portraits so the rim filter never exposes a bottom gap
  float bottomPin = mix(1.0, smoothstep(0.0, 0.05, texUv.y), isPortrait);

  // Interactive cursor silk ripple (subtle)
  float cursorRipple =
    exp(-dist * mix(4.8, 5.6, isPortrait)) *
    sin(dist * mix(22.0, 24.0, isPortrait) - uTime * 5.0) *
    mix(0.0045, 0.0055, isPortrait) *
    hover *
    bottomPin;

  // Light idle harmonic breathe + restrained scroll kinetic warp
  float idleAmp = mix(0.00045, 0.0006, isPortrait) * bottomPin;
  float idleWaveX = sin(texUv.y * 8.0 + uTime * 1.35) * idleAmp;
  float idleWaveY = cos(texUv.x * 6.5 - uTime * 1.1) * (idleAmp * 0.75);

  float scrollFreq = mix(11.0, 16.0, isPortrait);
  float scrollAmp = (mix(0.008, 0.0075, isPortrait) * absVel + 0.002 * prog) * bottomPin;
  float scrollWave = sin(texUv.y * scrollFreq - uTime * 3.6 + texUv.x * 4.2) * scrollAmp;
  float shearX = (1.0 - isPortrait) * vel * (texUv.y - 0.5) * 0.008;

  vec2 uvG = texUv +
    vec2(idleWaveX + scrollWave * 0.45 + shearX, idleWaveY + scrollWave) +
    dir * cursorRipple;

  // Gentle scroll + hover RGB chromatic split
  vec2 rgbOffset =
    (vec2(vel * 0.0018, 0.0065 * vel) +
      dir * (0.0018 * hover * exp(-dist * 4.5))) *
    bottomPin;

  vec4 texC = sampleClamped(uvG);
  vec4 texR = sampleClamped(uvG + rgbOffset);
  vec4 texB = sampleClamped(uvG - rgbOffset);

  // Composite color cleanly using neighboring non-empty sample to avoid dark outlines
  vec3 col = vec3(
    texR.a > 0.02 ? texR.r : texC.r,
    texC.g,
    texB.a > 0.02 ? texB.b : texC.b
  );

  float fringeAlpha = max(texC.a, 0.4 * (texR.a + texB.a));
  float alpha = mix(texC.a, fringeAlpha, smoothstep(0.05, 0.4, absVel + hover * 0.3));

  if (alpha < 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  if (isPortrait < 0.5) {
    // Restrained diagonal shimmer across BUILD YOUR / LEGACY
    float sweepPos = fract(uTime * 0.12);
    float bandCoord = texUv.x * 0.65 + (1.0 - texUv.y) * 0.35;
    float sheen = exp(-pow((bandCoord - sweepPos) * 8.0, 2.0)) * 0.1;
    float cursorGlow = exp(-dist * 4.5) * hover * 0.14;
    float luma = dot(col, vec3(0.299, 0.587, 0.114));

    vec3 inkHighlight = mix(col, uAccent, clamp(sheen + cursorGlow + prog * 0.09, 0.0, 0.22));
    vec3 accentHighlight = mix(col, mix(uBg, vec3(1.0, 0.9, 0.68), 0.65), clamp(sheen * 1.1 + cursorGlow, 0.0, 0.22));
    col = mix(inkHighlight, accentHighlight, smoothstep(0.18, 0.52, luma));
  } else {
    // Subtle interactive cursor warmth on portrait
    float cursorGlow = exp(-dist * 4.2) * hover * 0.035;
    col = mix(col, mix(col, uAccent, 0.3), cursorGlow);
  }

  // Light halftone dot texture during strong scroll velocity
  float halftoneStrength = smoothstep(0.38, 0.95, absVel);
  if (halftoneStrength > 0.001) {
    float cellSize = isPortrait < 0.5 ? 5.5 : 6.0;
    vec2 p = gl_FragCoord.xy;
    vec2 rotP = vec2(p.x * 0.7071 - p.y * 0.7071, p.x * 0.7071 + p.y * 0.7071);
    vec2 cell = fract(rotP / cellSize) - 0.5;
    float cellDist = length(cell);

    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    float radius = (1.0 - luma) * 0.46;
    float aa = uQuality >= 1.5 ? 0.05 : 0.08;
    float dotMask = 1.0 - smoothstep(radius - aa, radius + aa, cellDist);

    vec3 dotTint = mix(uInk, mix(uAccent, uBg, 0.15), 0.25);
    vec3 halftoned = mix(col, dotTint, dotMask * 0.24);
    col = mix(col, halftoned, halftoneStrength * mix(0.16, 0.24, isPortrait));
  }

  // Smooth dissolve near hero exit
  float progressFade = smoothstep(1.0, 0.78, prog);
  alpha *= progressFade;

  // Premultiplied alpha output
  gl_FragColor = vec4(col * alpha, alpha);
}
`;
