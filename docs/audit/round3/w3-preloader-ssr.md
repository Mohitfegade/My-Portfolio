# Round 3 — W3: Preloader First Paint (SSR HTML)

## Root Cause

In `components/preloader/Preloader.tsx`, `useSyncExternalStore` used:

```ts
const getServerSnapshot = () => false;
```

Because the server snapshot was `false`, `Preloader` returned `null` during SSR. On first visits (`data-preloader="on"`), React hydrated with `null` and then synchronously switched to `isPreloaderActive() === true`, injecting `<div data-preloader-overlay="true">` and its `<video>` element **after FCP** (`desktop-first-visit`: `6147.9ms`, `desktop-nopreload`: `6239.6ms`, `mobile-nopreload`: `7642.2ms` in `docs/audit/round3/before.md`).

## Change Made

Updated `getServerSnapshot` in `components/preloader/Preloader.tsx` (lines 33–38) from `() => false` to `() => true`.

### Behavior After Change

- **Initial SSR HTML:** Now includes the full preloader overlay (`data-preloader-overlay="true"`, `data-intentional-motion="true"`), the poster background layer (`backgroundImage: url(/preloader/preloader-first.webp)`), and the `<video>` element (`poster={PRELOADER_ASSETS.firstStill}`, `preload="metadata"`, `muted`, `playsInline`, `<source>` for WebM/MP4).
- **First visit (`data-preloader="on"`):** Server snapshot (`true`) matches client snapshot (`true`), so the poster and `<video>` are present from first paint with no post-FCP DOM injection or remount.
- **Repeat visit / hash link / non-root route (`data-preloader="off"`):** The synchronous inline `<head>` script (`buildPreloaderGateScript` in `lib/preloader/handoff.ts`) sets `html[data-preloader="off"]` before `<body>` is parsed. `app/globals.css` hides it immediately via `html[data-preloader="off"] [data-preloader-overlay="true"] { display: none !important; }`, so repeat visits never flash. `useEffect` still returns early when `!isPreloaderActive()`, and `useSyncExternalStore` cleanly unmounts the hidden overlay after hydration (`getSnapshot() === false`).
- **Preserved invariants:**
  - `data-intentional-motion="true"` remains on the root overlay `<div>`.
  - `WaterTransition` WebGL module and `<canvas>` remain lazily loaded only during exit (`showCanvas` starts `false`, dynamic `import("@/lib/preloader/water/WaterTransition")`).
  - Inline gate script contract in `app/layout.tsx` / `lib/preloader/handoff.ts` is untouched.

## Verification

- `npx eslint components/preloader/Preloader.tsx`: **0 errors**, 1 pre-existing warning (`@next/next/no-img-element` on line 534 for the hidden `lastStill` `<img>`).
- `npx tsc --noEmit`: **exit 0** (no TypeScript errors).
- Visual/timing re-capture pending Round 3 `after` run (`scripts/visual-stability.mjs`).
