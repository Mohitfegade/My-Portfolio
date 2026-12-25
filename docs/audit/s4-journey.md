# S4 Audit: Journey Section

**Owner:** S4 (Journey section)  
**Scope:** `components/JourneySection.tsx`, `components/JourneyStage.tsx`, `components/JourneyTrack.tsx`, `components/JourneyPanel.tsx`, `components/JourneyStatic.tsx`, `components/JourneyDivider.tsx` (plus read-only inspection of Journey-only children `ChapterSlide.tsx`, `ChapterText.tsx`, `ChapterDots.tsx`, `PhotoCard.tsx`, `StickerLayer.tsx`, `Sticker.tsx`, `BigNumeral.tsx`, `hooks/useJourneyMode.ts`, `hooks/useJourneyProgress.ts`, `lib/journeyConfig.ts`, `lib/colorUtils.ts`, and `data/journey.ts`).

---

## Summary of Changes

- **`components/JourneyStage.tsx`**: Removed unnecessary `will-change-transform` from the sticky full-viewport wrapper (`sticky top-0 h-[100svh] w-full overflow-hidden bg-[var(--bg)]`). The sticky container itself does not animate `transform`; only `JourneyTrack` translates horizontally (`x: trackX`) and keeps `will-change-transform`.

No other edits were needed to preserve zero visual/behavioral change.

---

## Checklist Verification

### 1. Space Reservation & Zero CLS
- **Baseline measured CLS:** `0.0000` (0 shifts) on both desktop (`1440x900`) and mobile (`412x823`) in `docs/audit/baseline/report.md` (Playwright & Lighthouse).
- `JourneyDivider`: Fixed reserved height (`max-h-[48px]`, `h-px` + `h-3` + `pt-2 pb-1`).
- `JourneySection` (scroll mode): Reserves full vertical scroll track (`height: ${scrollSvh}svh`) and sticky stage (`h-[100svh]`).
- `PhotoCard`: Uses explicit aspect-ratio containers (`aspect-[4/5]`, `aspect-square`, `aspect-[4/3]`) with `next/image` `fill`.
- `app/page.tsx` loads `JourneySection` via `next/dynamic` without `ssr: false`, so HTML is still SSR'd with no dynamic-import layout jump.

### 2. Scroll Handlers, Animation Contexts & Reduced Motion
- No GSAP instances used in Journey; animations use Framer Motion (`useScroll`, `useTransform`, `useSpring`, `useMotionValueEvent`).
- `useJourneyProgress`: Properly cleans up `requestAnimationFrame`, `ResizeObserver.disconnect()`, and `window.removeEventListener("resize", ...)`. `scrollToChapter` uses `behavior: reducedMotion ? "auto" : "smooth"`.
- `useJourneyMode`: Subscribes via `useSyncExternalStore` and cleanly removes `matchMedia` and `resize` listeners on unmount.
- `JourneyStatic`: `IntersectionObserver` cleanly calls `observer.disconnect()` on unmount. `initial`, `whileInView`, and `transition` respect `reducedMotion`.
- `Sticker`: Checks `reducedMotion` and coarse pointer (`pointer: coarse` / `maxTouchPoints > 0`); removes pointer listeners and deletes its entry from `activeStickers` on unmount.
- `JourneySection`: Automatically switches to `JourneyStatic` when `useReducedMotion()` is true or viewport `< 768px`.

### 3. Images (`next/image`, `sizes`, `alt`, lazy loading)
- `PhotoCard.tsx` uses `next/image` with:
  - `fill`
  - `loading="lazy"` and `priority={false}`
  - `sizes="(min-width: 1024px) 280px, (min-width: 768px) 240px, 85vw"`
  - Descriptive `alt={photo.alt}` from `data/journey.ts`.
- All 3 referenced Journey assets exist in `public/projects/`:
  - `grabit-1.svg` (9,767 B)
  - `gst-platform-1.svg` (8,884 B)
  - `omnistore-1.svg` (7,963 B)

### 4. Accessibility (Heading Order, Landmarks, Focus, Contrast)
- **Landmark & heading order:** `<section id="journey" aria-labelledby="journey-heading">` with `<h2 id="journey-heading" className="sr-only">My Journey</h2>`, followed by `<h3>` chapter headings in `ChapterText`.
- **Keyboard navigation:** `ArrowRight` / `ArrowLeft` handled in scroll mode; `ChapterDots` buttons have `type="button"`, descriptive `aria-label`, `aria-current="step"`, and theme-matched `focus-visible:outline-2 focus-visible:outline-offset-2`.
- **Measured WCAG 2.x contrast ratios** (against chosen ink `#14110F` or cream `#FFFDF8` via `getChapterTheme`):
  - `#19b573` vs `#14110F`: **7.07:1** (pass >= 4.5:1)
  - `#dc4e2f` vs `#14110F`: **4.63:1** (pass >= 4.5:1)
  - `#2b54eb` vs `#FFFDF8`: **5.79:1** (pass >= 4.5:1)
  - `#ebc747` vs `#14110F`: **11.45:1** (pass >= 4.5:1)
- **Baseline Lighthouse A11y score:** `100` (desktop & mobile).

### 5. 404 Assets & Console Errors/Warnings
- Zero 404 assets from Journey (all 3 `/projects/*-1.svg` assets verified on disk).
- Baseline console errors/warnings in `report.md` (two 404s and WebGL ReadPixels / portrait preload warnings) are not from Journey files.

### 6. Unused Imports & Dead Code
- Verified no unused imports or dead variables in `JourneySection.tsx`, `JourneyStage.tsx`, `JourneyTrack.tsx`, `JourneyPanel.tsx`, `JourneyStatic.tsx`, and `JourneyDivider.tsx`.

---

## Optional Follow-Ups (Not Changed)
- `components/Sticker.tsx` injects an inline `<style>` tag inside each `<Sticker>` instance (up to ~10–15 duplicate tags across chapters). Safe to deduplicate later into CSS or a single module-level style tag if desired.
- `components/ChapterText.tsx` places `import type { ReactNode }`, `SECTION_EASE`, and `isDevMode` after `export interface ChapterTextProps` (valid TS, style-only cleanup).
- `components/ChapterDots.tsx` dot buttons are `10px` × `10px` (`h-2.5 w-2.5`) in desktop scroll mode only; expanding transparent hit areas via pseudo-element would increase pointer target comfort without changing visual layout.
