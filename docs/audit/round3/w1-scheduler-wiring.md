# Round 3 — W1: Boot Scheduler Wiring & Off-Screen Effect Gating

- **Workstream:** W1 (Wire Boot Scheduler & Gate Off-Screen Effects)
- **Date:** 2026-12-25
- **Files edited:**
  - [`components/FooterWordmark.tsx`](file:///d:/MSFPortfolio/components/FooterWordmark.tsx)
  - [`components/CustomCursor.tsx`](file:///d:/MSFPortfolio/components/CustomCursor.tsx)
  - [`components/hero/HeroShader.tsx`](file:///d:/MSFPortfolio/components/hero/HeroShader.tsx)
  - [`components/hero/HeroTagsMount.tsx`](file:///d:/MSFPortfolio/components/hero/HeroTagsMount.tsx)
  - [`docs/audit/round3/w1-scheduler-wiring.md`](file:///d:/MSFPortfolio/docs/audit/round3/w1-scheduler-wiring.md)

## Summary of Changes

### 1. `components/FooterWordmark.tsx`
- **Problem (Round 2 R2):** `useFitText` (`useFitFontSize`) ran off-screen on initial load, triggering `getComputedStyle` → `getBoundingClientRect()` → inline `fontSize` mutation → `getBoundingClientRect()` forced synchronous layout (**216.3 ms** total, **63.3 ms** peak rAF).
- **Change:**
  - Extracted the `useFitText` call into a lightweight child component `<FitTextMeasurer />` that returns `null`.
  - Gated mounting `<FitTextMeasurer />` behind an `IntersectionObserver` (`rootMargin: "300px 0px"`, `threshold: 0`) **and** `enqueueBootTask({ id: "footer-wordmark-fit-<seq>", priority: 90, ... })` + `startBootScheduler({ waitForPreloader: true })`.
  - Falls back to `setIsNearViewport(true)` if `IntersectionObserver` is unavailable.
  - Preserved reserved wordmark height (`fontSize: FIT_TEXT_SSR_FALLBACK_SIZE`, `lineHeight: FIT_TEXT_SSR_LINE_HEIGHT`, `minHeight: "${FIT_TEXT_SSR_LINE_HEIGHT}em"`) for zero CLS.
  - Kept `preloadPatSounds()` and `WordmarkLetter` pat sounds and entrance animations completely untouched.

### 2. `components/CustomCursor.tsx`
- **Problem:** Framer Motion `useMotionValue` / `useSpring` hooks and global `mouseover` / `mouseleave` / `blur` listeners (plus `target.closest(...)` calls) were created immediately on mount, even before the user moved a fine pointer.
- **Change:**
  - Split the cursor into a lightweight gate component (`CustomCursor`) and `<ActiveCustomCursor />`.
  - `CustomCursor` checks `enabled`, `useMouse()` (`isTouch`, `prefersReducedMotion`), and `detectTouchDevice()`. When disabled or on touch/reduced-motion, it renders `null` with zero spring hooks or DOM listeners.
  - When enabled, it attaches only a single passive `{ once: true }` `pointermove` listener (with `mousemove` fallback for environments without `PointerEvent`) ignoring `event.pointerType === "touch"`.
  - Only on the first non-touch pointer move does `<ActiveCustomCursor initialPoint={...} />` mount, creating the Framer Motion springs, attaching `mouseover`/`mouseleave`/`blur` listeners, and injecting the `cursor: none` style tag.

### 3. `components/hero/HeroShader.tsx`
- **Problem:** Shader capability detection and canvas mount previously used ad-hoc `requestIdleCallback` / `setTimeout` scheduling instead of the shared boot scheduler.
- **Change:**
  - Replaced `isHandoffActive()` / `PRELOADER_DONE_EVENT` / `requestIdleCallback` with `enqueueBootTask({ id: "hero-shader-<seq>", priority: 40, ... })` and `startBootScheduler({ waitForPreloader: true })`.
  - Preserved the live `prefers-reduced-motion: reduce` media query listener to disable both `enabled` and `visible`.
  - Wrapped `<HeroShaderCanvas />` in a `data-intentional-motion="true"` container that fades in cleanly (`opacity-0` → `opacity-100`, `transition-opacity duration-[400ms] ease-out`) after the first frame (double `requestAnimationFrame`).

### 4. `components/hero/HeroTagsMount.tsx`
- **Problem:** `HeroTagsMount` used `requestIdleCallback(evaluate, { timeout: 1500 })` / `setTimeout(150)` without waiting for `preloader:done`, allowing initialization during LCP / preloader playback on Slow 4G.
- **Change:**
  - Replaced `requestIdleCallback` / `setTimeout` with `enqueueBootTask({ id: "hero-tags-<seq>", priority: 50, ... })` and `startBootScheduler({ waitForPreloader: true })`.
  - Wrapped `<HeroTags />` in a `data-intentional-motion="true"` container (`pointer-events-none absolute inset-0`) that fades in cleanly (`opacity-0` → `opacity-100`, `transition-opacity duration-[400ms] ease-out`) after the first frame (double `requestAnimationFrame`).

## Boot Priority Order

| Priority | Task ID | Component |
| ---: | --- | --- |
| 40 | `hero-shader-<seq>` | `HeroShader` |
| 50 | `hero-tags-<seq>` | `HeroTagsMount` |
| 90 | `footer-wordmark-fit-<seq>` | `FooterWordmark` (`FitTextMeasurer`) |

All three tasks use a per-mount sequence ref so React 19 StrictMode remounts do not collide with `lib/boot/scheduler.ts`'s `knownIds` deduplication set, and all guard state updates with a `cancelled` flag on cleanup.

## Verification

- `npx tsc --noEmit`: **passed** (`TSC_OK`, exit code `0`).
- No `docs/audit/needs.md` entries required.
- Note on `HeroTagsMount` stacking context: during the 400ms opacity fade-in (`opacity < 1`), the wrapper temporarily forms a stacking context; once `opacity: 1` settles, normal stacking applies.
- Next measurement step: Round 3 before/after Slow 4G capture should confirm `0qhkt0mb7tqrf.js` (`useFitText`) no longer executes during initial load and `hero-shader` / `hero-tags` wait until `preloader:done`.
