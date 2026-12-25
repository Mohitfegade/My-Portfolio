/**
 * Raw WebGL full-screen triangle shaders for the water-ripple preloader handoff.
 * Compatible with WebGL 1 and WebGL 2.
 */

export const WATER_VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const WATER_FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSrc;
uniform float uT;
uniform vec2 uRes;
uniform vec2 uCoverScale;
uniform vec2 uCoverOffset;
uniform vec2 uCenter;
uniform float uAmp;
uniform float uFreq;
uniform float uWidth;
uniform float uDecay;
uniform float uGlow;
uniform float uWobble;

void main() {
  // Convert WebGL bottom-left UV to top-left screen UV so uCenter and textures match DOM layout.
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uRes.x / max(uRes.y, 1.0);

  vec2 p = (uv - uCenter) * vec2(aspect, 1.0);
  float d = length(p);
  float angle = atan(p.y, p.x);

  // Compute farthest viewport corner distance so the ripple always clears the entire screen.
  float dx = max(uCenter.x, 1.0 - uCenter.x) * aspect;
  float dy = max(uCenter.y, 1.0 - uCenter.y);
  float maxDist = sqrt(dx * dx + dy * dy);

  float R = uT * (maxDist + 2.0 * uWidth);
  float organic = uWobble * (sin(angle * 7.0 + uT * 6.0) + 0.5 * sin(angle * 13.0 - uT * 9.0));
  float front = d - R + organic;

  float alphaMask = smoothstep(-uWidth * 0.5, uWidth * 0.5, front);
  float alpha = alphaMask * (1.0 - smoothstep(0.92, 1.0, uT));

  // Fast exit for pixels already fully cleared inside the expanding water front.
  if (alpha <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float env = exp(-abs(front) * uDecay);
  float phase = front * uFreq - uT * 14.0;
  float wave = sin(phase) * env * uAmp * (1.0 - 0.6 * uT);
  float dWave = cos(phase);

  // Subtle surface swell before the leading front arrives.
  float swell = sin(d * 22.0 - uT * 8.0) * 0.002 * (1.0 - alphaMask);

  vec2 dir = d > 0.0001 ? (p / d) : vec2(0.0, 0.0);
  vec2 disp = dir * (wave + swell);
  disp.x /= aspect;

  vec2 coverUv = uv * uCoverScale + uCoverOffset;
  vec2 chroma = dir * (wave * 0.5);
  chroma.x /= aspect;

  vec2 uvR = clamp(coverUv + disp + chroma, 0.0, 1.0);
  vec2 uvG = clamp(coverUv + disp, 0.0, 1.0);
  vec2 uvB = clamp(coverUv + disp - chroma, 0.0, 1.0);

  vec3 col = vec3(
    texture2D(uSrc, uvR).r,
    texture2D(uSrc, uvG).g,
    texture2D(uSrc, uvB).b
  );

  // Leading-edge caustic shimmer like light catching a ripple crest.
  float glowEnv = exp(-abs(front) * (uDecay * 0.72));
  float caustic = uGlow * pow(max(dWave, 0.0), 2.0) * glowEnv * (1.0 - 0.45 * uT);
  col = min(col + vec3(caustic), vec3(1.0));

  // Premultiplied alpha output.
  gl_FragColor = vec4(col * alpha, alpha);
}
`;
