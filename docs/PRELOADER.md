# Preloader — Trimmed Video & Water Transition

## Assets (`public/preloader/`)
Generated from a single source video via:

```bash
node scripts/optimize-preloader.mjs public/preloderPortfolio.mp4 --last 4.8
```

Outputs:
- `preloader.mp4` (H.264, max 1280px wide, 30 fps, no audio, `+faststart`, `<= 2 MB`)
- `preloader.webm` (VP9, max 1280px wide, 30 fps, no audio)
- `preloader-first.webp` (`<= 80 KB`, used as `<video poster>` and first-paint background)
- `preloader-last.webp` (`<= 80 KB`, used as fallback still for reduced motion / saveData / slow network / autoplay block / video error / unreadable video texture)
- `meta.json` (`{ bg, width, height, durationSec }`, sampled from corners of `preloader-last.webp`)

## Water Transition
- **Shader & class**: `lib/preloader/water/shaders.ts`, `lib/preloader/water/gl.ts`, `lib/preloader/water/WaterTransition.ts`
- **Tuning constants**: `lib/preloader/config.ts`
  - `VIDEO_MAX_MS`: `4800`
  - `RIPPLE_MS`: `1100`
  - `RIPPLE_START_BEFORE_END_MS`: `150`
  - `RIPPLE_CENTER`: `[0.5, 0.52]`
  - `RIPPLE_AMPLITUDE`: `0.018`
  - `RIPPLE_FREQ`: `55`
  - `RIPPLE_WIDTH`: `0.12`
  - `RIPPLE_DECAY`: `7.0`
  - `RIPPLE_GLOW`: `0.35`
  - `RIPPLE_EDGE_WOBBLE`: `0.012`
  - `MATCH_ASPECT_TOLERANCE`: `0.12`
  - `MISMATCH_WIDTH`: `0.22`
  - `TOTAL_CAP_MS`: `6200`
- **Alignment**: Both `<video>` (`object-fit: cover; object-position: center`) and the WebGL fragment shader use `coverTransform()` from `lib/preloader/coverMath.ts`.
- **Non-16:9 screens**: When viewport aspect ratio differs from the video by more than `MATCH_ASPECT_TOLERANCE` (`0.12`), the shader automatically widens the leading front to `MISMATCH_WIDTH` (`0.22`) so any subtle crop differences dissolve softly without ghosting.
- **Dev lab**: Visit `/dev/preloader-lab` in dev mode (`notFound()` in production) to scrub `uT`, click to reposition the ripple center, tune shader uniforms live, test fallback previews, or replay the full preloader.

## Swapping the Video Later
1. Replace `public/preloderPortfolio.mp4` (or pass a different path).
2. Run `node scripts/optimize-preloader.mjs <path> --last 4.8` (or `--from <sec> --duration <sec>`).
3. Commit the regenerated files under `public/preloader/`.
