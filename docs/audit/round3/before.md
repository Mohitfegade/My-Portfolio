# Round 3 Before — Visual Stability Verification

- **Captured:** `2026-12-25T04:29:54.607Z` against existing `.next` build on `http://localhost:3005`
- **Baseline:** `docs/audit/round2/before/report.json` (`2026-12-25T04:14:55.344Z`)
- **Profile:** Slow 4G (1.6 Mbps down, 750 kbps up, 150ms RTT), 4× CPU, cache disabled, 100ms capture interval
- **Artifacts:** [report.json](before/report.json), [report.md](before/report.md)

## Scenario Overview (Round 2 Before vs Round 3 Before)

| Scenario | FCP R2 → R3 (ms) | LCP R2 → R3 (ms) | CLS | Pop-ins R2 → R3 | Font Swaps After FCP R2 → R3 | Outside Spikes R2 → R3 | Total Long Task R2 → R3 (ms) | LoAF Blocking R2 → R3 (ms) | Preloader Done R2 → R3 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop First Visit | 3380 → 3224 | 3380 → 3224 | 0 | 10 → 12 | 5 → 5 | 0 → 0 | 4618 → 4538 | 3938 → 3184 | n/a |
| Desktop Repeat Visit | 1556 → 1856 | 1808 → 1856 | 0 | 9 → 11 | 2 → 2 | 2 → 2 | 2978 → 3298 | 3333 → 2250 | 4344.9 → 3318.6 |
| Desktop No-Preload | 1776 → 1604 | 1776 → 1604 | 0 | 10 → 12 | 2 → 2 | 2 → 4 | 2875 → 3251 | 3458 → 2532 | n/a |
| Mobile First Visit | 1624 → 1524 | 1796 → 1524 | 0 | 0 → 0 | 6 → 6 | 0 → 0 | 1611 → 1313 | 4267 → 3490 | n/a |
| Mobile Repeat Visit | 1928 → 1504 | 1928 → 1504 | 0 | 0 → 7 | 6 → 6 | 1 → 2 | 1225 → 1947 | 4508 → 3874 | 6794.5 → 5143.5 |
| Mobile No-Preload | 1960 → 1520 | 1960 → 1520 | 0 | 0 → 12 | 6 → 6 | 1 → 2 | 1359 → 3232 | 4373 → 3324 | n/a |

## Round 2 Offender Status Table

