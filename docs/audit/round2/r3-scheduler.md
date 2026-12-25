# R3 — Boot Scheduler (`lib/boot/scheduler.ts`)

## Summary

Added a lightweight, SSR-safe, priority-ordered boot scheduler with an `<= 8ms` per-slice budget to stagger non-critical client initialization after the preloader exits (or after idle/LCP when the preloader is inactive).

- **Implementation:** [lib/boot/scheduler.ts](file:///d:/MSFPortfolio/lib/boot/scheduler.ts)
- **Tests:** [tests/boot-scheduler.test.mjs](file:///d:/MSFPortfolio/tests/boot-scheduler.test.mjs)
- **Dependencies:** none (safe to import from any client component or server module; zero `window`/`document` access at import time).

## API Contract

- `enqueueBootTask({ id, priority, run })`: inserts a task ordered by ascending `priority` (FIFO on ties). Duplicate `id`s are ignored both while queued and after execution. Returns `boolean` (`true` if enqueued).
- `startBootScheduler({ waitForPreloader = true })`:
  - When `waitForPreloader` is `true` and `document.documentElement.dataset.preloader === "on"`, waits for the global `"preloader:done"` event with a `6500ms` safety cap timeout before draining.
  - When the preloader is inactive, waits for `requestIdleCallback` (with `1500ms` timeout, falling back to `setTimeout(0)`).
  - Drains queued tasks in slices of `<= 8ms`, yielding via `scheduler.yield()` when available (falling back to `MessageChannel`, then `setTimeout(0)`). Also yields after any async task resolves.
  - Task errors are isolated so one failure never stalls the remaining queue.
- `resetBootScheduler()`: clears queue, deduplication set, active waiters, and dev boot log (for tests).
- `getBootLog()`: returns a shallow copy of `{ id, priority, startMs, durationMs, status, error? }` entries in development (`window.__bootLog` mirrored), and `[]` in production.

## Exact Mount-Point Priority Order

Lower priority numbers execute first. Each owner should enqueue its non-critical boot work once inside a client effect and trigger `startBootScheduler()` from the root client bootstrapper (or idempotently from the mount site).

| Priority | Task ID | Mount Point | What runs in the task |
| --- | --- | --- | --- |
| `10` | `hero-entrance` | [Hero.tsx](file:///d:/MSFPortfolio/components/Hero.tsx) | Hero entrance choreography / reveal trigger |
| `20` | `custom-cursor` | [CustomCursor.tsx](file:///d:/MSFPortfolio/components/CustomCursor.tsx) | Pointer listener registration & cursor loop startup |
| `30` | `hero-shader` | [HeroShader.tsx](file:///d:/MSFPortfolio/components/hero/HeroShader.tsx) | WebGL hero shader compilation & canvas mount |
| `40` | `hero-tags` | [HeroTagsMount.tsx](file:///d:/MSFPortfolio/components/hero/HeroTagsMount.tsx) | Hero tag physics / pointer spawner startup |
| `50` | `gsap-scrolltrigger` | [lib/gsap](file:///d:/MSFPortfolio/lib/gsap) | GSAP `ScrollTrigger` registration & initial `refresh()` |
| `60` | `activity-hydration` | [ActivitySection.tsx](file:///d:/MSFPortfolio/components/ActivitySection.tsx) | Deferred activity tabs/rings client hydration |
| `70` | `story-textures-decode` | [StorySection.tsx](file:///d:/MSFPortfolio/components/story/StorySection.tsx) | Offscreen image/texture `decode()` for book spreads |
| `80` | `projects-ring` | [ProjectsSection.tsx](file:///d:/MSFPortfolio/components/projects/ProjectsSection.tsx) / [CylinderRing.tsx](file:///d:/MSFPortfolio/components/projects/CylinderRing.tsx) | 3D cylinder ring geometry & drag listener initialization |

## Usage Pattern

```ts
import { enqueueBootTask, startBootScheduler } from "@/lib/boot/scheduler";

// Inside useEffect in each owning client component:
enqueueBootTask({
  id: "hero-shader",
  priority: 30,
  run: () => initHeroShader(),
});
void startBootScheduler();
```

## Verification

Command: `node --test tests/boot-scheduler.test.mjs` (Node v24.14.0)

- Result: `5` passed, `0` failed, `0` skipped (`278.1903ms`).
- Covered:
  1. Ascending priority ordering with FIFO tie-breaking.
  2. Duplicate-id deduplication before and after execution.
  3. Yielding via `scheduler.yield()` when slice budget exceeds `8ms`.
  4. Error isolation (subsequent tasks still execute; failure recorded in `getBootLog()`).
  5. Preloader gating when `document.documentElement.dataset.preloader === "on"` until `"preloader:done"` fires.

Note: `node --test` emitted `[MODULE_TYPELESS_PACKAGE_JSON]` warning because `package.json` does not set `"type": "module"`. Tests pass cleanly without altering `package.json`.
