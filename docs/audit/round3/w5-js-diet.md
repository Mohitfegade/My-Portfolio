# W5 — JavaScript Diet & Modern Browserslist (Round 3)

## 1. `.browserslistrc` Created

Added [`.browserslistrc`](../../../.browserslistrc) targeting modern evergreen browsers to drop unnecessary legacy ES transpilation and polyfills:

```browserslist
last 2 Chrome versions
last 2 Edge versions
last 2 Firefox versions
last 2 Safari versions
last 2 iOS versions
not dead
```

**Expected impact:** Next.js / SWC reads `.browserslistrc` during `next build` to narrow transpilation targets and omit legacy polyfills. Re-measure chunk `0cz1d0mv5g_q7.js` (38.6 KB gzip in Round 2 R4) and total initial JS after the next production build. (No source files were edited and no build was triggered by W5.)

---

## 2. Round 2 R4 Baseline (Initial `/` JS Payload)

From [`docs/audit/round2/r4-bundle.md`](../round2/r4-bundle.md) (`zlib.gzipSync(buf, { level: 9 })`):

| Scope | Chunks | Raw Size | Gzip Size |
| --- | ---: | ---: | ---: |
| All `.next/static/chunks/*.js` | 48 | 1,886.0 KB | 614.6 KB |
| Initial `/` (`index.html` referenced) | 29 | 1,478.6 KB | **477.7 KB** |

Largest initial `/` chunks contributing to the `477.7 KB` baseline:
- `1xjxc2fgo7fd3.js` — **71.8 KB** gzip (`react-dom`, `next-runtime`, polyfill)
- `1z6u4yw254vkc.js` — **52.7 KB** gzip (`framer-motion` runtime)
- `2tgpdtu_4-emo.js` — **44.0 KB** gzip (`react-dom`, `next-runtime`, polyfill)
- `0cz1d0mv5g_q7.js` — **38.6 KB** gzip (polyfills / core runtime)
- `1eufv9l7mqp0a.js` — **32.4 KB** gzip (hero foreground shader, modal/story viewer code)
- `0xvzzc4yru6vx.js` — **27.0 KB** gzip (`gsap` core)
- `0-9r_x_2mywru.js` — **19.9 KB** gzip (hero shader, mobile menu overlay, `LoadableComponent`)
- `2llflw39ytnt9.js` — **18.3 KB** gzip (`FlipBook`)
- `2afey7ecf0d_m.js` — **17.5 KB** gzip (`lucide-react`)
- `2lajk1ngbstpq.js` — **17.2 KB** gzip (`gsap/ScrollTrigger`)
- `23j7j1j_dxd5s.js` — **16.5 KB** gzip (`SkillsSection`)
- `3tt3nk2xsuhe3.js` — **14.0 KB** gzip (`next-runtime`, `lucide-react`, modal)
- `10e5vai-o2h7c.js` — **13.4 KB** gzip (app/component module chunk)

---

## 3. Complete `framer-motion` Import Inventory (44 files)

Scanned every `*.ts` / `*.tsx` file under `app/`, `components/`, `hooks/`, and `lib/` (44 total matches).

### Summary Counts

| Classification | Count | Notes |
| --- | ---: | --- |
| `simple (CSS/GSAP candidate)` — `useReducedMotion` only | 8 | Zero `<motion.*>` usage; replace with ~0.3 KB `matchMedia` hook |
| `simple (CSS/GSAP candidate)` — basic `motion` / `AnimatePresence` | 12 | Enter/exit/opacity/transform only; no spring, layout, or scroll hooks |
| `complex (spring/layout/scroll)` | 19 | Uses `useSpring`, `useScroll`, `useTransform`, `MotionValue`, `LayoutGroup`/`layoutId`/`layout`, or `useAnimationControls` |
| Type-only (`import type`) | 5 | Zero runtime cost |
| **Total** | **44** | |

### 3a. `simple (CSS/GSAP candidate)` — `useReducedMotion` only (8 files)

