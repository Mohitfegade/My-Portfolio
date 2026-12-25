# Round 2 Main-Thread Attribution Report (`longtasks.md`)

- **Source data:** [`docs/audit/round2/before/report.json`](file:///d:/MSFPortfolio/docs/audit/round2/before/report.json) & [`report.md`](file:///d:/MSFPortfolio/docs/audit/round2/before/report.md)
- **Generated:** 2026-12-25T04:14:55.344Z
- **Test conditions:** Slow 4G (1.6 Mbps down, 750 kbps up, 150 ms RTT), 4× CPU throttling, cache disabled, 8 s capture window.
- **Note on `preloaderDoneMs`:** In `report.json`, `preloader:done` fired at **`4344.9ms`** on `desktop-repeat-visit` and **`6794.5ms`** on `mobile-repeat-visit`. It was `null` on `desktop-first-visit` and `mobile-first-visit` because first-visit preloader playback had **not finished within the 8 s capture window** (in `desktop-first-visit`, the preloader overlay/video `div.fixed.inset-0` was only added to the DOM at `7190–7191ms`). On `/?nopreload`, the preloader is intentionally bypassed (`null` is expected).

---

## 1. Chunk-to-Source Module Attribution (`.next/static/chunks/`)

| Chunk File | Size | Cumulative Script Self Time (all 6 scenarios) | Calls | Compiled Source / Library |
| --- | ---: | ---: | ---: | --- |
| `1xjxc2fgo7fd3.js` | 229.0 KB | **9,345.4 ms** (desk: 6,981.7 ms, mob: 2,363.7 ms) | 93 | **React 19 DOM + Scheduler**. `E` = `MessagePort.onmessage` (`performWorkUntilDeadline` work loop); `lX` = React delegated DOM event dispatcher (`#document.onload`, `#document.onanimationiteration`). |
| `3zruvx_ffrsp_.js` | 0.3 KB | **340.7 ms** (mob: 340.7 ms) | 1 | **Next.js `HeadManagerContext`** (`createContext({})`). Tiny 300-byte chunk; 340.7 ms on `mobile-first-visit` is a classic-script evaluation stall triggered synchronously in the module graph under 4× CPU. |
| `0qhkt0mb7tqrf.js` | 28.7 KB | **216.3 ms** (desk: 216.3 ms) | 6 | **Footer Wordmark + Contact Form**. Contains `useFitFontSize` (`requestAnimationFrame` + `ResizeObserver` + `document.fonts.ready` + `loadingdone`), which calls `getComputedStyle` → `getBoundingClientRect().width` → mutates `style.fontSize` → `getBoundingClientRect().width` → `removeProperty` (forced synchronous layout thrash). |
| `/` (inline document) | — | **168.7 ms** (desk: 33.6 ms, mob: 135.1 ms) | 10 | **Next.js SSR streaming inline scripts & `$RV` Suspense reveal callback** (queued via `FrameRequestCallback` / `setTimeout`). |
| `0-9r_x_2mywru.js` | 72.3 KB | **160.9 ms** (desk: 160.9 ms) | 4 | **Hero (`data-hero-shader`, `data-hero-handoff`, portrait fallback), `CustomCursor` (`data-custom-cursor`), & Activity Badges**. The `onload` handler on `IMG[src="/_next/image?url=%2Fportrait.png&w=384&q=75"]` costs **43.3–65.4 ms** per desktop load. |
| `1z6u4yw254vkc.js` | 149.3 KB | **142.2 ms** (desk: 134.6 ms, mob: 7.6 ms) | 15 | **Framer Motion**. `s` = `FrameRequestCallback` animation loop; `aq` / `u` = `Animation.onfinish` listeners. |
| `turbopack-27u243h3tbor7.js` | 11.5 KB | **64.3 ms** (desk: 27.8 ms, mob: 36.5 ms) | 5 | **Turbopack runtime** (module bootstrap/loader). |
| `1wbp2j17gz1k7.js` | 26.9 KB | **23.0 ms** (desk: 23.0 ms) | 3 | **Projects Ring (WebGL / 3D carousel)** (`data-project-card`, `EXT_texture_filter_anisotropic`, `webglcontextlost`). `b` = `FrameRequestCallback`. |
| `2lajk1ngbstpq.js` | 42.5 KB | **22.5 ms** (desk: 22.5 ms) | 1 | **GSAP ScrollTrigger**. `bK` = `DOMWindow.onload` handler (`ScrollTrigger.refresh()`). |
| `2-26f0vbki4rs.js` | 24.4 KB | **19.6 ms** (desk: 19.6 ms) | 2 | **Preloader + Hero Shader WebGL + `useReportWebVitals`** (`data-preloader-overlay`, `experimental-webgl`). |
| `1_nedjwgk2y0n.js` | 37.5 KB | **5.3 ms** (mob: 5.3 ms) | 1 | **Activity / shared UI chunk**. |

> **Key attribution insight:** `1xjxc2fgo7fd3.js` (`E` / `MessagePort.onmessage`) accounts for **9,345.4 ms** (88% of all attributed script self time across scenarios). Because it is React 19's scheduler work loop, the cost is **not** a bug in React itself—it is the **size and breadth of the initial client hydration & commit tree** (Framer Motion, Hero shader, Projects WebGL ring, Footer Wordmark layout measurement, Book/Contact, Activity tabs, Custom Cursor) executing back-to-back on the main thread right after JS chunks finish arriving.

---

## 2. Top 15 Offenders (Ranked)

### A. Top 15 Individual LoAF Script Invocations (by self `duration`)

| # | Self Duration | LoAF Blocking | Scenario | Timestamp (`ms`) | Script URL & Function / Invoker | During Preloader? |
| ---: | ---: | ---: | --- | ---: | --- | --- |
| 1 | **1,027.9 ms** | 1,108.2 ms | `desktop-first-visit` | `6198.9` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) — React hydration/commit | Likely yes (`preloaderDone` = `null`, overlay added at `7190ms`) |
| 2 | **947.3 ms** | 1,030.3 ms | `desktop-nopreload` | `6203.6` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) — React hydration/commit | N/A (bypassed) |
| 3 | **691.9 ms** | 776.6 ms | `desktop-repeat-visit` | `6287.7` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) — React hydration/commit | No (`preloaderDone` = `4344.9ms`) |
| 4 | **622.6 ms** | 583.3 ms | `desktop-first-visit` | `3554.3` | `1xjxc2fgo7fd3.js:<anon>` (classic-script eval) — React 19 DOM parse/init | Likely yes (`preloaderDone` = `null`) |
| 5 | **504.6 ms** | 720.5 ms | `desktop-repeat-visit` | `3337.7` | `1xjxc2fgo7fd3.js:<anon>` (classic-script eval) — React 19 DOM parse/init | **YES** (`< 4344.9ms`) |
| 6 | **484.8 ms** | 447.9 ms | `mobile-nopreload` | `6046.6` | `1xjxc2fgo7fd3.js:<anon>` (classic-script eval) — React 19 DOM parse/init | N/A (bypassed) |
| 7 | **460.2 ms** | 426.3 ms | `mobile-repeat-visit` | `6247.1` | `1xjxc2fgo7fd3.js:<anon>` (classic-script eval) — React 19 DOM parse/init | **YES** (`< 6794.5ms`) |
| 8 | **458.5 ms** | 688.2 ms | `desktop-nopreload` | `3275.5` | `1xjxc2fgo7fd3.js:<anon>` (classic-script eval) — React 19 DOM parse/init | N/A (bypassed) |
| 9 | **340.7 ms** | 300.0 ms | `mobile-first-visit` | `3324.7` | `3zruvx_ffrsp_.js:<anon>` (classic-script eval) — `HeadManagerContext` | Likely yes (`preloaderDone` = `null`) |
| 10 | **207.5 ms** | 169.9 ms | `desktop-first-visit` | `5969.8` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) | Likely yes (`preloaderDone` = `null`) |
| 11 | **192.5 ms** | 155.1 ms | `desktop-repeat-visit` | `6045.8` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) | No (`> 4344.9ms`) |
| 12 | **183.6 ms** | 145.1 ms | `desktop-nopreload` | `5990.4` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) | N/A (bypassed) |
| 13 | **178.7 ms** | 129.3 ms | `desktop-repeat-visit` | `4565.5` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) | No (`> 4344.9ms`) |
| 14 | **162.4 ms** | 112.8 ms | `mobile-first-visit` | `7879.5` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) | Unknown (near 8 s end) |
| 15 | **139.4 ms** | 89.4 ms | `mobile-nopreload` | `6929.6` | `1xjxc2fgo7fd3.js:E` (`MessagePort.onmessage`) | N/A (bypassed) |

