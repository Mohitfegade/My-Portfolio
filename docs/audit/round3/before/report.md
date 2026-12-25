# Round 2 Visual Stability Report

- **Generated:** 2026-12-25T04:29:54.607Z
- **URL:** http://localhost:3005
- **Throttling:** Slow 4G (1.6 Mbps down, 750 kbps up, 150ms RTT), 4× CPU, cache disabled
- **Capture interval:** 100ms (max 60 frames / 8s)

## Scenario Summary

| Scenario | Frames | FCP (ms) | LCP (ms) | CLS | Pop-ins | Font Swaps (after FCP) | Outside Spikes | Flickers | Long Tasks (ms) | LoAF Blocking (ms) | Preloader Done (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop First Visit | 9 | 3224 | 3224 | 0 | 12 | 5 (5) | 0 | 0 | 23 (4538) | 16 (3184) | n/a |
| Desktop Repeat Visit | 13 | 1856 | 1856 | 0 | 11 | 5 (2) | 2 | 0 | 24 (3298) | 22 (2250) | 3318.6 |
| Desktop No-Preload (?nopreload) | 13 | 1604 | 1604 | 0 | 12 | 5 (2) | 4 | 0 | 23 (3251) | 21 (2532) | n/a |
| Mobile First Visit | 7 | 1524 | 1524 | 0 | 0 | 9 (6) | 0 | 0 | 8 (1313) | 15 (3490) | n/a |
| Mobile Repeat Visit | 8 | 1504 | 1504 | 0 | 7 | 9 (6) | 2 | 0 | 15 (1947) | 16 (3874) | 5143.5 |
| Mobile No-Preload (?nopreload) | 9 | 1520 | 1520 | 0 | 12 | 9 (6) | 2 | 0 | 13 (3232) | 19 (3324) | n/a |

## Ranked Worst Offenders

### Top Layout Shifts
- None detected.

### Top Pop-In Events (after FCP)
- **[mobile-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `8727.4ms` (+7223.4ms after FCP) via `attr:style`
- **[desktop-nopreload]** `#home > canvas.pointer-events-none.absolute` (canvas, 100% vp) at `8108ms` (+6504ms after FCP) via `added`
- **[mobile-nopreload]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `7908.1ms` (+6388.1ms after FCP) via `attr:style`
- **[mobile-nopreload]** `body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2) > div.absolute.inset-0:nth-of-type(1) > video.h-full.w-full` (video, 100% vp) at `7642.2ms` (+6122.2ms after FCP) via `added-media`
- **[mobile-nopreload]** `html.gaEpZa_variable.nUDhwG_variable > body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2)` (div, 100% vp) at `7641.8ms` (+6121.8ms after FCP) via `added`
- **[desktop-repeat-visit]** `#home > canvas.pointer-events-none.absolute` (canvas, 100% vp) at `7908.9ms` (+6052.9ms after FCP) via `added`
- **[desktop-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2)` (div, 100% vp) at `7174.1ms` (+5318.1ms after FCP) via `added`
- **[desktop-nopreload]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `6481.6ms` (+4877.6ms after FCP) via `attr:style`
- **[desktop-first-visit]** `#home > canvas.pointer-events-none.absolute` (canvas, 100% vp) at `8020.6ms` (+4796.6ms after FCP) via `added`
- **[desktop-nopreload]** `body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2) > div.absolute.inset-0:nth-of-type(1) > video.h-full.w-full` (video, 100% vp) at `6239.6ms` (+4635.6ms after FCP) via `added-media`
- **[desktop-nopreload]** `html.gaEpZa_variable.nUDhwG_variable > body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2)` (div, 100% vp) at `6239.2ms` (+4635.2ms after FCP) via `added`
- **[desktop-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `6206.9ms` (+4350.9ms after FCP) via `attr:style`
- **[desktop-first-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `6416.6ms` (+3192.6ms after FCP) via `attr:style`
- **[desktop-first-visit]** `body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2) > div.absolute.inset-0:nth-of-type(1) > video.h-full.w-full` (video, 100% vp) at `6147.9ms` (+2923.9ms after FCP) via `added-media`
- **[desktop-first-visit]** `html.gaEpZa_variable.nUDhwG_variable > body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2)` (div, 100% vp) at `6147.1ms` (+2923.1ms after FCP) via `added`

### Top Frame-Diff Spikes (outside preloader transition)
- **[mobile-nopreload]** `4430ms` (from `2110ms`): mean Δ `29.23%`, changed px `45.05%`
- **[desktop-nopreload]** `6549ms` (from `5354ms`): mean Δ `28.91%`, changed px `97.79%`
- **[mobile-nopreload]** `8395ms` (from `7805ms`): mean Δ `27.7%`, changed px `38.74%`
- **[mobile-repeat-visit]** `5963ms` (from `2118ms`): mean Δ `20.96%`, changed px `32.37%`
- **[desktop-repeat-visit]** `6476ms` (from `5387ms`): mean Δ `17.18%`, changed px `32.37%`
- **[desktop-repeat-visit]** `3327ms` (from `2103ms`): mean Δ `12.88%`, changed px `20%`
- **[mobile-repeat-visit]** `8710ms` (from `7731ms`): mean Δ `11.6%`, changed px `25.69%`
- **[desktop-nopreload]** `2746ms` (from `1973ms`): mean Δ `11.21%`, changed px `20.42%`
- **[desktop-nopreload]** `6795ms` (from `6549ms`): mean Δ `8.79%`, changed px `99.89%`
- **[desktop-nopreload]** `8506ms` (from `7633ms`): mean Δ `7.93%`, changed px `12.53%`

### Non-Monotonic Flicker Jumps (disappear-then-reappear)
- None detected.

### Font Swaps After FCP
- **[mobile-repeat-visit]** `Caveat Fallback` normal normal at `5889.4ms` (loadingdone)
- **[mobile-repeat-visit]** `JetBrains Mono Fallback` normal normal at `5889.4ms` (loadingdone)
- **[mobile-repeat-visit]** `Instrument Serif Fallback` normal normal at `5889.4ms` (loadingdone)
- **[mobile-repeat-visit]** `Space Grotesk Fallback` normal normal at `5889.4ms` (loadingdone)
- **[mobile-repeat-visit]** `Instrument Serif` 400 normal at `5889.4ms` (loadingdone)
- **[mobile-repeat-visit]** `Caveat` 400 700 normal at `5889.4ms` (loadingdone)
- **[mobile-first-visit]** `Caveat` 400 700 normal at `5796.6ms` (loadingdone)
- **[mobile-first-visit]** `Instrument Serif Fallback` normal normal at `5796.4ms` (loadingdone)
- **[mobile-first-visit]** `Space Grotesk Fallback` normal normal at `5796.4ms` (loadingdone)
- **[mobile-first-visit]** `Instrument Serif` 400 normal at `5796.4ms` (loadingdone)
- **[mobile-first-visit]** `JetBrains Mono Fallback` normal normal at `5796.1ms` (loadingdone)
- **[mobile-first-visit]** `Caveat Fallback` normal normal at `5795ms` (loadingdone)
- **[desktop-first-visit]** `Caveat` 400 700 normal at `4963.4ms` (loadingdone)
- **[desktop-first-visit]** `Caveat Fallback` normal normal at `4963.3ms` (loadingdone)
- **[desktop-first-visit]** `JetBrains Mono` 100 800 normal at `4963.2ms` (loadingdone)

### Top Long Animation Frames (LoAF)
- **[desktop-first-visit]** `2726.9ms` (blocking `1483.1ms`) at `395.9ms` — http://localhost:3005/:? (12.6ms)
- **[mobile-repeat-visit]** `2170.6ms` (blocking `2107.2ms`) at `2317.5ms` — TimerHandler:setTimeout:$RV (7.4ms)
- **[mobile-first-visit]** `1954.2ms` (blocking `1883.3ms`) at `2405.9ms` — TimerHandler:setTimeout:$RV (8ms)
- **[mobile-nopreload]** `1552.9ms` (blocking `1497.4ms`) at `2316.3ms` — ?nopreload:$RV (1306.1ms)
- **[desktop-repeat-visit]** `1409.2ms` (blocking `419.2ms`) at `355.9ms` — no script
- **[desktop-nopreload]** `1186.5ms` (blocking `130.6ms`) at `344.8ms` — no script
- **[mobile-nopreload]** `1134.4ms` (blocking `85.3ms`) at `350.3ms` — no script
- **[mobile-first-visit]** `1125.3ms` (blocking `91.8ms`) at `362.9ms` — no script
- **[mobile-repeat-visit]** `1111.1ms` (blocking `90.9ms`) at `358.3ms` — no script
- **[mobile-nopreload]** `871.8ms` (blocking `812.6ms`) at `6875.6ms` — 1xjxc2fgo7fd3.js:E (799.6ms)
- **[desktop-first-visit]** `860.5ms` (blocking `800.2ms`) at `5450.7ms` — 1xjxc2fgo7fd3.js:E (737.8ms)
- **[desktop-nopreload]** `828.9ms` (blocking `766.9ms`) at `5558.8ms` — 1xjxc2fgo7fd3.js:E (717.7ms)

### Top Long Tasks
- **[mobile-nopreload]** `1306ms` at `2316.3ms` (self)
- **[desktop-first-visit]** `1031ms` at `2133ms` (self)
- **[mobile-nopreload]** `800ms` at `6883.3ms` (self)
- **[desktop-first-visit]** `738ms` at `5459ms` (self)
- **[desktop-nopreload]** `718ms` at `5569ms` (self)
- **[desktop-repeat-visit]** `478ms` at `5563.5ms` (self)
- **[mobile-first-visit]** `422ms` at `5252.5ms` (self)
- **[desktop-first-visit]** `420ms` at `1679.1ms` (self)
- **[mobile-repeat-visit]** `398ms` at `5401.2ms` (self)
- **[desktop-repeat-visit]** `397ms` at `2915.7ms` (self)
- **[desktop-first-visit]** `391ms` at `3287.5ms` (self)
- **[desktop-repeat-visit]** `334ms` at `8195.7ms` (self)

## Contact Sheets

- [Desktop First Visit](desktop-first-visit/contact-sheet.jpg)
- [Desktop Repeat Visit](desktop-repeat-visit/contact-sheet.jpg)
- [Desktop No-Preload (?nopreload)](desktop-nopreload/contact-sheet.jpg)
- [Mobile First Visit](mobile-first-visit/contact-sheet.jpg)
- [Mobile Repeat Visit](mobile-repeat-visit/contact-sheet.jpg)
- [Mobile No-Preload (?nopreload)](mobile-nopreload/contact-sheet.jpg)