| File | Imports |
| --- | --- |
| `app/dev/burst/page.tsx` | `useReducedMotion` |
| `components/activity/FlipStage.tsx` | `useReducedMotion` |
| `components/story/StoryViewer.tsx` | `useReducedMotion` |
| `components/ActivityRing.tsx` | `useReducedMotion` |
| `components/FooterBottom.tsx` | `useReducedMotion` |
| `components/FooterColumns.tsx` | `useReducedMotion` |
| `components/FooterWordmark.tsx` | `useReducedMotion` |
| `components/GithubStats.tsx` | `useReducedMotion` |

### 3b. `simple (CSS/GSAP candidate)` — Basic `motion` / `AnimatePresence` (12 files)

| File | Imports | Usage |
| --- | --- | --- |
| `components/story/Lightbox.tsx` | `AnimatePresence`, `motion`, `useReducedMotion` | Modal enter/exit fade/scale |
| `components/BurstLayer.tsx` | `motion` | `initial`, `animate` |
| `components/ChapterText.tsx` | `motion` | Static/basic motion wrapper |
| `components/ContactModal.tsx` | `AnimatePresence`, `motion`, `useReducedMotion` | Modal enter/exit (`initial`/`animate`/`exit`) |
| `components/FooterTop.tsx` | `AnimatePresence`, `motion`, `useReducedMotion` | Basic reveal/exit |
| `components/HeroDecor.tsx` | `motion` | `initial`, `animate` |
| `components/JourneyStatic.tsx` | `motion` | `whileInView`, `initial` |
| `components/MobileMenu.tsx` | `AnimatePresence`, `motion`, `useReducedMotion`, `type Variants` | Drawer enter/exit |
| `components/PhotoCard.tsx` | `motion` | `initial`, `animate` |
| `components/SkillTooltip.tsx` | `AnimatePresence`, `motion`, `useReducedMotion` | Tooltip enter/exit |
| `components/VacuumBubble.tsx` | `AnimatePresence`, `motion`, `useReducedMotion` | Bubble enter/exit |
| `components/WordmarkLetter.tsx` | `motion` | `initial`, `animate` |

### 3c. `complex (spring/layout/scroll)` (19 files)

| File | Imports | Complex Feature(s) |
| --- | --- | --- |
| `components/BigNumeral.tsx` | `motion`, `type MotionValue` | `MotionValue` binding |
| `components/CapsuleLabel.tsx` | `motion`, `type MotionValue` | `MotionValue` binding |
| `components/ChapterDots.tsx` | `motion`, `useReducedMotion`, `type MotionValue` | `MotionValue` binding |
| `components/ChapterSlide.tsx` | `motion`, `useTransform`, `type MotionValue` | `useTransform` / scroll-linked `MotionValue` |
| `components/CursorSpotlight.tsx` | `motion`, `useTransform` | `useTransform` |
| `components/CustomCursor.tsx` | `AnimatePresence`, `motion`, `useMotionValue`, `useSpring` | `useSpring` + `useMotionValue` |
| `components/HeroHeadline.tsx` | `motion`, `useTransform` | `useTransform` |
| `components/HeroPortrait.tsx` | `motion`, `useTransform` | `useTransform` |
| `components/JourneyPanel.tsx` | `motion`, `type MotionValue` | `MotionValue` binding |
| `components/JourneySection.tsx` | `useReducedMotion` | Orchestrates scroll-linked journey subtree (`useJourneyProgress`) |
| `components/JourneyStage.tsx` | `motion`, `useReducedMotion` | Scroll-linked stage container |
| `components/JourneyTrack.tsx` | `motion`, `type MotionValue` | `MotionValue` binding |
| `components/Navbar.tsx` | `LayoutGroup`, `motion`, `useMotionValueEvent`, `useReducedMotion`, `useScroll` | `LayoutGroup` / `layoutId` + `useScroll` |
| `components/SkillsControls.tsx` | `LayoutGroup`, `motion`, `useReducedMotion` | `LayoutGroup` / `layoutId` |
| `components/SkillsSection.tsx` | `AnimatePresence`, `motion`, `useReducedMotion`, `useScroll` | `useScroll` + `layout` prop |
| `components/SkillTile.tsx` | `motion`, `useAnimationControls`, `type MotionValue` | `useAnimationControls`, `whileHover`/`whileTap`, `MotionValue` |
| `components/Vacuum.tsx` | `AnimatePresence`, `motion`, `useAnimationControls`, `useReducedMotion` | `useAnimationControls`, `whileHover`/`whileTap` |
| `hooks/useJourneyProgress.ts` | `useMotionValue`, `useMotionValueEvent`, `useReducedMotion`, `useScroll`, `useSpring`, `useTransform`, `type MotionValue` | `useScroll`, `useSpring`, `useTransform` |
| `hooks/useMouse.ts` | `useMotionValue`, `useReducedMotion`, `useSpring`, `type MotionValue` | `useSpring`, `useMotionValue` |

