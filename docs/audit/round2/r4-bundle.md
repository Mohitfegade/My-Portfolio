# R4 — JavaScript Payload & Config Audit (Round 2)

> Generated from existing `.next/static/chunks/` (48 `.js` chunks) and `.next/server/app/index.html` without rebuilding.
> Sizes measured with Node.js `zlib.gzipSync(buf, { level: 9 })`.

## 1. `next.config.ts` Change Applied

Added `experimental.optimizePackageImports` while preserving all existing options (`devIndicators: false`, `poweredByHeader: false`, `reactStrictMode: true`, `compress: true`, `headers`, `images`, and `withBundleAnalyzer`):

```ts
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
```

---

## 2. Aggregate JS Payload Summary

| Scope | Chunk Count | Raw Size | Gzip Size (level 9) |
| --- | ---: | ---: | ---: |
| All `.next/static/chunks/*.js` | 48 | 1,931,227 B (1,886.0 KB) | 629,390 B (614.6 KB) |
| Initial `/` (`index.html` referenced) | 29 | 1,514,093 B (1,478.6 KB) | 489,146 B (477.7 KB) |

---

## 3. Top 15 Largest `.js` Chunks (Sorted by Gzip Size)

| # | Chunk File | Raw (B) | Raw (KB) | Gzip (B) | Gzip (KB) | On `/`? | Detected Content Signatures |
| ---: | --- | ---: | ---: | ---: | ---: | :---: | --- |
| 1 | `1xjxc2fgo7fd3.js` | 234,545 | 229.0 | 73,574 | 71.8 | Yes | `react-dom`, `next-runtime`, polyfill |
| 2 | `1z6u4yw254vkc.js` | 152,928 | 149.3 | 53,975 | 52.7 | Yes | `framer-motion` (`AnimatePresence`, `MotionConfig`, `useScroll`, `projectionId`) |
| 3 | `2tgpdtu_4-emo.js` | 161,227 | 157.4 | 45,076 | 44.0 | Yes | `react-dom`, `next-runtime`, polyfill |
| 4 | `0cz1d0mv5g_q7.js` | 112,594 | 110.0 | 39,520 | 38.6 | Yes | Polyfills / core runtime |
| 5 | `1eufv9l7mqp0a.js` | 107,243 | 104.7 | 33,127 | 32.4 | Yes | Foreground hero shader (`data-hero-foreground-shader`), modal/story viewer code |
| 6 | `0xvzzc4yru6vx.js` | 71,382 | 69.7 | 27,646 | 27.0 | Yes | `gsap` core |
| 7 | `0-9r_x_2mywru.js` | 74,037 | 72.3 | 20,360 | 19.9 | Yes | Hero shader (`data-hero-shader`), mobile menu overlay, `LoadableComponent` |
| 8 | `2llflw39ytnt9.js` | 62,095 | 60.6 | 18,776 | 18.3 | Yes | `FlipBook` |
| 9 | `2afey7ecf0d_m.js` | 57,731 | 56.4 | 17,895 | 17.5 | Yes | `lucide-react` |
| 10 | `2lajk1ngbstpq.js` | 43,527 | 42.5 | 17,601 | 17.2 | Yes | `gsap` (`ScrollTrigger`) |
| 11 | `0zd061vec6gbt.js` | 64,765 | 63.2 | 17,249 | 16.8 | No | Story viewer / modal (secondary route or lazy chunk) |
| 12 | `23j7j1j_dxd5s.js` | 48,051 | 46.9 | 16,898 | 16.5 | Yes | `SkillsSection` |
| 13 | `0x7n6y1c97ony.js` | 45,904 | 44.8 | 14,981 | 14.6 | No | `lucide-react`, WebGL/shader (secondary/dev route) |
| 14 | `3tt3nk2xsuhe3.js` | 39,350 | 38.4 | 14,326 | 14.0 | Yes | `next-runtime`, `lucide-react`, modal |
| 15 | `10e5vai-o2h7c.js` | 48,418 | 47.3 | 13,696 | 13.4 | Yes | App/component module chunk |

---

## 4. `gsap`, `ScrollTrigger`, `Flip`, and `framer-motion` Import Audit

### GSAP & ScrollTrigger (no `gsap/Flip` imports found)
- `lib/gsap/core.ts`: imports `gsap` + `@gsap/react` (`useGSAP`). Used by `app/dev/hero-shader-lab/HeroShaderLabClient.tsx`.
- `lib/gsap/register.ts`: imports `gsap` + `gsap/ScrollTrigger` + `@gsap/react` and eagerly registers `ScrollTrigger` globally.
- Consumers of `@/lib/gsap/register` (all pull `ScrollTrigger` even when they only need `gsap`):
  - `components/projects/CylinderRing.tsx` — imports `{ gsap }` only
  - `components/projects/ProjectOverlay.tsx` — imports `{ gsap }` only
  - `components/projects/useRingGestures.ts` — imports `{ gsap }` only
  - `lib/preloader/fallbackReveal.ts` — imports `{ gsap }` only
  - `components/hero/HeroShaderCanvas.tsx` — imports `{ ScrollTrigger }`
  - `lib/hero-shader/foregroundDriver.ts` — imports `{ gsap, ScrollTrigger }`
  - `lib/hero-shader/scrollDriver.ts` — imports `{ gsap, ScrollTrigger }`