### B. Top 15 Aggregated Script::Function Offenders (by total self time across all 6 scenarios)

| # | Total Self Time | Invocations | Max Single | Preloader Hits (repeat visits) | Script & Function | Compiled Module |
| ---: | ---: | ---: | ---: | ---: | --- | --- |
| 1 | **6,762.7 ms** | 82 | 1,027.9 ms | 3 | `1xjxc2fgo7fd3.js :: E` (`event-listener`) | React 19 Scheduler (`MessagePort.onmessage`) |
| 2 | **2,530.7 ms** | 5 | 622.6 ms | 2 | `1xjxc2fgo7fd3.js :: <anon>` (`classic-script`) | React 19 DOM bundle evaluation |
| 3 | **340.7 ms** | 1 | 340.7 ms | 0 | `3zruvx_ffrsp_.js :: <anon>` (`classic-script`) | Next.js `HeadManagerContext` |
| 4 | **216.3 ms** | 6 | 63.3 ms | 0 | `0qhkt0mb7tqrf.js :: <anon>` (`user-callback`) | Footer Wordmark `useFitFontSize` rAF layout thrash |
| 5 | **152.5 ms** | 3 | 65.4 ms | 0 | `0-9r_x_2mywru.js :: <anon>` (`event-listener`) | Hero portrait `<img>` `onload` handler |
| 6 | **132.0 ms** | 7 | 69.3 ms | 1 | `/ :: <anon>` (`classic-script`) | Inline SSR streaming bootstrap |
| 7 | **77.0 ms** | 6 | 23.9 ms | 0 | `1z6u4yw254vkc.js :: s` (`user-callback`) | Framer Motion rAF tick |
| 8 | **64.3 ms** | 5 | 19.5 ms | 1 | `turbopack-27u243h3tbor7.js :: <anon>` (`classic-script`) | Turbopack module loader |
| 9 | **52.0 ms** | 6 | 9.9 ms | 2 | `1xjxc2fgo7fd3.js :: lX` (`event-listener`) | React delegated DOM events (`onload` / `onanimationiteration`) |
| 10 | **36.7 ms** | 3 | 21.3 ms | 1 | `/ :: $RV` (`user-callback`) | Next.js Suspense boundary reveal |
| 11 | **34.5 ms** | 4 | 11.6 ms | 0 | `1z6u4yw254vkc.js :: aq` (`event-listener`) | Framer Motion `Animation.onfinish` |
| 12 | **26.7 ms** | 4 | 8.5 ms | 2 | `<empty> :: <anon>` (`user-callback`) | `PerformanceObserver` / `FontFaceSet` callback |
| 13 | **23.1 ms** | 4 | 6.2 ms | 0 | `1z6u4yw254vkc.js :: u` (`event-listener`) | Framer Motion `Animation.onfinish` |
| 14 | **23.0 ms** | 3 | 8.8 ms | 0 | `1wbp2j17gz1k7.js :: b` (`user-callback`) | Projects Ring WebGL rAF |
| 15 | **22.5 ms** | 1 | 22.5 ms | 0 | `2lajk1ngbstpq.js :: bK` (`event-listener`) | GSAP `ScrollTrigger` `DOMWindow.onload` refresh |