### 3d. Type-Only Imports (5 files — 0 KB runtime)

- `lib/footerMotion.ts`
- `lib/motion.ts`
- `lib/sectionMotion.ts`
- `lib/skillsMotion.ts`
- `lib/workMotion.ts`

---

## 4. Below-the-Fold Static Imports on `/` (`next/dynamic` Opportunities)

| File | Current Static Import | Recommended Split |
| --- | --- | --- |
| `app/page.tsx` | `import StorySection from "@/components/story/StorySection"` | **High value:** `StorySection` is below the hero and pulls `FlipBook` (`2llflw39ytnt9.js`, **18.3 KB gzip**) plus `LightboxHost` & `StoryViewerHost` into the initial `/` bundle. Note: `StorySection` is an `async` Server Component — keep data fetching (`buildStorySceneData()`) in the RSC and wrap the client `FlipBook`, `LightboxHost`, and `StoryViewerHost` with `next/dynamic` inside `StorySection.tsx` (or a thin client boundary). |
| `app/page.tsx` | `import ProjectsSection from "@/components/projects/ProjectsSection"` | Server wrapper is lightweight; split its client `CylinderRing` inside `ProjectsClient.tsx` via `next/dynamic` (or IntersectionObserver-gated mount) since `ProjectsSection` is far below the fold. |
| `app/page.tsx` | `import ActivitySection from "@/components/ActivitySection"` | Keep `ActivitySection` RSC data fetching (`Promise.allSettled` across GitHub/LeetCode/YouTube) and dynamically import `FlipStage` inside `ActivitySection.tsx` (matching existing `<Suspense fallback={<ActivitySkeleton />}>`). |
| `components/story/StorySection.tsx` | `FlipBook`, `LightboxHost`, `StoryViewerHost` | Dynamically import `FlipBook` (`2llflw39ytnt9.js`, **18.3 KB gzip**); lazy-load `LightboxHost` & `StoryViewerHost` with `next/dynamic(..., { ssr: false })` on first open (removes `framer-motion` `AnimatePresence` + portal code from initial load). |
| `components/projects/ProjectsSection.tsx` | `ProjectsClient` → static `CylinderRing` (`ProjectOverlay` is already `dynamic({ ssr: false })`) | Dynamically import `CylinderRing` inside `ProjectsClient.tsx` with a fixed-height placeholder to prevent CLS. |
| `components/ActivitySection.tsx` | `FlipStage` (pulls `useReducedMotion` from `framer-motion` + `TabSwitcher` + `PanelFrame`) | Replace `useReducedMotion` with shared `matchMedia` hook and dynamically import `FlipStage` (or gate behind IntersectionObserver) so initial `/` skips it. |

---

## 5. Concrete Cut Plan: `477.7 KB` → `<= 250 KB` Gzip

All figures below are derived from the Round 2 R4 measured chunk sizes (`477.7 KB` gzip initial `/`). Expected savings are estimates until rebuilt and re-measured.

