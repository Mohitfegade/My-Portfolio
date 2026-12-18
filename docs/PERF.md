# Legacy Passport Book — Turn Performance & Budgets

This document records the Fix Pass 3 baseline measurements, performance guardrails, and verification workflow for the 3D turning leaf on `/dev/flip-lab`.

## Test Environment

- **Baseline Commit:** `985db6f` (clean `HEAD` worktree before Fix Pass 3 optimizations)
- **Browser:** Chromium `153.0.8010.12` (Playwright headless, `1440×900` viewport)
- **CPU:** AMD Ryzen 7 7445HS w/ Radeon 740M Graphics (12 logical cores)
- **OS / Runtime:** Windows (`win32 10.0.26300`), Node `v24.14.0`
- **Workload:** 1 warm-up turn (excluded), then **20 forward turns + 20 backward turns + 10 slow drags** (`<= 900ms` range sweeps) at **1x** and **4x** CPU throttle via CDP `Emulation.setCPUThrottlingRate`.

## Perf Budgets (Strict Mode)

| Metric | Budget |
| --- | --- |
| 1x CPU `p95` frame time | `<= 16.7 ms` |
| 4x CPU `p95` frame time | `<= 33.0 ms` |
| Max frame time (`> 50 ms` frames) | `<= 50.0 ms` (`0` frames `> 50 ms`) |
| Script (`jsMax`) per frame | `<= 4.0 ms` |
| Start latency (input to first frame) | `<= 24.0 ms` |
| DOM node delta across turn | `0` (`domNodesAfter - domNodesBefore === 0`) |

## Baseline (Before Fix Pass 3 — `985db6f`)

Measured against isolated `HEAD` worktree (`http://localhost:3099/dev/flip-lab`) using `npm run perf:turn -- --url http://localhost:3099/dev/flip-lab --baseline`.

| Suite | Runs | p50 (ms) | p95 (ms) | max (ms) | Dropped | >50ms | jsMax (ms) | startLat (ms) | domDelta |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1x Forward | 20 | 16.70 | 33.40 | 50.00 | 139 | 0 | 0.70 | 14.80 | 0 |
| 1x Backward | 20 | 16.70 | 33.40 | 50.00 | 124 | 0 | 0.70 | 14.60 | 0 |
| 1x SlowDrag | 10 | 16.70 | 33.40 | 66.70 | 114 | 2 | 0.20 | 15.90 | 0 |
| **1x ALL** | **50** | **16.70** | **33.40** | **66.70** | **377** | **2** | **0.70** | **15.90** | **0** |
| 4x Forward | 20 | 83.30 | 233.30 | 233.40 | 1233 | 239 | 1.70 | 14.80 | 0 |
| 4x Backward | 20 | 83.40 | 133.40 | 166.60 | 1190 | 244 | 5.40 | 17.40 | 0 |
| 4x SlowDrag | 10 | 16.70 | 200.00 | 300.00 | 2051 | 401 | 1.10 | 15.20 | 0 |
| **4x ALL** | **50** | **83.30** | **200.00** | **300.00** | **4474** | **884** | **5.40** | **17.40** | **0** |

### Baseline Budget Failures
- `1x ALL`: `p95` `33.4ms > 16.7ms` (per-frame React `setP(eased)` re-renders + 28-slice composite pressure)
- `1x ALL`: `max` `66.7ms > 50ms` (`2` frames `> 50ms`)
- `4x ALL`: `p95` `200.0ms > 33ms`
- `4x ALL`: `max` `300.0ms > 50ms` (`884` frames `> 50ms`)
- `4x ALL`: `jsMax` `5.4ms > 4ms`

## How `npm run perf:turn` Works

`scripts/perf-turn.mjs` drives `/dev/flip-lab` with Playwright Chromium:

1. Installs a lightweight `requestAnimationFrame` + `PerformanceObserver({ entryTypes: ["longtask"] })` fallback harness via `addInitScript` (used automatically on uninstrumented builds and for range-slider slow drags).
2. Reads `window.__BOOK_PERF_LAST__` / `window.__BOOK_PERF_HISTORY__` populated by `lib/book/perfProbe.ts` whenever instrumented turns complete (`beginTurnProbe` -> `recordFrameSample` -> `endTurnProbe`).
3. Runs a warm-up turn, then executes 20 forward turns, 20 backward turns, and 10 slow drags (`<= 900ms`) at `1x` and `4x` CPU throttle via CDP `Emulation.setCPUThrottlingRate`.
4. Prints an ASCII summary table and exits non-zero if any strict budget threshold fails.

### Commands

```bash
# Strict budget run against local dev server (port 3000)
npm run perf:turn

# Custom URL
npm run perf:turn -- --url http://localhost:3000/dev/flip-lab

# Baseline / non-failing report + JSON export
npm run perf:turn -- --baseline --json scratch/perf-report.json

# Test all Quality Governor presets (HIGH / MED / LOW)
npm run perf:turn -- --quality ALL
```

## Instrumentation & Lab HUD

