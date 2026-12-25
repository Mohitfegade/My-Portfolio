# S6 — Story / Passport Book Audit

## Scope
Owned paths: `components/story/**`, `components/book/**`, `docs/audit/s6-story.md`.

## Checklist Results

### 1. Fixed Stage Space / Zero CLS
- `components/story/StorySection.tsx`: section uses `min-h-[max(100vh,640px)] w-full overflow-x-clip`.
- `components/story/scene/scene.css`: `.passport-stage-band` reserves exact `width: 100vw; max-width: 100%; height: max(100vh, 640px); content-visibility: auto; contain-intrinsic-size: 100vw max(100vh, 640px);`.
- `.passport-stage-viewport` uses `container-type: size; contain: layout paint;` and book wrappers use `isolation: isolate; contain: layout style;`.
- **Result**: Fixed space already reserved; zero layout shift expected from the book stage.

### 2. Image Weight, Lazy Loading & 404 Verification
- Measured asset sizes on disk:
  - `public/story/textures/leather-navy.webp`: **146,062 B** (146.1 KB) — previously referenced by `PaperPage.tsx` rim styles with `backgroundBlendMode: "multiply"`.
  - `public/story/textures/leather-navy-baked.webp`: **30,382 B** (30.4 KB) — already loaded by `components/book/book.css` for Cover/BackCover.
  - `public/story/textures/leather-ink-baked.webp`: **44,372 B** (44.4 KB) — used by `components/book/book.css`.
  - `public/story/textures/grain.webp`: **19,446 B** (19.4 KB) — used by `components/story/scene/scene.css`.
  - `public/story/shadows/foliage-under.webp`: **76,736 B** (76.7 KB).
  - `public/story/shadows/foliage-over.webp`: **84,230 B** (84.2 KB).
  - `public/BookImg/AWS1.jpg`: 67,079 B; `AWS2.jpg`: 133,629 B; `EnnovatexGrabit.jpg`: 143,263 B; `EnnovatxGrabit2.jpg`: 145,121 B; `FlytBase1.jpg`: 159,771 B; `Flytbase2.jpg`: 151,805 B; `hacktoberfest1.jpg`: 87,843 B.
- **404 check**: All 10 referenced `/BookImg/*` and `/story/(textures|shadows)/*` URLs verified `exists=True` in `public/`.
- **Fixes applied**:
  - `components/book/PaperPage.tsx`: switched `LEFT_RIM_STYLE` and `RIGHT_RIM_STYLE` from `/story/textures/leather-navy.webp` (146,062 B + `backgroundBlendMode: "multiply"`) to `/story/textures/leather-navy-baked.webp` (30,382 B, already cached from `book.css`, eliminating **146 KB** extra download and blend-mode compositing). Set fallback `backgroundColor: "#141c3c"`.
  - `components/story/scene/LeafShadows.tsx`: changed `loading="eager"` -> `loading="lazy"` (already `decoding="async"`), deferring **160,966 B** (`foliage-under.webp` + `foliage-over.webp`) until the Story section nears the viewport.
  - `components/story/AboutClient.tsx`: changed `loading="eager"` -> `loading="lazy"` (already `decoding="async"`).
  - `components/story/ConsumptionClient.tsx`: changed both `<img>` tags (creator avatar & video thumbnail) from `loading="eager"` -> `loading="lazy"` (already `decoding="async"`).
  - `components/story/LinkedinClient.tsx`: changed both `<Image>` tags (portrait & cover) from `loading="eager"` -> `loading="lazy"` and added `decoding="async"`.
  - `components/story/YoutubeClient.tsx`: changed thumbnail `<Image>` from `loading="eager"` -> `loading="lazy"` (already `decoding="async"`).
- Note: `PostCard.tsx`, `ReelCard.tsx`, `StoryPolaroids.tsx`, and `VideoCard.tsx` already used `loading="lazy"`.

### 3. Stamps Fetch After Mount & Error Resilience
- `components/story/useStamps.ts`: runs inside `useEffect` (post-mount, zero hydration mismatch), defers fetch by `250ms` (`STAMP_FETCH_DEFER_MS`), skips fetches when `stagingDisabled` is true (staging/prebuild clones) or during active page turns, and swallows HTTP/network errors returning `{ enabled: false, stamps: {} }`.
- **Result**: Clean, no edits required.

### 4. Accessibility & Reduced Motion
- Keyboard controls: `components/book/BookKeys.tsx` handles story hash navigation and ignores editable inputs / open dialogs.
- Labels: `Cover.tsx` (`aria-label="Open Legacy Passport"`), `BackCover.tsx` (`aria-label="Return to Legacy Passport front cover"`), `ChevronButtons.tsx` (`aria-label="Previous page"` / `"Next page"`), `SoundToggle.tsx` (`aria-pressed`, `aria-label="Page turn sound on/off"`).
- External links: checked all `target="_blank"` anchors across `components/story/**` and `components/book/**`; zero missing `rel="noopener..."`.
- Reduced motion: `scene.css` disables `.leaf-shadows-drift` under `prefers-reduced-motion: reduce`; `FlipBook.tsx` uses a 200ms cross-fade (`passport-reduced-fade`) and skips 3D curl & idle leaf prebuild when `reducedMotion` is true.
- **Result**: Verified clean.

### 5. Idle Pre-Build Long Tasks
- `components/book/FlipBook.tsx`: idle pre-build (`scheduleIdleWork` via `requestIdleCallback` with 400ms timeout) is already gated behind `!(!hasInteracted && openIndex === 0)`, so it never runs on initial page load before user interaction. It also skips during `isMobile`, `reducedMotion`, active turns, and pending drags.
- **Result**: Verified clean; no initial-load long task from leaf pre-build.

## Notes for Other Owners
- None added to `docs/audit/needs.md` (optional future cleanup: unreferenced `public/story/textures/leather-navy.webp`, `leather-ink.webp`, and `leather-relief.webp` can be reviewed by asset owner if no scripts depend on them).
