# Round 2 Visual Stability Report

- **Generated:** 2026-12-25T04:14:55.344Z
- **URL:** http://localhost:3005
- **Throttling:** Slow 4G (1.6 Mbps down, 750 kbps up, 150ms RTT), 4× CPU, cache disabled
- **Capture interval:** 100ms (max 60 frames / 8s)

## Scenario Summary

| Scenario | Frames | FCP (ms) | LCP (ms) | CLS | Pop-ins | Font Swaps (after FCP) | Outside Spikes | Flickers | Long Tasks (ms) | LoAF Blocking (ms) | Preloader Done (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop First Visit | 7 | 3380 | 3380 | 0 | 10 | 5 (5) | 0 | 0 | 14 (4618) | 15 (3938) | n/a |
| Desktop Repeat Visit | 10 | 1556 | 1808 | 0 | 9 | 5 (2) | 2 | 0 | 14 (2978) | 21 (3333) | 4344.9 |
| Desktop No-Preload (?nopreload) | 10 | 1776 | 1776 | 0 | 10 | 5 (2) | 2 | 0 | 13 (2875) | 23 (3458) | n/a |
| Mobile First Visit | 3 | 1624 | 1796 | 0 | 0 | 9 (6) | 0 | 0 | 8 (1611) | 20 (4267) | n/a |
| Mobile Repeat Visit | 4 | 1928 | 1928 | 0 | 0 | 9 (6) | 1 | 0 | 8 (1225) | 16 (4508) | 6794.5 |
| Mobile No-Preload (?nopreload) | 4 | 1960 | 1960 | 0 | 0 | 9 (6) | 1 | 0 | 9 (1359) | 16 (4373) | n/a |

## Ranked Worst Offenders

### Top Layout Shifts
- None detected.

### Top Pop-In Events (after FCP)
- **[desktop-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2)` (div, 100% vp) at `7986.9ms` (+6430.9ms after FCP) via `added`
- **[desktop-repeat-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `7258.9ms` (+5702.9ms after FCP) via `attr:style`
- **[desktop-nopreload]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `7448.9ms` (+5672.9ms after FCP) via `attr:style`
- **[desktop-nopreload]** `body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2) > div.absolute.inset-0:nth-of-type(1) > video.h-full.w-full` (video, 100% vp) at `7096.2ms` (+5320.2ms after FCP) via `added-media`
- **[desktop-nopreload]** `html.gaEpZa_variable.nUDhwG_variable > body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2)` (div, 100% vp) at `7094.7ms` (+5318.7ms after FCP) via `added`
- **[desktop-first-visit]** `#home > div.pointer-events-none.absolute:nth-of-type(2) > div.pointer-events-none.relative` (div, 100% vp) at `7531.3ms` (+4151.3ms after FCP) via `attr:style`
- **[desktop-first-visit]** `body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2) > div.absolute.inset-0:nth-of-type(1) > video.h-full.w-full` (video, 100% vp) at `7191ms` (+3811ms after FCP) via `added-media`
- **[desktop-first-visit]** `html.gaEpZa_variable.nUDhwG_variable > body.bg-[var(--bg)].text-[var(--ink)] > div.fixed.inset-0:nth-of-type(2)` (div, 100% vp) at `7190ms` (+3810ms after FCP) via `added`
- **[desktop-repeat-visit]** `#home > div.absolute.bottom-0:nth-of-type(4) > div.relative.flex > div.relative.flex` (div, 73.5% vp) at `7295.8ms` (+5739.8ms after FCP) via `attr:style`
- **[desktop-repeat-visit]** `div.absolute.bottom-0:nth-of-type(4) > div.relative.flex > div.relative.flex > div.relative.flex` (div, 73.5% vp) at `7018.3ms` (+5462.3ms after FCP) via `attr:style`
- **[desktop-nopreload]** `div.absolute.bottom-0:nth-of-type(4) > div.relative.flex > div.relative.flex > div.relative.flex` (div, 73.5% vp) at `7184ms` (+5408ms after FCP) via `attr:style`
- **[desktop-nopreload]** `#home > div.absolute.bottom-0:nth-of-type(4) > div.relative.flex > div.relative.flex` (div, 73.5% vp) at `7163.4ms` (+5387.4ms after FCP) via `attr:style`
- **[desktop-repeat-visit]** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, 73.5% vp) at `6295.4ms` (+4739.4ms after FCP) via `media-load`
- **[desktop-repeat-visit]** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, 73.5% vp) at `6260ms` (+4704ms after FCP) via `attr:src`
- **[desktop-nopreload]** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, 73.5% vp) at `6209.8ms` (+4433.8ms after FCP) via `media-load`

### Top Frame-Diff Spikes (outside preloader transition)
- **[desktop-nopreload]** `7820ms` (from `6209ms`): mean Δ `30.29%`, changed px `43.69%`
- **[mobile-nopreload]** `7092ms` (from `2632ms`): mean Δ `29.23%`, changed px `45.05%`
- **[mobile-repeat-visit]** `7185ms` (from `2588ms`): mean Δ `20.96%`, changed px `32.37%`
- **[desktop-repeat-visit]** `7711ms` (from `6292ms`): mean Δ `17.2%`, changed px `32.38%`
- **[desktop-repeat-visit]** `4235ms` (from `2124ms`): mean Δ `12.88%`, changed px `20%`
- **[desktop-nopreload]** `4124ms` (from `2111ms`): mean Δ `11.21%`, changed px `20.42%`