### C. Top Non-Script / Style-and-Layout LoAF Blocking Frames (for context)

Several of the largest **blocking** frames have short script self times (6–27 ms) because the remaining 1.6–2.6 s is **HTML parsing, style recalculation, layout, and paint** triggered immediately after `$RV` (Suspense reveal) or initial document parse:

- `mobile-repeat-visit` @ `2569.0ms`: **`2,638.2ms` blocking** (`2,712.9ms` total) — `/:$RV` (`TimerHandler:setTimeout`, 9.4 ms) **[DURING PRELOADER]**
- `mobile-nopreload` @ `2623.5ms`: **`2,251.6ms` blocking** (`2,327.4ms` total) — `/?nopreload:$RV` (`TimerHandler:setTimeout`, 6.6 ms)
- `mobile-first-visit` @ `3888.8ms`: **`2,223.1ms` blocking** (`2,315.9ms` total) — `/:$RV` (`TimerHandler:setTimeout`, 6.0 ms) + `/:<anon>` (26.8 ms)
- `desktop-first-visit` @ `409.6ms`: **`1,632.4ms` blocking** (`2,834.5ms` total) — `/:$RV` (`FrameRequestCallback`, 21.3 ms)

---

## 3. First-Visit vs Repeat-Visit vs `/?nopreload` Comparison

