# Round 2 Visual Stability Report

- **Generated:** 2026-12-25T04:36:33.249Z
- **URL:** http://localhost:3005
- **Throttling:** Slow 4G (1.6 Mbps down, 750 kbps up, 150ms RTT), 4× CPU, cache disabled
- **Capture interval:** 100ms (max 60 frames / 8s)

## Scenario Summary

| Scenario | Frames | FCP (ms) | LCP (ms) | CLS | Pop-ins | Font Swaps (after FCP) | Outside Spikes | Flickers | Long Tasks (ms) | LoAF Blocking (ms) | Preloader Done (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop First Visit | 31 | 1608 | 1608 | 0 | 10 | 3 (0) | 0 | 0 | 28 (3477) | 13 (1973) | n/a |
| Desktop Repeat Visit | 34 | 1620 | 1620 | 0 | 11 | 3 (0) | 3 | 0 | 23 (3228) | 17 (1399) | 2222.2 |
| Desktop No-Preload (?nopreload) | 45 | 1456 | 1656 | 0 | 10 | 3 (0) | 9 | 0 | 34 (2822) | 15 (1041) | n/a |
| Mobile First Visit | 9 | 1464 | 1600 | 0 | 12 | 9 (6) | 0 | 0 | 13 (4004) | 16 (3558) | n/a |
| Mobile Repeat Visit | 11 | 1684 | 1684 | 0 | 13 | 3 (1) | 3 | 0 | 19 (2297) | 19 (1704) | 2591.5 |
| Mobile No-Preload (?nopreload) | 15 | 1556 | 1628 | 0 | 12 | 3 (0) | 5 | 0 | 14 (1791) | 16 (1252) | n/a |

## Ranked Worst Offenders

### Top Layout Shifts
- None detected.

### Top Pop-In Events (after FCP)
- **[desktop-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(4) > div.pointer-events-none.absolute > canvas.pointer-events-none.absolute` (canvas, 100% vp) at `7071.4ms` (+5451.4ms after FCP) via `added`
- **[mobile-first-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(3) > div.pointer-events-none.relative` (div, 100% vp) at `6413.8ms` (+4949.8ms after FCP) via `attr:style`
- **[mobile-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(4) > div.pointer-events-none.absolute > canvas.pointer-events-none.absolute` (canvas, 100% vp) at `6038.1ms` (+4354.1ms after FCP) via `added`
- **[mobile-nopreload]** `#home > div.pointer-events-none.absolute:nth-of-type(3) > div.pointer-events-none.relative` (div, 100% vp) at `5521.2ms` (+3965.2ms after FCP) via `attr:style`
- **[desktop-first-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(3) > div.pointer-events-none.relative` (div, 100% vp) at `5517.2ms` (+3909.2ms after FCP) via `attr:style`
- **[desktop-nopreload]** `#home > div.pointer-events-none.absolute:nth-of-type(3) > div.pointer-events-none.relative` (div, 100% vp) at `5260.2ms` (+3804.2ms after FCP) via `attr:style`
- **[mobile-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(3) > div.pointer-events-none.relative` (div, 100% vp) at `5399.4ms` (+3715.4ms after FCP) via `attr:style`
- **[desktop-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(3) > div.pointer-events-none.relative` (div, 100% vp) at `5238.7ms` (+3618.7ms after FCP) via `attr:style`
- **[mobile-first-visit]** `#home > div.absolute.bottom-0:nth-of-type(6) > div.relative.flex > div.relative.flex` (div, 99% vp) at `6465ms` (+5001ms after FCP) via `attr:style`
- **[mobile-first-visit]** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, 99% vp) at `6168.5ms` (+4704.5ms after FCP) via `attr:style`
- **[mobile-first-visit]** `div.relative.flex > div.relative.flex > div.relative.flex > div.relative.h-full` (div, 99% vp) at `6074.9ms` (+4610.9ms after FCP) via `attr:style`
- **[mobile-first-visit]** `div.relative.flex > div.relative.flex > div.relative.flex > div.relative.h-full` (div, 99% vp) at `6074.7ms` (+4610.7ms after FCP) via `attr:class`
- **[mobile-first-visit]** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, 99% vp) at `5725.3ms` (+4261.3ms after FCP) via `media-load`
- **[mobile-first-visit]** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, 99% vp) at `5712ms` (+4248ms after FCP) via `attr:src`
- **[mobile-nopreload]** `#home > div.absolute.bottom-0:nth-of-type(6) > div.relative.flex > div.relative.flex` (div, 99% vp) at `5675.7ms` (+4119.7ms after FCP) via `attr:style`

### Top Frame-Diff Spikes (outside preloader transition)
- **[mobile-repeat-visit]** `3420ms` (from `1992ms`): mean Δ `34.91%`, changed px `67.15%`
- **[desktop-repeat-visit]** `5194ms` (from `4689ms`): mean Δ `20.1%`, changed px `41.34%`
- **[desktop-repeat-visit]** `2251ms` (from `1711ms`): mean Δ `19.65%`, changed px `35.51%`
- **[mobile-repeat-visit]** `5364ms` (from `4627ms`): mean Δ `19.56%`, changed px `50.84%`
- **[desktop-nopreload]** `8376ms` (from `7963ms`): mean Δ `17.33%`, changed px `33.18%`
- **[mobile-nopreload]** `7600ms` (from `7282ms`): mean Δ `12.91%`, changed px `26.73%`
- **[mobile-nopreload]** `7985ms` (from `7600ms`): mean Δ `11.43%`, changed px `24.65%`
- **[mobile-nopreload]** `6777ms` (from `6524ms`): mean Δ `10.93%`, changed px `18.07%`
- **[desktop-nopreload]** `1940ms` (from `1677ms`): mean Δ `8.79%`, changed px `99.93%`
- **[mobile-nopreload]** `7282ms` (from `6777ms`): mean Δ `8.68%`, changed px `15.68%`
- **[desktop-nopreload]** `7175ms` (from `6611ms`): mean Δ `7.5%`, changed px `15.99%`
- **[desktop-nopreload]** `7571ms` (from `7175ms`): mean Δ `6.84%`, changed px `16.73%`
- **[desktop-nopreload]** `6226ms` (from `6054ms`): mean Δ `5.79%`, changed px `11.63%`
- **[desktop-nopreload]** `6392ms` (from `6226ms`): mean Δ `5.72%`, changed px `12.29%`
- **[desktop-nopreload]** `6611ms` (from `6392ms`): mean Δ `5.23%`, changed px `10.96%`

### Non-Monotonic Flicker Jumps (disappear-then-reappear)
- None detected.

### Font Swaps After FCP
- **[mobile-first-visit]** `Instrument Serif` 400 normal at `4883.4ms` (loadingdone)
- **[mobile-first-visit]** `Caveat` 400 700 normal at `4883.4ms` (loadingdone)
- **[mobile-first-visit]** `JetBrains Mono Fallback` normal normal at `4883.3ms` (loadingdone)
- **[mobile-first-visit]** `Instrument Serif Fallback` normal normal at `4883.3ms` (loadingdone)
- **[mobile-first-visit]** `Space Grotesk Fallback` normal normal at `4883.3ms` (loadingdone)
- **[mobile-first-visit]** `Caveat Fallback` normal normal at `4883.1ms` (loadingdone)
- **[mobile-repeat-visit]** `JetBrains Mono` 100 800 normal at `2487.4ms` (loadingdone)

### Top Long Animation Frames (LoAF)
- **[mobile-first-visit]** `2388.7ms` (blocking `2310.8ms`) at `1902.6ms` — TimerHandler:setTimeout:$RV (2252.7ms)
- **[desktop-first-visit]** `1205.9ms` (blocking `175.3ms`) at `351.7ms` — no script
- **[mobile-nopreload]** `1195.1ms` (blocking `121.9ms`) at `334.8ms` — no script
- **[desktop-repeat-visit]** `1167.8ms` (blocking `140.1ms`) at `374.5ms` — no script
- **[mobile-repeat-visit]** `1096.2ms` (blocking `54.1ms`) at `373.2ms` — no script
- **[mobile-first-visit]** `1090ms` (blocking `22.4ms`) at `354ms` — no script
- **[desktop-nopreload]** `1057.4ms` (blocking `28.7ms`) at `372.9ms` — no script
- **[desktop-first-visit]** `496.6ms` (blocking `446.1ms`) at `2070.7ms` — TimerHandler:setTimeout:$RV (492ms)
- **[desktop-first-visit]** `478.4ms` (blocking `411.1ms`) at `4910.7ms` — 1xjxc2fgo7fd3.js:E (389.9ms)
- **[mobile-first-visit]** `454.7ms` (blocking `357.6ms`) at `4414.4ms` — 1xjxc2fgo7fd3.js:? (397.5ms)
- **[mobile-nopreload]** `401ms` (blocking `350.6ms`) at `2842.4ms` — 1xjxc2fgo7fd3.js:? (392.8ms)
- **[mobile-first-visit]** `398.1ms` (blocking `341.7ms`) at `5723.9ms` — 1xjxc2fgo7fd3.js:E (365.2ms)

### Top Long Tasks
- **[mobile-first-visit]** `2252ms` at `1906.6ms` (self)
- **[desktop-first-visit]** `492ms` at `2070.7ms` (self)
- **[mobile-first-visit]** `404ms` at `4448.8ms` (self)
- **[mobile-nopreload]** `399ms` at `2842.4ms` (self)
- **[desktop-first-visit]** `390ms` at `4925.2ms` (self)
- **[mobile-repeat-visit]** `377ms` at `2964.6ms` (self)
- **[desktop-nopreload]** `366ms` at `2839.3ms` (self)
- **[desktop-repeat-visit]** `365ms` at `2873.5ms` (self)
- **[mobile-first-visit]** `365ms` at `5727.9ms` (self)
- **[mobile-nopreload]** `363ms` at `4928.4ms` (self)
- **[desktop-first-visit]** `358ms` at `2863.8ms` (self)
- **[desktop-repeat-visit]** `327ms` at `7363.5ms` (self)

## Contact Sheets

- [Desktop First Visit](desktop-first-visit/contact-sheet.jpg)
- [Desktop Repeat Visit](desktop-repeat-visit/contact-sheet.jpg)
- [Desktop No-Preload (?nopreload)](desktop-nopreload/contact-sheet.jpg)
- [Mobile First Visit](mobile-first-visit/contact-sheet.jpg)
- [Mobile Repeat Visit](mobile-repeat-visit/contact-sheet.jpg)
- [Mobile No-Preload (?nopreload)](mobile-nopreload/contact-sheet.jpg)