| Step | Action | Target Chunk(s) | Estimated Gzip Saving | Running Total (Est.) |
| ---: | --- | --- | ---: | ---: |
| 0 | **Baseline (Round 2 R4)** | 29 initial `/` chunks | — | **477.7 KB** |
| 1 | `.browserslistrc` modern target *(done by W5)* | `0cz1d0mv5g_q7.js` (38.6 KB) + Babel/SWC helpers | ~20–35 KB | ~443–458 KB |
| 2 | Split `gsap` core (`lib/gsap/core.ts`) from `ScrollTrigger` (`lib/gsap/register.ts`) in `CylinderRing`, `ProjectOverlay`, `useRingGestures`, `fallbackReveal.ts` | `2lajk1ngbstpq.js` (17.2 KB) | ~17 KB | ~426–441 KB |
| 3 | Defer `FlipBook` + `LightboxHost` + `StoryViewerHost` via `next/dynamic` inside `StorySection.tsx` | `2llflw39ytnt9.js` (18.3 KB) + story modal chunk | ~18–25 KB | ~401–423 KB |
| 4 | Defer `CylinderRing` (`ProjectsClient.tsx`), `FlipStage` (`ActivitySection.tsx`), `ContactModal`, and `MobileMenu` via `next/dynamic` | Below-the-fold & modal chunks | ~20–30 KB | ~371–403 KB |
| 5 | Replace `useReducedMotion` in 8 files + migrate 12 simple `framer-motion` files to CSS/GSAP; wrap remaining 19 in `<LazyMotion features={domAnimation}>` (dynamic `domMax` only for `layoutId` / `layout`) | `1z6u4yw254vkc.js` (52.7 KB) | ~35–45 KB | ~326–368 KB |
| 6 | Move `HeroForegroundCanvas` / WebGL shader compile & heavy hero assets fully out of initial synchronous chunk (lazy after paint) | `1eufv9l7mqp0a.js` (32.4 KB), `0-9r_x_2mywru.js` (19.9 KB) | ~25–35 KB | ~291–343 KB |
| 7 | Defer `gsap` core off initial `/` critical path (load on idle / scroll for below-the-fold sections) + audit `lucide-react` tree-shaking (`2afey7ecf0d_m.js`, 17.5 KB) | `0xvzzc4yru6vx.js` (27.0 KB), `2afey7ecf0d_m.js` (17.5 KB) | ~30–40 KB | **~251–313 KB** |
| 8 | Final gap-close to `<= 250 KB`: move `SkillsSection` (`23j7j1j_dxd5s.js`, 16.5 KB) to viewport-triggered client import + remove remaining `framer-motion` if migrating `CustomCursor`/`Navbar` to CSS/WAAPI | `23j7j1j_dxd5s.js` + residual `framer-motion` | ~15–25 KB | **<= 250 KB** |

> **Note:** `1xjxc2fgo7fd3.js` (71.8 KB) and `2tgpdtu_4-emo.js` (44.0 KB) are core React 19 + Next.js 16 runtime (~115.8 KB floor). Reaching `<= 250 KB` gzip therefore requires cutting **~228 KB** from the non-framework `~362 KB` of app code, animation libraries, shaders, and polyfills. Steps 1–7 bring us near the threshold; Step 8 closes the remaining gap.

## 6. Summary

1. Created `.browserslistrc` targeting the last 2 versions of Chrome, Edge, Firefox, Safari, iOS (`not dead`) to drop legacy transpilation/polyfills.
2. Audited all 44 `framer-motion` imports: 5 type-only, 8 `useReducedMotion`-only (`simple`), 12 basic `motion`/`AnimatePresence` (`simple`), and 19 `complex` (spring/layout/scroll).
3. Flagged static below-the-fold imports on `/` — `FlipBook` (`18.3 KB` gzip), `LightboxHost`, `StoryViewerHost`, `CylinderRing`, and `FlipStage` — as immediate `next/dynamic` splits.
4. Mapped a concrete 8-step cut plan from the `477.7 KB` gzip Round 2 R4 baseline down to `<= 250 KB` gzip (against a ~115.8 KB React/Next runtime floor).
5. Recorded safe cross-file migration requests in `docs/audit/needs.md` without modifying any application source files.