| Scenario | FCP (ms) | LCP (ms) | `preloader:done` (ms) | Long Tasks (count / total ms) | LoAF (count / total blocking ms) | Peak Long Task (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Desktop First Visit** | 3,380 | 3,380 | `null` (>8 s) | 14 / **4,618 ms** | 15 / **3,937.7 ms** | 1,213 ms (`@2082.6ms`) |
| **Desktop Repeat Visit** | 1,556 | 1,808 | **4,344.9** | 14 / **2,978 ms** | 21 / **3,333.2 ms** | 692 ms (`@6299.3ms`) |
| **Desktop `/?nopreload`** | 1,776 | 1,776 | `null` (bypass) | 13 / **2,875 ms** | 23 / **3,458.2 ms** | 947 ms (`@6216.4ms`) |
| **Mobile First Visit** | 1,624 | 1,796 | `null` (>8 s) | 8 / **1,611 ms** | 20 / **4,267.2 ms** | 347 ms (`@2166.7ms`) |
| **Mobile Repeat Visit** | 1,928 | 1,928 | **6,794.5** | 8 / **1,225 ms** | 16 / **4,508.2 ms** | 469 ms (`@6260.7ms`) |
| **Mobile `/?nopreload`** | 1,960 | 1,960 | `null` (bypass) | 9 / **1,359 ms** | 16 / **4,372.6 ms** | 493 ms (`@6076.1ms`) |

### Key Takeaways from the Comparison

1. **Preloader is not the main CPU culprit — hydration & initial render are.** Compare `desktop-repeat-visit` (`2,978 ms` LT / `3,333.2 ms` LoAF blocking) vs `desktop-nopreload` (`2,875 ms` LT / `3,458.2 ms` LoAF blocking): they are within ~3.5% of each other. On mobile, `mobile-repeat-visit` (`4,508.2 ms` LoAF blocking) and `mobile-nopreload` (`4,372.6 ms` LoAF blocking) show the exact same pattern.
2. **Desktop First Visit pays an extra ~1,640 ms long-task penalty** (`4,618 ms` vs `2,978 ms` repeat) and **2× worse FCP** (`3,380 ms` vs `1,556 ms`). The extra penalty hits in the initial `409.6ms–4193ms` window: the `2,834.5ms` initial LoAF (containing the `1,213 ms` and `425 ms` long tasks) delays FCP from `~1.55s` to `3.38s`.
3. **Both desktop and mobile hit a predictable hydration wave at ~6.0–6.3 s** regardless of preloader state:
   - Desktop: `1xjxc2fgo7fd3.js:E` blocks for **1,027.9 ms** (first), **947.3 ms** (nopreload), **691.9 ms** (repeat) at `6.2–6.3s`.
   - Mobile: `1xjxc2fgo7fd3.js:<anon>` evaluates for **484.8 ms** (nopreload) and **460.2 ms** (repeat) at `6.0–6.2s`, followed by repeated `E` ticks (`117–162 ms`) through `8.2s`.
4. **The `~6.2s` desktop frame stacks 4 independent components back-to-back** inside a single `1,193.6ms` frame (`desktop-first-visit`):
   1. `1xjxc2fgo7fd3.js:E` — React commit/hydration (`1,027.9 ms`)
   2. `0qhkt0mb7tqrf.js:<anon>` — Footer Wordmark forced-layout rAF (`55.0 ms` + `14.4 ms`)
   3. `1z6u4yw254vkc.js:s` — Framer Motion rAF (`14.5 ms`)
   4. `2-26f0vbki4rs.js:<anon>` — Preloader/Hero shader rAF (`9.1 ms`)
   5. `1wbp2j17gz1k7.js:b` — Projects Ring WebGL rAF (`8.4 ms`)

---

## 4. Preloader-Overlap Flags (Heavy Tasks Before `preloader:done`)

### Confirmed Overlap on Repeat Visits (measured `preloaderDoneMs`)

- **`desktop-repeat-visit` (`preloaderDoneMs = 4344.9ms`):** **4 long tasks (`1,179 ms`)** and **12 LoAF frames (`1,928.9 ms` blocking)** execute **during** preloader playback:
  - `@387.3ms` — `1,129.6 ms` dur / `147.5 ms` blocking (`no-script`, parse/layout)
  - `@1525.4ms` — `170.9 ms` dur / `112.1 ms` blocking (`no-script`)
  - `@1711.6ms` — `296.2 ms` dur / `222.1 ms` blocking (`FontFaceSet.onloadingdone`, 6.4 ms + layout/paint)
  - `@2210.5ms` — `307.4 ms` dur / `193.6 ms` blocking (`PerformanceObserverCallback`, inline script)
  - `@2597.4ms` — `209.0 ms` dur / `156.2 ms` blocking (`no-script`)
  - `@2816.9ms` — `432.7 ms` dur / `356.8 ms` blocking (`no-script`, largest early style/layout spike)
  - `@3337.7ms` — **`826.0 ms` dur / `720.5 ms` blocking** (`1xjxc2fgo7fd3.js:<anon>`, `504.6 ms` + `lX`, `8.4 ms`) — **single biggest script hit during desktop preloader**
  - `@4176.6ms` — `122.6 ms` dur / `0 ms` blocking (`1xjxc2fgo7fd3.js:E`, `10.8 ms`)
  - `@4310.3ms` — `100.1 ms` dur / `0 ms` blocking (`1xjxc2fgo7fd3.js:E`, `12.3 ms`)

- **`mobile-repeat-visit` (`preloaderDoneMs = 6794.5ms`):** **3 long tasks (`687 ms`)** and **11 LoAF frames (`4,224.9 ms` blocking — 93.7% of all mobile repeat blocking!)** execute **during** preloader playback:
  - `@407.2ms` — `1,454.6 ms` dur / `481.6 ms` blocking (`no-script`, initial parse/layout)
  - `@2284.5ms` — `187.9 ms` dur / `136.4 ms` blocking (`no-script`)
  - `@2569.0ms` — **`2,712.9 ms` dur / `2,638.2 ms` blocking** (`/:$RV` `setTimeout`, 9.4 ms + massive paint/layout stall) — **single worst blocking frame in the entire audit**
  - `@5418.7ms` — `587.5 ms` dur / `432.6 ms` blocking (`no-script`)
  - `@6247.1ms` — **`496.6 ms` dur / `426.3 ms` blocking** (`1xjxc2fgo7fd3.js:<anon>`, `460.2 ms` + `lX`, `8.2 ms`)

### First Visits (`preloaderDoneMs = null`, exceeded 8 s window)

- On `desktop-first-visit`, **4 long tasks (`2,418 ms`)** occur inside the `0–4,345ms` repeat-preloader window (plus the `1,027.9 ms` hydration task at `6,198.9ms`, *before* the preloader overlay is even mounted at `7,190ms`).
- On `mobile-first-visit`, **5 long tasks (`1,246 ms`)** occur inside the `0–6,795ms` repeat-preloader window, including `3zruvx_ffrsp_.js` (`340.7 ms` at `3,324.7ms`) and the `2,223.1ms` blocking `$RV` frame at `3,888.8ms`.

---

## 5. Surgical Recommendations (by Owner)

### For R3 (Code-Splitting / Hydration & Below-the-Fold Deferral)
1. **Shrink the `~6.2s` `1xjxc2fgo7fd3.js:E` commit wave (692–1,028 ms on desktop):**
   - Defer mounting/hydration of below-the-fold heavy client islands behind `IntersectionObserver` or `next/dynamic` (`ssr: false` where SEO isn't needed): **Projects Ring WebGL (`1wbp2j17gz1k7.js`)**, **Book/Stamps + Audio**, **Activity Tabs**, and **Footer Wordmark (`0qhkt0mb7tqrf.js`)**.
   - Avoid kicking off Framer Motion mount animations (`1z6u4yw254vkc.js`), Hero shader WebGL (`2-26f0vbki4rs.js`), and Projects Ring WebGL (`1wbp2j17gz1k7.js`) in the **same animation frame** as initial React hydration commit.
2. **Eliminate the synchronous `HeadManagerContext` / module-graph stall (`3zruvx_ffrsp_.js`, 340.7 ms on mobile-first-visit):** Check why this 300-byte chunk sits on the critical synchronous path during mobile startup (likely bundled/evaluated right behind a larger suspended chunk or preloader barrier).

### For R5 (Layout Thrash, Animation & Image Decode)
1. **Fix `useFitFontSize` forced synchronous layout in Footer Wordmark (`0qhkt0mb7tqrf.js`, 55.0–63.3 ms per call, 216.3 ms total):**
   - Do **not** run `getComputedStyle` → `getBoundingClientRect()` → mutate `style.fontSize` → `getBoundingClientRect()` on initial mount while the footer is off-screen.
   - Gate the `ResizeObserver` and `document.fonts.ready` / `loadingdone` measurement behind `inView` (it already has an `inView` hook `(0, k.t)(l, { threshold: .1 })` in the same component!).
   - Also coalesce font-swap re-measurements with a single rAF guard (cancel any pending rAF before scheduling a new one).
2. **Profile/lighten Hero portrait `onload` handler (`0-9r_x_2mywru.js`, 43.3–65.4 ms):** Ensure the `onload` callback doesn't trigger synchronous React state updates/style recalculations across the entire hero subtree when `portrait.png` swaps from `attr:src` to loaded.
3. **Avoid Framer Motion / ScrollTrigger overlap during preloader:** Notice `2lajk1ngbstpq.js:bK` (`ScrollTrigger.refresh()`) fires on `DOMWindow.onload` (`22.5 ms`), and `1z6u4yw254vkc.js` (`s`, `aq`, `u`) runs immediately during the `6.2–7.5s` hydration settle. Defer non-visible `ScrollTrigger.refresh()` to `requestIdleCallback` or after `preloader:done`.

### For S-owners (Preloader / Hero / Media & Initial HTML Size)
1. **Break up the `2.2–2.6s` mobile `$RV` Suspense-reveal frame (`mobile-repeat-visit` @ `2569ms`, `mobile-nopreload` @ `2623ms`, `mobile-first-visit` @ `3888ms`):**
   - On Slow 4G + 4× CPU, React's `$RV` reveal flushes a huge chunk of server-rendered DOM/styles in one task while the preloader is trying to paint. Use `content-visibility: auto; contain-intrinsic-size: ...` on below-the-fold sections (Projects, Book, Activity, Footer) so the browser skips style/layout/paint work for off-screen subtrees during initial reveal and preloader playback.
2. **Preloader asset timing (`desktop-first-visit` video added at `7191ms`):** On first visit under Slow 4G, the preloader overlay/video itself isn't even attached until `7.2s`, leaving `preloader:done` unreached past `8s`. Ensure the preloader's visual fallback (solid frame / poster) paints immediately without waiting for heavy hydration or video JS, and pause/skip heavy main-thread hydration work until the hero/preloader frame is stable.
