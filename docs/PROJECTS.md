# Projects — 3D Cylinder Carousel & Detail Pages

## Data & Routes
- Source of truth: `data/projects.ts` (`projectEntries: Project[]`)
- Public routes: `/projects/precious`, `/projects/gst-saathi`, `/projects/snake-game` (`app/projects/[slug]/page.tsx`)
- Unknown or TODO projects return `notFound()`.
- All fields marked `"TODO"` are omitted in production (never rendered as empty boxes or placeholder labels).

## Screenshot Capture & Cover Pipeline
```bash
npm run capture:projects
npm run prepare:covers
```
- **Note**: Current images in `public/projects/<slug>/` are automated **landing-page captures** from the live URLs (`1600×830`). Replace `cover-src.png` and `gallery/*.png` with real in-app screenshots or mockups whenever available, then re-run `npm run prepare:covers`.
- `scripts/prepare-project-covers.mjs` produces:
  - `cover.webp` (`1280×663`, `1.93:1`, `<= 140 KB`)
  - `cover-blur.webp` (`640px`, gaussian blur sigma `20`, `<= 25 KB`)
  - `meta.json` (`{ luminance, dominantColor, width, height }` used to scale the card's bottom scrim for `>= 4.5:1` text contrast)
  - Optimized `gallery/*.webp` (`<= 1600px` wide)

## 3D Cylinder Constants (`lib/projects/ringMath.ts`)
- `RING_PERSPECTIVE = 1600`
- `RING_RADIUS_FACTOR_DESKTOP = 0.82` (tablet `0.7`)
- `RING_BILLBOARD = 0.65`
- `RING_DIM_MAX = 0.45`
- Snaps cleanly to multiples of `120°` with GSAP `power3.out`.
- Mobile (`< 640px`): horizontal scroll-snap row (no 3D).
- Reduced motion: static responsive grid.

## Dev Lab
Visit `/dev/projects-lab` in dev mode (`notFound()` in production) to tune `RADIUS_FACTOR`, `BILLBOARD`, `DIM_MAX`, `PERSPECTIVE`, reduced motion, and overlay transitions.
