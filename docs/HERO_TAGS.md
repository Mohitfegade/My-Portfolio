# Hero Free-Space Tags Effect (Two-Line Readable Patch)

Interactive canvas effect in the Hero section that emits compact, crisp two-line `"FULL-STACK"` / `"DEVELOPER"` tags (plus occasional plain confetti rectangles) when moving across **free space** inside `#home`.

## Tuning (`lib/hero-tags/config.ts`)
- `TAG_LINES`: `[["FULL-STACK", "DEVELOPER"]]` (array of multi-line tags; `TAG_TEXTS` kept deprecated).
- `TAG_FONT_PX`: `10.5` at `1920px` width, scaled by `SIZE_SCALE = clamp(viewportWidth / 1920, 0.85, 1.1)` with minimum `9.5px`.
- `TAG_PAD`: `[10, 6]`, `TAG_LINE_HEIGHT`: `1.15`, `TAG_RADIUS`: `5`, center-aligned uppercase mono 600 with `0.04em` letter-spacing.
- `PHASES`:
  - `POP_MS`: `120` (scale `0.6 → 1.08 → 1.0`)
  - `READ_HOLD_MS`: `1000` (gravity × `0.08`, drag `2.2`, gentle ±6° tilt + ±2° wobble, zero spin)
  - `RELEASE_MS`: `450` (smoothstep ramp from hold gravity/drag to fall gravity/drag and target spin)
  - `FADE_START_MS`: `1700` (full `1.0` opacity until then, then quadratic fade to `0` and scale to `0.9`)
- `LIFE_MS`: `[2700, 3100]` (confetti skips HOLD and lives `1100–1500 ms`).
- **Limits & calm pacing**:
  - `MAX_TAGS_ALIVE`: `12` (med `8`, low `5`)
  - `MAX_CONFETTI_ALIVE`: `14` (med `8`, low `0`)
  - `SPAWN_DIST`: `170` px, `SPAWN_MIN_INTERVAL_MS`: `150`, `SPAWN_MAX_PER_SEC`: `4`
  - `TAG_MIN_SPACING`: `72` px (skips spawning near any live POP/HOLD/RELEASE tag while keeping distance accumulated)
  - `SPAWN_NUDGE_MAX_PX`: `40` px (box-aware nudge away from solid mask pixels)
- **Bursts**:
  - `INTRO_BURST`: `4` tags once per session, staggered `260 ms`, `600 ms` after `preloader:done`.
  - `TOUCH_TAP_BURST`: `2` tags staggered `200 ms` on tap in free space without blocking scroll.

## Measuring Dwell Time
```bash
node scripts/measure-hero-tags.mjs
```
Uses Playwright to sweep free space at `1920×1080`, polls `window.__heroTagsDebug.snapshot()` (dev-only) every frame, and reports legible dwell (`alpha >= 0.95 && |rotationDeg| <= 10`), total life, max simultaneous tags, and rendered tag box dimensions.

## Dev Lab
Visit `/dev/hero-tags-lab` in dev mode (`notFound()` in production) for the phase timeline, `SIZE_SCALE` / `READ_HOLD_MS` / `Max Tags` sliders, green/red free-space mask, and live FPS/alive readout.