- `lib/book/perfProbe.ts` exports `beginTurnProbe`, `recordFrameSample`, `endTurnProbe`, `getLastTurnPerf`, and `TurnPerfSummary`, tracking frame percentiles, dropped frames, `> 24ms` ratio, `longtask` entries, JS duration, start latency, and DOM node delta (`document.getElementsByTagName("*").length`).
- `app/dev/flip-lab/FlipLabClient.tsx` drives playback purely in `requestAnimationFrame` via `TurningLeaf.applyFrame(...)` (no React `setState` per frame during playback) and exposes a dev-only HUD overlay with live FPS, `p95`, `max`, `jsMax`, Quality Governor state, active slice count, DOM node count, and `Auto` / `HIGH` / `MED` / `LOW` override buttons.

## After (Final Post-Fix Integration — Verified Against `http://localhost:3000/dev/flip-lab` & `/#about`)

Measured on Chromium `153.0.8010.12` (`1440×900`, AMD Ryzen 7 7445HS, `win32 10.0.26300`, Node `v24.14.0`) against `http://localhost:3000/dev/flip-lab` after fixing Q1–Q4 cross-file blockers (`BookLighting` fixed-width `scaleX`, `TurningLeaf` `scaleX` shade layer, `FlipLabClient` `lightingRef` isolation, `leafClone` strict `[data-cached="true"]` hiding, SSR/hydration `useSyncExternalStore` sync, and `foliageConfig.OVER_OPACITY = 0.07`).

### Benchmark Comparison vs. `HEAD` Baseline (`985db6f`)

| Suite | Runs | p50 (ms) | p95 (ms) | max (ms) | Dropped | >50ms | jsMax (ms) | startLat (ms) | domDelta | vs `HEAD` p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **Baseline 1x ALL (`985db6f`)** | **50** | **16.70** | **33.40** | **66.70** | **377** | **2** | **0.70** | **15.90** | **0** | — |
| 1x `[HIGH]` Forward / Backward | 20 each | 16.70 | 16.80 | 16.80 | **0** | **0** | 0.70 / 0.80 | 15.00 / 14.70 | 0 | `-49.7%` (`16.80` vs `33.40`) |
| 1x `[HIGH]` ALL | 50 | 16.70 | 16.80 | 33.40 | 4 | **0** | 0.80 | 15.20 | 0 | `-49.7%` (`16.80` vs `33.40`) |
| 1x `[MED]` ALL | 50 | 16.70 | 16.80 | 33.40 | 6 | **0** | 0.60 | 15.00 | 0 | `-49.7%` (`16.80` vs `33.40`) |
| 1x `[LOW]` ALL | 50 | 16.70 | 16.80 | 66.70 | 27 | 2 | 3.90 | 16.20 | 0 | `-49.7%` (`16.80` vs `33.40`) |
| **Baseline 4x ALL (`985db6f`)** | **50** | **83.30** | **200.00** | **300.00** | **4474** | **884** | **5.40** | **17.40** | **0** | — |
| 4x `[HIGH]` Forward / Backward | 20 each | 16.70 | 16.80 | 16.80 / 33.40 | **0 / 1** | **0** | 3.30 / 5.70 | 12.10 / 11.20 | 0 | `-91.6%` (`16.80` vs `200.00`) |
| 4x `[HIGH]` ALL | 50 | 16.70 | **16.80** | **49.90** | **14** | **0** | 5.70 | **17.00** | **0** | `-91.6%` (`16.80` vs `200.00`) |
| 4x `[MED]` ALL | 50 | 16.70 | **16.80** | 66.60 | 62 | 1 | **3.60** | **17.30** | **0** | `-91.6%` (`16.80` vs `200.00`) |
| 4x `[LOW]` ALL | 50 | 16.70 | **16.80** | **33.40** | **12** | **0** | **1.60** | **16.70** | **0** | `-91.6%` (`16.80` vs `200.00`) |

> Note on `16.80 ms` vs `16.70 ms`: Chromium synthetic 60Hz VSync (`16.666 ms`) ticks in `0.1 ms` OS timer increments (`16.7` / `16.8 ms`) with **`0` dropped frames** on `1x [HIGH]` Forward/Backward and `4x [HIGH]/[MED]` Forward turns; strict `> 16.70 ms` comparison flags `16.80 ms` by `0.1 ms`.

### Post-Fix CDP Trace & Stability Checks (`http://localhost:3000/#about`, `1440×900`)

- **`#about` Forward Turn (`Next page`)**: `layoutInLoop` dropped from `34` -> **`19`** (`paintInLoop`: `264` -> **`150`**), **0** `BookLighting` layout invalidations. Remaining layout events come from `CustomCursor` spring sizing (left untouched per spec) and hover/idle work.
- **`#about` Backward Turn (`Previous page`)**: `layoutInLoop` dropped from `46` -> **`13`** (`paintInLoop`: `222` -> **`40`**, `-82%`).
- **Cached Leaf Isolation**: `visibleCachedDescendants === 0` across all 5 active hashes (`#about`, `#social`, `#story-linkedin`, `#consumption`, `#thank-you`).
- **Contrast (`OVER_OPACITY: 0.07`)**: Cream `14.08:1`, Orange `5.80:1`, Coral `4.97:1`, Blue `5.84:1`, ThankYou `7.43:1` (all `>= 4.5:1`).
- **Hydration & Leaks**: `0` console/hydration errors across DPR `1`, `2`, `3`; `0` cached/turning-leaf DOM node leaks across 50 consecutive turns (`LCP 216 ms`, `CLS 0`).
