# Round 3 — W2: Hero Without Pop-In

**Owner:** W2
**Files edited:** `components/HeroPortrait.tsx`, `components/Hero.tsx`, `docs/audit/round3/w2-hero-calm.md`

## LQIP Generation

- Source: `public/portrait.png` (`1680×1344`, `hasAlpha: true`, `943,299` bytes)
- Transform: `sharp('public/portrait.png').resize(20).webp({ quality: 30 }).toBuffer({ resolveWithObject: true })`
- Output dimensions: `20×16` WebP (alpha preserved)
- Raw WebP byte length: **`316` bytes**
- Inline data URI length: **`447` chars** (`data:image/webp;base64,...`)

Other tested sizes for reference:

| Width | Quality | Raw WebP bytes |
| ---: | ---: | ---: |
| 12 | 30 | 226 |
| 16 | 25 | 284 |
| 16 | 35 | 298 |
| 20 | 25 | 312 |
| **20** | **30** | **316** |

## Changes Made

### `components/HeroPortrait.tsx`
- Embedded `PORTRAIT_BLUR_DATA_URL` (316 raw bytes WebP LQIP) and passed `placeholder={isSvg ? "empty" : "blur"}` + `blurDataURL={isSvg ? undefined : PORTRAIT_BLUR_DATA_URL}` on `<Image>` so the portrait slot is never empty on Slow 4G while `/portrait.png` streams in.
- Imported `markReady` from `@/lib/readiness` and added `imgRef`:
  - Calls `markReady("hero-image")` in `<Image onLoad>`.
  - Calls `markReady("hero-image")` in a `useEffect` (keyed on `currentSrc`) if `imgRef.current?.complete && imgRef.current.naturalWidth > 0`.
  - Calls `markReady("hero-image")` in `PortraitInlineFallback` on mount so readiness waiters never hang if all image candidates fail.
- Kept `preload`, `fetchPriority="high"`, and immediate `opacity: 1` (no hidden start blocking LCP).
- Added `data-intentional-motion="true"` to the portrait entrance (`data-hero-handoff="true"`), idle-float, and parallax `motion.div` wrappers.

### `components/Hero.tsx`
- Wrapped `<HeroShader />` and `<HeroTagsMount />` in fixed-bounds `pointer-events-none absolute inset-0` containers (no `z-index`, so no new stacking context is introduced) with `aria-hidden="true"` and `data-intentional-motion="true"`, ensuring zero layout shift when canvases mount.
- Added `data-intentional-motion="true"` to the existing `<HeroDecor />` wrapper (`pointer-events-none absolute inset-0 z-decor`).

## Verification

- `npx eslint components/Hero.tsx components/HeroPortrait.tsx` — **exit code 0**, 0 errors, 0 warnings.
- Checked `public/` and `app/page.tsx`: `public/portrait-dissolved.png` does not exist on disk, but `app/page.tsx` already guards with `fs.existsSync` and passes `portraitSrc="/portrait.png"`. (Already logged in `docs/audit/needs.md` for standalone callers.)

## Visual / Behavioral Notes

- No redesign, no visual layout change, and no stacking-context change (`HeroShader` and `HeroTagsMount` wrappers omit `z-index`).
- On Slow 4G before the full portrait finishes loading, visitors now see the soft alpha-preserving blurred portrait silhouette immediately instead of an empty cream box.
