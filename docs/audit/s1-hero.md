# S1 — Hero Section Audit

## Scope
Owned files reviewed:
- `components/Hero.tsx`
- `components/HeroHeadline.tsx`
- `components/HeroPortrait.tsx`
- `components/hero/HeroShader.tsx`
- `components/hero/HeroShaderCanvas.tsx`
- `components/hero/HeroForegroundCanvas.tsx`
- `components/hero/HeroTags.tsx`
- `components/hero/HeroTagsMount.tsx`

## Baseline Measurements (`docs/audit/baseline/report.md`)
- **Desktop (1440×900):** LCP = **2960.0 ms** (`h1` span, size `330602`), CLS = **0.0000**, portrait fetched `/_next/image?url=%2Fportrait.png&w=640&q=75` (9.1 KB, start 37.2 ms).
- **Mobile (412×823):** LCP = **2276.0 ms** (portrait `<img>`, size `215888`), CLS = **0.0000**, portrait fetched `/_next/image?url=%2Fportrait.png&w=1080&q=75` (16.2 KB, start 234.4 ms).
- **Mobile console warnings:**
  - Unused preload: `/_next/image?url=%2Fportrait.png&w=640&q=75`
  - Unused preload: `/_next/image?url=%2Fportrait.png&w=256&q=75`
- **Accessibility:** Lighthouse A11y baseline = **100** (desktop & mobile).

## Root Causes & Changes Made

### 1. Portrait LCP entrance delay (`components/HeroPortrait.tsx`)
- **Before:** Outer `motion.div` started at `initial={{ opacity: 0, y: 28 }}` with `delay: 0.3` and `duration: 0.7`, keeping the hero portrait invisible (`opacity: 0`) for the first 300 ms after hydration. In Chromium/Lighthouse, `opacity: 0` elements are excluded from LCP until visible, contributing to desktop LCP falling back to the `h1` text (2960 ms).
- **After:** Changed to `initial={{ opacity: 1, y: 20 }}` with `delay: 0` and `duration: 0.65` (preserving `prefersReducedMotion` bypass). The portrait stays immediately paintable on frame 1 while keeping a smooth upward entrance glide.
- **Preload / priority:** Confirmed `<Image>` already uses Next.js 16 `preload`, `fetchPriority="high"`, and `sizes="(min-width: 1024px) 42vw, 80vw"` (matching actual fetched widths: `w=640` on desktop 1440×900, `w=1080` on mobile 412×823).

### 2. Fallback CSS variable typo (`components/Hero.tsx`)
- **Before:** `PORTRAIT_STAGE_CLASS` had `var(--portrait-scale,8)`.
- **After:** Fixed fallback to `var(--portrait-scale,1)` (no visual change on `#home`, which explicitly defines `--portrait-scale: 1.1` / `0.98`).

### 3. Unused mobile portrait preload investigation (`w=640`, `w=256`)
- `HeroPortrait.tsx` renders `sizes="(min-width: 1024px) 42vw, 80vw"` which fetches `w=1080` on mobile (used by the hero LCP image).
- Two below-the-fold Story components eagerly load `/portrait.png` at sizes matching the exact warned widths on 3× DPR mobile:
  - `components/story/AboutClient.tsx` (`PassportPortraitFrame`, line 93): `sizes="(max-width: 768px) 180px, 220px"`, `loading="eager"` → `w=640`.
  - `components/story/LinkedinClient.tsx` (line 156): `sizes="76px"`, `loading="eager"` → `w=256`.
- Logged in `docs/audit/needs.md` for S2 / Story to switch both to `loading="lazy"`.

### 4. Deferred Hero Shader & Tags (verified, no edit needed)
- `HeroShader.tsx`: dynamically imports `HeroShaderCanvas` (`ssr: false`), waits for `PRELOADER_DONE_EVENT` when handoff is active and schedules via `requestIdleCallback({ timeout: 1500 })` (150 ms fallback). Wrapper is `pointer-events-none absolute inset-0 z-[1] aria-hidden="true"`. Zero CLS.
- `HeroTagsMount.tsx`: dynamically imports `HeroTags` (`ssr: false`) via `requestIdleCallback({ timeout: 1500 })` (150 ms fallback). Canvases are `pointer-events-none absolute inset-0 h-full w-full aria-hidden="true"`. Zero CLS.
- `HeroForegroundCanvas.tsx`: dynamically imported (`ssr: false`) in `HeroHeadline.tsx`, gated on `active={entranceDone}` + `requestIdleCallback({ timeout: 900 })`. Canvas is `absolute` (`inset: -28px`), `pointer-events-none`, `aria-hidden="true"`, `tabIndex={-1}`. Zero CLS.

### 5. Headline entrance & accessibility audit
- `HeroHeadline.tsx`: `line1` (`y: "110%" → "0%"`, delay 0) and `line2` (delay 0.15 s) animate immediately without blocking on `document.fonts.ready`. Safety timer caps `entranceDone` at 1000 ms so it cannot stall forever. `<h1>` remains `opacity-100` until `HeroForegroundCanvas` renders its first WebGL frame and restores `opacity-100` if WebGL is unavailable or reduced motion is enabled.
- Semantic `<h1>` includes `<span className="sr-only"> </span>` separator and `<span className="sr-only">{srLabel}</span>`. Portrait uses meaningful `alt="Illustrated portrait of Mohit"`. All decorative canvases/wrappers have `aria-hidden="true"`.
- **WCAG contrast (computed):**
  - `--ink` `#14110F` on `--bg` `#FAF7F2`: **17.60:1** (AAA).
  - `--accent` `#FF6A13` on `--bg` `#FAF7F2`: **2.68:1** (below WCAG AA 3.0:1 large text / 4.5:1 normal text). Not changed per no-redesign rule; logged in `docs/audit/needs.md` as an open decision.

### 6. Missing asset note
- `public/portrait-dissolved.png` does not exist in `public/` (only `portrait.png` and `portrait-fallback.svg`). `app/page.tsx` avoids a 404 via `fs.existsSync`, so production `/` loads `/portrait.png` directly. Logged in `docs/audit/needs.md` for data/asset cleanup.

## Cross-File Requests Added (`docs/audit/needs.md`)
- `S2 / Story`: switch below-the-fold `/portrait.png` images in `AboutClient.tsx` and `LinkedinClient.tsx` from `loading="eager"` to `loading="lazy"`.
- `data / asset owner`: resolve missing `public/portrait-dissolved.png` reference in `data/site.ts`.
- `X2 / design owner`: review `#FF6A13` on `#FAF7F2` contrast ratio (2.68:1).

## Open Decisions
- Whether to introduce a darker accessible accent color token for display/link text on `#FAF7F2` (while keeping `#FF6A13` for decorative accents).
- Re-run `audit:site` after S2 and X-wave changes to confirm post-fix LCP and mobile unused-preload count.
