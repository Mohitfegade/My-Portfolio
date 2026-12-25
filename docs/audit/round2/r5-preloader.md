# Round 2 — R5 Preloader Cost Report

## Files Edited
- [capabilities.ts](file:///d:/MSFPortfolio/lib/preloader/capabilities.ts)
- [Preloader.tsx](file:///d:/MSFPortfolio/components/preloader/Preloader.tsx)

## Baseline Context (`docs/audit/round2/before/report.md`)
- **Desktop First Visit**: FCP `3380ms`, LCP `3380ms`, CLS `0`, Long Tasks `14 (4618ms)`, LoAF Blocking `15 (3938ms)`. Preloader `<video>` pop-in recorded at `7191ms` (+3811ms after FCP).
- **Desktop No-Preload (`?nopreload`)**: FCP `1776ms`, LCP `1776ms`, CLS `0`, Long Tasks `13 (2875ms)`, LoAF Blocking `23 (3458ms)`. Preloader `<video>` pop-in recorded at `7096.2ms` (+5320.2ms after FCP).
- **Root cause found during inspection**: `hasWebGLSupport()` in `lib/preloader/capabilities.ts` created a throwaway `<canvas>` and called `getContext("webgl2" | "webgl" | "experimental-webgl")` **at initial page mount** inside `detectPreloaderCapabilities()`, and never lost/disposed that context.

## Changes Made
1. **No WebGL context at initial page mount** (`lib/preloader/capabilities.ts`):
   - Replaced throwaway `canvas.getContext(...)` probe in `hasWebGLSupport()` with a zero-allocation API presence check (`WebGL2RenderingContext` / `WebGLRenderingContext`).
   - Real WebGL context creation remains strictly deferred to `WaterTransition.ts` inside `runExit()` (when the ripple is about to start). If context creation fails then, `Preloader.tsx` already falls back to `runCssRadialReveal`.
2. **Idle JS chunk prefetch in last ~600ms of video** (`components/preloader/Preloader.tsx`):
   - Added `maybePrefetchWaterChunk()` inside `onTimeUpdate` to dynamically `import("@/lib/preloader/water/WaterTransition")` via `requestIdleCallback` (with `setTimeout(..., 0)` fallback) only when `remainingMs <= 600` on the `video-water` path.
   - Prefetches JS only; never creates a WebGL context or compiles shaders before the ripple starts.
3. **Dev-only `requestVideoFrameCallback` dropped-frame tracking** (`components/preloader/Preloader.tsx`):
   - Added optional `requestVideoFrameCallback` + `getVideoPlaybackQuality()` tracking guarded strictly by `process.env.NODE_ENV !== "production"` (dead-code eliminated in production builds -> zero production overhead).
   - Writes `{ presentedFrames, droppedFrames, totalFrames, dropRate, durationMs }` to `window.__preloaderStats` and logs one `[preloader]` console summary on exit/cleanup.
   - Cancels pending `cancelVideoFrameCallback` handles cleanly on teardown.
4. **Poster-first playback with `preload="metadata"`** (`components/preloader/Preloader.tsx`):
   - Kept `preload="metadata"` and `poster={PRELOADER_ASSETS.firstStill}` (plus `backgroundImage` on the underlying `mediaLayerRef` div so the first frame is visible immediately).
   - Removed the redundant `autoPlay` attribute so playback starts cleanly from `video.play()` in the mount effect after event listeners (`timeupdate`, `ended`, `error`, and dev-only `rVFC`) are attached.
   - All layout classes, `RIPPLE_CENTER`, `coverTransform`, and handoff geometry remain unchanged (100% pixel-identical).
5. **Intentional motion marker** (`components/preloader/Preloader.tsx`):
   - Added `data-intentional-motion="true"` on the root preloader overlay `<div>` so visual-stability tooling can ignore the intended ripple transition.

## Notes / Open Decisions
- `scripts/visual-stability.mjs` does not currently read `data-intentional-motion` (it is outside R5's owned files). The attribute is now present on the preloader root overlay for the stability script owner to consume.
- `lib/preloader/handoff.ts` (`buildPreloaderGateScript`) does not currently check `?nopreload`; that explains why `desktop-nopreload` mounted the preloader overlay in the baseline report. Preserved as-is to avoid changing existing feature behavior without confirmation.

## Verification
- `npx tsc --noEmit`: exited `0` (0 errors).
- `npx eslint components/preloader lib/preloader`: exited `0` (0 errors, 1 pre-existing warning on `Preloader.tsx:530` `@next/next/no-img-element` for the hidden `stillRef` WebGL fallback image).