### `Flip`
- No `gsap/Flip` imports exist anywhere in `components/`, `lib/`, or `app/`.
- `components/activity/FlipStage.tsx` and `components/book/FlipBook.tsx` are custom React/CSS components (not GSAP `Flip`).

### `framer-motion`
- Full `motion` / `AnimatePresence` runtime is loaded on `/` (`1z6u4yw254vkc.js`, **52.7 KB gzip**):
  - **Above-the-fold / Hero & persistent UI**: `HeroDecor.tsx`, `HeroHeadline.tsx`, `HeroPortrait.tsx`, `CursorSpotlight.tsx`, `ContactModal.tsx`, `VacuumBubble.tsx`.
  - **Below-the-fold sections**: `SkillsControls.tsx`, `SkillTile.tsx`, `SkillTooltip.tsx`, `BurstLayer.tsx`, `PhotoCard.tsx`, `JourneySection.tsx`, `JourneyStage.tsx`, `JourneyStatic.tsx`, `JourneyTrack.tsx`, `JourneyPanel.tsx`, `BigNumeral.tsx`, `CapsuleLabel.tsx`, `ChapterDots.tsx`, `ChapterSlide.tsx`, `ChapterText.tsx`, `FooterTop.tsx`, `WordmarkLetter.tsx`.
  - **Story modals/viewers**: `Lightbox.tsx` (imports `AnimatePresence`, `motion`, `useReducedMotion`).
- **Lightweight `useReducedMotion`-only imports** (pull from `framer-motion` even though they do not render `<motion.*>`):
  - `components/activity/FlipStage.tsx`
  - `components/ActivityRing.tsx`
  - `components/story/StoryViewer.tsx`
  - `components/FooterBottom.tsx`
  - `components/FooterColumns.tsx`
  - `components/FooterWordmark.tsx`
  - `components/GithubStats.tsx`
  - `app/dev/burst/page.tsx`
- **Type-only imports** (zero runtime cost): `lib/footerMotion.ts`, `lib/motion.ts`, `lib/sectionMotion.ts`, `lib/skillsMotion.ts`, `lib/workMotion.ts`.

### Existing `next/dynamic` Boundaries
Already code-split:
- `components/hero/HeroShader.tsx` → `HeroShaderCanvas`
- `components/hero/HeroTagsMount.tsx` → `HeroTags`
- `components/HeroHeadline.tsx` → `HeroForegroundCanvas`
- `components/projects/ProjectsClient.tsx` → `ProjectOverlay`
- `components/preloader/Preloader.tsx` → dynamic `import()` for reduced-motion fade, water transition, and CSS radial reveal
- `app/page.tsx` → `SkillsSection`, `JourneySection`, `Footer`

---

## 5. Specific Code-Splitting & Payload Recommendations

1. **Split `gsap` core from `ScrollTrigger` (~17.2 KB gzip saved for non-scroll routes/chunks):**
   Switch `CylinderRing.tsx`, `ProjectOverlay.tsx`, `useRingGestures.ts`, and `lib/preloader/fallbackReveal.ts` from `@/lib/gsap/register` to `@/lib/gsap/core` since none of them use `ScrollTrigger`.
2. **Wrap app or motion subtrees in `<LazyMotion features={domAnimation}>` and use `m.*`:**
   `1z6u4yw254vkc.js` is **52.7 KB gzip** on `/`. Switching from `motion` to `LazyMotion` (`domAnimation` features, or dynamically loading `domMax` only where `layoutId` in `SkillsControls.tsx` is needed) can cut the initial `framer-motion` footprint significantly.
3. **Replace `useReducedMotion` from `framer-motion` in non-motion components:**
   `FlipStage`, `ActivityRing`, `StoryViewer`, `FooterBottom`, `FooterColumns`, `FooterWordmark`, and `GithubStats` can read `window.matchMedia("(prefers-reduced-motion: reduce)")` via a tiny shared hook (~0.3 KB) instead of importing `framer-motion`.
4. **Dynamically import below-the-fold heavy sections on `/`:**
   `FlipBook` (`2llflw39ytnt9.js`, **18.3 KB gzip**) is currently included in `/` initial JS chunks. Consider `next/dynamic` for `StorySection` / `FlipBook` and `ActivitySection` (mirroring what `app/page.tsx` already does for `SkillsSection`, `JourneySection`, and `Footer`).
5. **Lazy-load `ContactModal`, `Lightbox`, and `StoryViewer`:**
   Each is modal/interaction-only and imports `framer-motion` (`AnimatePresence` / `motion`) and `lucide-react` icons; gating them with `next/dynamic(..., { ssr: false })` upon first open keeps them off the initial `/` bundle.
6. **Re-measure after rebuild:**
   Run `ANALYZE=true npm run build` after all Round 2 agents finish to verify the impact of `experimental.optimizePackageImports: ["lucide-react", "framer-motion"]` on `2afey7ecf0d_m.js` (`lucide-react`, 17.5 KB gzip) and `1z6u4yw254vkc.js` (`framer-motion`, 52.7 KB gzip).