### Non-Monotonic Flicker Jumps (disappear-then-reappear)
- None detected.

### Font Swaps After FCP
- **[mobile-first-visit]** `Caveat` 400 700 normal at `7409.6ms` (loadingdone)
- **[mobile-first-visit]** `Instrument Serif Fallback` normal normal at `7409.4ms` (loadingdone)
- **[mobile-first-visit]** `Space Grotesk Fallback` normal normal at `7409.4ms` (loadingdone)
- **[mobile-first-visit]** `Instrument Serif` 400 normal at `7409.4ms` (loadingdone)
- **[mobile-first-visit]** `JetBrains Mono Fallback` normal normal at `7409.2ms` (loadingdone)
- **[mobile-first-visit]** `Caveat Fallback` normal normal at `7409.1ms` (loadingdone)
- **[mobile-repeat-visit]** `Caveat` 400 700 normal at `6782.9ms` (loadingdone)
- **[mobile-repeat-visit]** `Instrument Serif` 400 normal at `6782.4ms` (loadingdone)
- **[mobile-repeat-visit]** `Instrument Serif Fallback` normal normal at `6782.3ms` (loadingdone)
- **[mobile-repeat-visit]** `Space Grotesk Fallback` normal normal at `6782.3ms` (loadingdone)
- **[mobile-repeat-visit]** `JetBrains Mono Fallback` normal normal at `6782ms` (loadingdone)
- **[mobile-repeat-visit]** `Caveat Fallback` normal normal at `6781.4ms` (loadingdone)
- **[mobile-nopreload]** `Caveat` 400 700 normal at `6615ms` (loadingdone)
- **[mobile-nopreload]** `Instrument Serif Fallback` normal normal at `6614.1ms` (loadingdone)
- **[mobile-nopreload]** `Space Grotesk Fallback` normal normal at `6614.1ms` (loadingdone)

### Top Long Animation Frames (LoAF)
- **[desktop-first-visit]** `2834.5ms` (blocking `1632.4ms`) at `409.6ms` — http://localhost:3005/:? (7.1ms)
- **[mobile-repeat-visit]** `2712.9ms` (blocking `2638.2ms`) at `2569ms` — TimerHandler:setTimeout:$RV (9.4ms)
- **[mobile-nopreload]** `2327.4ms` (blocking `2251.6ms`) at `2623.5ms` — ?nopreload:$RV (6.6ms)
- **[mobile-first-visit]** `2315.9ms` (blocking `2223.1ms`) at `3888.8ms` — TimerHandler:setTimeout:$RV (6ms)
- **[mobile-nopreload]** `1501.7ms` (blocking `511.4ms`) at `396.2ms` — no script
- **[mobile-repeat-visit]** `1454.6ms` (blocking `481.6ms`) at `407.2ms` — no script
- **[desktop-nopreload]** `1279.8ms` (blocking `290.2ms`) at `387.8ms` — no script
- **[desktop-first-visit]** `1193.6ms` (blocking `1108.2ms`) at `6198.9ms` — 1xjxc2fgo7fd3.js:E (1027.9ms)
- **[mobile-first-visit]** `1166.8ms` (blocking `210.6ms`) at `427.6ms` — no script
- **[desktop-repeat-visit]** `1129.6ms` (blocking `147.5ms`) at `387.3ms` — no script
- **[desktop-nopreload]** `1099.4ms` (blocking `1030.3ms`) at `6203.6ms` — 1xjxc2fgo7fd3.js:E (947.3ms)
- **[desktop-repeat-visit]** `840.3ms` (blocking `776.6ms`) at `6287.7ms` — 1xjxc2fgo7fd3.js:E (691.9ms)

### Top Long Tasks
- **[desktop-first-visit]** `1213ms` at `2082.6ms` (self)
- **[desktop-first-visit]** `1028ms` at `6226.8ms` (self)
- **[desktop-nopreload]** `947ms` at `6216.4ms` (self)
- **[desktop-repeat-visit]** `692ms` at `6299.3ms` (self)
- **[desktop-first-visit]** `631ms` at `3554.3ms` (self)
- **[desktop-repeat-visit]** `513ms` at `3357.1ms` (self)
- **[mobile-nopreload]** `493ms` at `6076.1ms` (self)
- **[mobile-repeat-visit]** `469ms` at `6260.7ms` (self)
- **[desktop-nopreload]** `467ms` at `3294.5ms` (self)
- **[desktop-first-visit]** `425ms` at `1600.3ms` (self)
- **[mobile-first-visit]** `347ms` at `2166.7ms` (self)
- **[mobile-first-visit]** `340ms` at `3332.4ms` (self)

## Contact Sheets

- [Desktop First Visit](desktop-first-visit/contact-sheet.jpg)
- [Desktop Repeat Visit](desktop-repeat-visit/contact-sheet.jpg)
- [Desktop No-Preload (?nopreload)](desktop-nopreload/contact-sheet.jpg)
- [Mobile First Visit](mobile-first-visit/contact-sheet.jpg)
- [Mobile Repeat Visit](mobile-repeat-visit/contact-sheet.jpg)
- [Mobile No-Preload (?nopreload)](mobile-nopreload/contact-sheet.jpg)
