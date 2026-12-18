# GSAP & Hero Shader Guide

Practical reference for the GSAP motion primitives (`@/lib/gsap/*`), the Magnetic Resume button (`Navbar`), and the WebGL Hero Shader (`#home`), plus the dev sandbox at `/dev/hero-shader-lab`.

---

## Architecture

| Module | Purpose | ScrollTrigger |
| --- | --- | --- |
| `lib/gsap/core.ts` | Registers `useGSAP` with `gsap` for lightweight UI motion (`Navbar` / `Magnetic`) | **No** (excluded from initial nav chunk) |
| `lib/gsap/register.ts` | Registers `useGSAP` + `ScrollTrigger` for the lazy-loaded Hero shader canvas | **Yes** (deferred via `dynamic(..., { ssr: false })`) |
| `lib/gsap/media.ts` | Safe `matchMedia` helpers (`MEDIA_QUERIES.MAGNETIC_ACTIVE`, `canUseMagnetic`, `prefersReducedMotion`, `isFinePointer`) | — |
| `hooks/useMagnetic.ts` | GPU-only (`x`, `y`) magnetic pull & elastic settle hook | — |
| `components/ui/Magnetic.tsx` + `magnetic.css` | Stationary compensated hit-zone wrapper (`padding` + negative `margin`) | — |
| `components/hero/HeroShader.tsx` | Post-LCP capability gate (`requestIdleCallback`) that mounts `HeroShaderCanvas` | Lazy |
| `lib/hero-shader/*` | Raw WebGL1/2 shaders, config, palette reader, capability probe, quality governor, renderer | — |

### Guardrails
- Keep all `gsap` imports scoped to `@/lib/gsap/core` or `@/lib/gsap/register`.
- **Never** set global `gsap.defaults(...)`, **never** alter `gsap.ticker.lagSmoothing(...)`, and **never** add smooth-scroll libraries (`Lenis` / `ScrollSmoother`).
- All GSAP instances use `useGSAP(..., { scope, revertOnUpdate: true })` and `gsap.matchMedia()` so triggers, listeners, and inline transforms clean up on unmount or media-query change.

---

## Tuning the Magnetic Resume Button

Configured in [`hooks/useMagnetic.ts`](../hooks/useMagnetic.ts) and [`components/ui/Magnetic.tsx`](../components/ui/Magnetic.tsx):

| Prop / Constant | Default | Effect |
| --- | --- | --- |
| `strength` | `0.35` | Pointer delta multiplier applied toward cursor |
| `paddingX` / `maxX` | `12` (`±12px`) | Horizontal translation clamp (`maxX` defaults to `paddingX`) |
| `maxY` | `8` (`±8px`) | Vertical translation clamp |
| `innerFactor` | `0.5` | Inner label/icon parallax ratio (`0.5×` of outer pill `x`/`y`) |
| `zonePadding` | `20` (`20px`) | Stationary hit-area padding + matching `-20px` margin (zero layout shift) |

### Interaction & Safety Notes
- **Hit-area safety:** `.magnetic-zone` stays stationary while `buttonRef` shifts (`±12px` X / `±8px` Y). Keeping `zonePadding >= maxX` prevents pointer-leave jitter at the button edge.
- **Zero layout thrashing:** `getBoundingClientRect()` runs only on `pointerenter` and `resize`; `pointermove` writes GPU `x`/`y` tweens (`duration: 0.45`, `ease: "power3.out"`, `overwrite: "auto"`).
- **Elastic reset:** `pointerleave` / `pointercancel` animates `[button, inner]` back to `(0, 0)` over `0.9s` with `elastic.out(1, 0.35)`.
- **Input & accessibility gating:** Active only when `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)` matches, and explicitly ignores `touch` / `pen` pointer events.

---

## Tuning the Hero Shader

Global constants live in [`lib/hero-shader/config.ts`](../lib/hero-shader/config.ts):

```ts
export const HERO_SHADER_MODE: HeroShaderMode = "background";
export const HERO_SHADER_MAX_DPR = 1.5;
export const HERO_SHADER_IDLE_FPS = 30;
export const HERO_SHADER_SCALE_BY_QUALITY = { 0: 0.5, 1: 0.75, 2: 1.0 } as const;
```

### Background Shader (`lib/hero-shader/shaders/background.ts`)
- **Idle speed:** `uTime * 0.04` drives a slow domain-warped fBm flow.
- **Low-contrast palette lock:** `lib/hero-shader/palette.ts` reads `--bg`, `--ink`, and `--accent` at runtime; the fragment ramp stays within **±6% luminance** around `uBg` (`#FAF7F2`) so `#14110F` hero typography maintains `>12:1` contrast.
- **Octaves by quality:** `uQuality >= 1.5` runs `3` fBm octaves (`2` High), `>= 0.5` runs `2` (`1` Med), and `0` runs `1` (`0` Low).
- **Scroll response:** `uProgress` (`0..1`) increases warp amplitude and smoothly fades alpha out as the hero scrolls into `#skills`; `uVelocity` (`-1..1`) stretches noise vertically and adds directional chromatic fringe.

### ScrollTrigger Velocity Decay & Quality Governor
- **Capability gate (`lib/hero-shader/capabilities.ts`):** Skips WebGL if unsupported, `prefers-reduced-motion: reduce`, or `navigator.connection.saveData` is active. Selects initial quality (`0`/`1`/`2`) from `hardwareConcurrency`, `deviceMemory`, and mobile viewport width.
- **Scroll velocity smoothing:** ScrollTrigger drives `setProgress(p)` (`0..1`) and feeds smoothed, decaying scroll velocity (`setVelocity(v)` clamped to `-1..1`) so bursts settle cleanly back to `0` at idle (`HERO_SHADER_IDLE_FPS = 30`).
- **One-way Quality Governor (`lib/hero-shader/governor.ts`):** `createShaderGovernor(initialQuality)` samples the first `60` active frame deltas (ignoring background-tab outliers `> 200ms`). If mean frame time exceeds `20ms`, quality steps down once (`2 -> 1` or `1 -> 0`) and never oscillates back up.

---

## `"background"` vs `"portrait"` Mode

- **Default (`"background"`):** Renders only the atmospheric cream field behind the static/interactive DOM hero layers.
- **Why `"portrait"` stays off by default:** `components/HeroPortrait.tsx` already drives interactive mouse parallax/3D tilt (`will-change-transform` + Framer Motion spring transforms) alongside `components/PortraitParticles.tsx`. `lib/hero-shader/portraitPlane.ts` inspects the portrait DOM; when JS parallax or particle overlays are active, `"portrait"` mode is skipped so WebGL never double-renders or fights `HeroPortrait`.
- **Testing `"portrait"` mode safely:** Use `/dev/hero-shader-lab` (dev-only, `notFound()` in production). Switching Mode to `portrait` loads `/portrait.png` (`siteData.portrait.src`) into an `<img>` texture and lets you scrub `uProgress`, `uVelocity` (wave displacement, vertical RGB split, and `|v| > 0.6` halftone threshold), `uTime` freeze, `Quality` (`0`/`1`/`2`), and `WEBGL_lose_context` recovery alongside the isolated `<Magnetic>` sandbox.