| Offender | Status | Round 2 Before (exact) | Round 3 Before (exact) | Notes |
| --- | --- | --- | --- | --- |
| Hero shader/bg wrapper (`#home > div.pointer-events-none.absolute:nth-of-type(2)`) at 100% viewport | **UNCHANGED** | `desktop-first-visit`: `7531.3ms` (+4151.3ms, `attr:style`); `desktop-repeat-visit`: `7258.9ms` (+5702.9ms, `attr:style`), `7986.9ms` (+6430.9ms, `added`); `desktop-nopreload`: `7448.9ms` (+5672.9ms, `attr:style`). All 100% vp. | `desktop-first-visit`: `6416.6ms` (+3192.6ms, `attr:style`); `desktop-repeat-visit`: `6206.9ms` (+4350.9ms, `attr:style`), `7174.1ms` (+5318.1ms, `added`); `desktop-nopreload`: `6481.6ms` (+4877.6ms, `attr:style`); `mobile-repeat-visit`: `8727.4ms` (+7223.4ms, `attr:style`); `mobile-nopreload`: `7908.1ms` (+6388.1ms, `attr:style`). All 100% vp. | Also logged `#home > canvas.pointer-events-none.absolute` `added` at 100% vp on desktop (`8020.6ms`, `7908.9ms`, `8108ms`). |
| Hero portrait (`img.object-contain.object-bottom`) at 73.5% viewport | **UNCHANGED** | Desktop `w=640&q=75` at 73.5% vp: `desktop-first-visit` `6176.7ms` (`attr:src`) / `6221.6ms` (`media-load`); `desktop-repeat-visit` `6260ms` / `6295.4ms`; `desktop-nopreload` `6173ms` / `6209.8ms`. | Desktop `w=640&q=75` at 73.5% vp: `desktop-first-visit` `5426.7ms` (`attr:src`) / `5454.3ms` (`media-load`); `desktop-repeat-visit` `5515.7ms` / `5561ms`; `desktop-nopreload` `5534.8ms` / `5564.5ms`. Mobile `w=750&q=75`: `mobile-repeat-visit` `8058.9ms` / `8095ms` (96.57% vp); `mobile-nopreload` `6839.1ms` / `6878.1ms` (99% vp). | Fires ~650–750ms earlier on desktop but still swaps `src` and loads well after FCP. |
| Preloader `<video>` added after FCP | **UNCHANGED** | `desktop-first-visit`: `7191ms` (+3811ms, `added-media`, 100% vp); `desktop-nopreload`: `7096.2ms` (+5320.2ms, `added-media`, 100% vp). | `desktop-first-visit`: `6147.9ms` (+2923.9ms, `added-media`, 100% vp); `desktop-nopreload`: `6239.6ms` (+4635.6ms, `added-media`, 100% vp); `mobile-nopreload`: `7642.2ms` (+6122.2ms, `added-media`, 100% vp). | Still injected after FCP at 100% viewport (paired with `div.fixed.inset-0:nth-of-type(2)` `added`). |
| Font swaps after FCP (`Caveat`, `Instrument Serif`, fallbacks) | **UNCHANGED** | 27 total swaps after FCP across 6 scenarios (5/2/2/6/6/6). Desktop: `4982.6–5135.4ms` (`Space Grotesk`, `Anton`, `JetBrains Mono`, `Caveat`, `Caveat Fallback`). Mobile: `6613.5–7409.6ms` (`Caveat`, `Caveat Fallback`, `Instrument Serif`, `Instrument Serif Fallback`, `Space Grotesk Fallback`, `JetBrains Mono Fallback`). | 27 total swaps after FCP across 6 scenarios (5/2/2/6/6/6). Desktop: `4589.7–4963.4ms` (same families). Mobile: `4794.7–5889.4ms` (same families). | Identical per-scenario counts; `loadingdone` shifted ~0.15–1.82s earlier. |
| `29–30%` frame-diff spikes outside preloader | **UNCHANGED** | 6 outside spikes. Peaks: `desktop-nopreload` `7820ms` (`30.29%` mean Δ, `43.69%` px), `mobile-nopreload` `7092ms` (`29.23%` mean Δ, `45.05%` px), `mobile-repeat-visit` `7185ms` (`20.96%` mean Δ, `32.37%` px). | 10 outside spikes. Peaks: `mobile-nopreload` `4430ms` (`29.23%` mean Δ, `45.05%` px), `desktop-nopreload` `6549ms` (`28.91%` mean Δ, `97.79%` px), `mobile-nopreload` `8395ms` (`27.7%` mean Δ, `38.74%` px), `mobile-repeat-visit` `5963ms` (`20.96%` mean Δ, `32.37%` px). | Peak magnitude (~29%) persists; total outside-preloader spikes rose from 6 to 10. |
| `2.7–2.8 s` LoAFs and `692–1028 ms` `1xjxc2fgo7fd3.js` blocking task | **PARTLY FIXED** | Peak LoAFs: `desktop-first-visit` `2834.5ms` (blocking `1632.4ms`) at `409.6ms`; `mobile-repeat-visit` `2712.9ms` (blocking `2638.2ms`) at `2569ms`. `1xjxc2fgo7fd3.js` peak script: `1027.9ms` (`desktop-first-visit` at `6227ms`), `947.3ms` (`desktop-nopreload` at `6216.5ms`), `691.9ms` (`desktop-repeat-visit` at `6299.7ms`). | Peak LoAFs: `desktop-first-visit` `2726.9ms` (blocking `1483.1ms`) at `395.9ms`; `mobile-repeat-visit` `2170.6ms` (blocking `2107.2ms`) at `2317.5ms`. `1xjxc2fgo7fd3.js` peak script: `737.8ms` (`desktop-first-visit` at `5459.1ms`), `717.7ms` (`desktop-nopreload` at `5569.3ms`), `478.6ms` (`desktop-repeat-visit` at `5563.7ms`), `799.6ms` (`mobile-nopreload` at `6883.6ms`). | Desktop `1xjxc2fgo7fd3.js` peak fell ~24–31% and total LoAF blocking ms decreased in all 6 scenarios (e.g., desktop-first `3938 → 3184ms`, desktop-repeat `3333 → 2250ms`), but `2.7s` LoAF and `718–800ms` blocking script remain. |

## Summary

- Ran `scripts/visual-stability.mjs` against the existing `.next` build on `http://localhost:3005` and cleanly stopped the temp server; outputs are in `docs/audit/round3/before/`.
- **5 of 6 Round 2 offenders are UNCHANGED** (hero shader/bg wrapper pop-in, hero portrait late load, preloader `<video>` post-FCP injection, 27 post-FCP font swaps, and ~29% outside-preloader frame-diff spikes).
- **1 of 6 is PARTLY FIXED**: LoAF blocking ms improved across all 6 scenarios and desktop `1xjxc2fgo7fd3.js` peak dropped from `691.9–1027.9ms` to `478.6–737.8ms`, while a `2726.9ms` LoAF (`desktop-first-visit`) and `799.6ms` `1xjxc2fgo7fd3.js` task (`mobile-nopreload`) remain.
- CLS stayed `0` across all 6 scenarios with `0` non-monotonic flickers.
- Full before/after numbers are recorded above for Round 3 remediation targeting.
