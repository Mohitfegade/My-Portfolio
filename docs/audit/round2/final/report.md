# Site Audit Report (final)

- **URL:** `http://localhost:3005`
- **Timestamp:** 2026-12-25T04:20:46.022Z
- **Git HEAD:** `dee0679` (**dirty working tree** — 118 changed/untracked paths; measures current working tree, NOT HEAD)
- **Chromium executable:** `C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe`

## Summary (Playwright)

| Profile | Viewport | CLS | Shifts | LCP | FCP | TBT | Long Tasks | Total Bytes | Requests | Console Err / Warn | Page Errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | 1440x900 | 0.0000 | 0 | 1100.0 ms | 1100.0 ms | 468.0 ms | 11 | 1.39 MB | 62 | 0 / 4 | 0 |
| mobile | 412x823 | 0.0000 | 0 | 4452.0 ms | 4452.0 ms | 7527.0 ms | 99 | 1.43 MB | 61 | 0 / 0 | 0 |

## Lighthouse

| Profile | Status | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | ok | 44 | 100 | 100 | 100 | 1963.6 ms | 1963.6 ms | 4032.7 ms | 0.0039 |
| mobile | ok | 71 | 100 | 100 | 100 | 1963.4 ms | 2041.7 ms | 1074.3 ms | 0.0000 |

## Desktop Details

- **Throttling:** Network: none | CPU: 1x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/desktop/contact-sheet.jpg`)
- **LCP Element:** `div.relative.w-full > h1.w-full.font-display > span.block.overflow-hidden:nth-of-type(1) > span.block.text-var--ink` (span, size=330602, startTime=1100.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 504.7 KB | 35.6% |
| stylesheet | 66.1 KB | 4.7% |
| image | 276.1 KB | 19.5% |
| font | 150.9 KB | 10.6% |
| media | 297.9 KB | 21.0% |
| other | 123.4 KB | 8.7% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 242.4 ms | 62.0 ms | 12.0 ms |
| 2 | 318.1 ms | 95.0 ms | 45.0 ms |
| 3 | 413.5 ms | 74.0 ms | 24.0 ms |
| 4 | 685.2 ms | 164.0 ms | 114.0 ms |
| 5 | 851.3 ms | 128.0 ms | 78.0 ms |
| 6 | 1602.1 ms | 51.0 ms | 1.0 ms |
| 7 | 1659.3 ms | 123.0 ms | 73.0 ms |
| 8 | 1784.3 ms | 55.0 ms | 5.0 ms |
| 9 | 1927.8 ms | 50.0 ms | 0.0 ms |
| 10 | 5586.2 ms | 94.0 ms | 44.0 ms |
| 11 | 6721.5 ms | 122.0 ms | 72.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 297.9 KB | 985.1 ms | `/preloader/preloader.webm` |
| 2 | image | 200 | 83.5 KB | 978.8 ms | `/story/shadows/foliage-over.webp` |
| 3 | image | 200 | 76.2 KB | 978.7 ms | `/story/shadows/foliage-under.webp` |
| 4 | other | 200 | 75.6 KB | 0.0 ms | `/` |
| 5 | font | 200 | 74.1 KB | 934.1 ms | `/_next/static/media/3679aa72a9b9035f-s.0h6ig86gwutp4.woff2` |
| 6 | script | 200 | 73.4 KB | 139.8 ms | `/_next/static/chunks/1xjxc2fgo7fd3.js` |
| 7 | script | 200 | 54.2 KB | 142.6 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 8 | other | 200 | 47.8 KB | 6752.2 ms | `/sounds/PageTurnSound.mp3` |
| 9 | script | 200 | 45.5 KB | 139.7 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 10 | font | 200 | 40.8 KB | 138.1 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 11 | stylesheet | 200 | 36.0 KB | 139.0 ms | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 12 | script | 200 | 33.8 KB | 142.9 ms | `/_next/static/chunks/1eufv9l7mqp0a.js` |
| 13 | image | 200 | 30.9 KB | 930.3 ms | `/story/textures/leather-navy-baked.webp` |
| 14 | script | 200 | 28.5 KB | 143.0 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |
| 15 | image | 200 | 27.2 KB | 848.8 ms | `/preloader/preloader-last.webp` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 75.6 KB | `/` |
| 2 | font | 200 | 137.6 ms | 23.1 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 138.1 ms | 40.8 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 4 | font | 200 | 138.3 ms | 13.0 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 5 | image | 200 | 138.8 ms | 10.1 KB | `/_next/image?url=%2Fportrait.png&w=640&q=75` |
| 6 | stylesheet | 200 | 139.0 ms | 36.0 KB | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 7 | stylesheet | 200 | 139.1 ms | 21.3 KB | `/_next/static/chunks/1_tge9i2dxfm1.css` |
| 8 | stylesheet | 200 | 139.2 ms | 1.9 KB | `/_next/static/chunks/1l4vje2i-i6r9.css` |
| 9 | stylesheet | 200 | 139.3 ms | 2.1 KB | `/_next/static/chunks/3rclu8sny0d0y.css` |
| 10 | stylesheet | 200 | 139.4 ms | 3.0 KB | `/_next/static/chunks/32twa8u_y80t4.css` |
| 11 | stylesheet | 200 | 139.4 ms | 2.0 KB | `/_next/static/chunks/00hdwsrzbw84_.css` |
| 12 | script | 200 | 139.6 ms | 1.6 KB | `/_next/static/chunks/3zruvx_ffrsp_.js` |
| 13 | script | 200 | 139.7 ms | 11.1 KB | `/_next/static/chunks/1_nedjwgk2y0n.js` |
| 14 | script | 200 | 139.7 ms | 45.5 KB | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 15 | script | 200 | 139.8 ms | 73.4 KB | `/_next/static/chunks/1xjxc2fgo7fd3.js` |

### Console Errors, Warnings & Page Errors

- **WARN:** [.WebGL-0x22dc019f6600]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x22dc019f6600]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x22dc019f6600]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x22dc019f6600]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels (this message will no lo

## Mobile Details

- **Throttling:** Network: Slow 4G (1.6 Mbps down / 750 Kbps up / 150ms RTT) | CPU: 4x
- **Filmstrip:** 29/30 frames @ 200ms (`filmstrip/mobile/contact-sheet.jpg`)
- **LCP Element:** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, size=215888, startTime=4452.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 504.7 KB | 34.6% |
| stylesheet | 66.1 KB | 4.5% |
| image | 278.3 KB | 19.1% |
| font | 186.6 KB | 12.8% |
| media | 297.9 KB | 20.4% |
| other | 126.2 KB | 8.6% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 1278.2 ms | 99.0 ms | 49.0 ms |
| 2 | 1383.4 ms | 2936.0 ms | 2886.0 ms |
| 3 | 5595.2 ms | 430.0 ms | 380.0 ms |
| 4 | 6494.1 ms | 108.0 ms | 58.0 ms |
| 5 | 6645.2 ms | 101.0 ms | 51.0 ms |
| 6 | 6903.6 ms | 98.0 ms | 48.0 ms |
| 7 | 7097.2 ms | 70.0 ms | 20.0 ms |
| 8 | 7810.8 ms | 145.0 ms | 95.0 ms |
| 9 | 7956.9 ms | 78.0 ms | 28.0 ms |
| 10 | 8042.3 ms | 860.0 ms | 810.0 ms |
| 11 | 8904.5 ms | 113.0 ms | 63.0 ms |
| 12 | 9092.6 ms | 107.0 ms | 57.0 ms |
| 13 | 9236.8 ms | 51.0 ms | 1.0 ms |
| 14 | 9409.5 ms | 100.0 ms | 50.0 ms |
| 15 | 9548.3 ms | 78.0 ms | 28.0 ms |
| 16 | 9706.4 ms | 51.0 ms | 1.0 ms |
| 17 | 9904.2 ms | 55.0 ms | 5.0 ms |
| 18 | 9997.0 ms | 55.0 ms | 5.0 ms |
| 19 | 10140.3 ms | 164.0 ms | 114.0 ms |
| 20 | 10415.7 ms | 65.0 ms | 15.0 ms |
| 21 | 10554.7 ms | 150.0 ms | 100.0 ms |
| 22 | 10772.0 ms | 113.0 ms | 63.0 ms |
| 23 | 10904.1 ms | 72.0 ms | 22.0 ms |
| 24 | 11255.4 ms | 57.0 ms | 7.0 ms |
| 25 | 11467.0 ms | 52.0 ms | 2.0 ms |
| 26 | 11519.8 ms | 130.0 ms | 80.0 ms |
| 27 | 12716.6 ms | 54.0 ms | 4.0 ms |
| 28 | 12813.9 ms | 51.0 ms | 1.0 ms |
| 29 | 12909.5 ms | 65.0 ms | 15.0 ms |
| 30 | 13034.5 ms | 376.0 ms | 326.0 ms |
| 31 | 13628.7 ms | 95.0 ms | 45.0 ms |
| 32 | 13724.1 ms | 90.0 ms | 40.0 ms |
| 33 | 13825.6 ms | 63.0 ms | 13.0 ms |
| 34 | 14008.8 ms | 57.0 ms | 7.0 ms |
| 35 | 14068.2 ms | 65.0 ms | 15.0 ms |
| 36 | 14177.2 ms | 86.0 ms | 36.0 ms |
| 37 | 14304.3 ms | 676.0 ms | 626.0 ms |
| 38 | 14982.2 ms | 130.0 ms | 80.0 ms |
| 39 | 15121.2 ms | 60.0 ms | 10.0 ms |
| 40 | 15252.0 ms | 50.0 ms | 0.0 ms |
| 41 | 15332.1 ms | 68.0 ms | 18.0 ms |
| 42 | 15564.0 ms | 54.0 ms | 4.0 ms |
| 43 | 15792.5 ms | 74.0 ms | 24.0 ms |
| 44 | 16012.3 ms | 61.0 ms | 11.0 ms |
| 45 | 16184.4 ms | 53.0 ms | 3.0 ms |
| 46 | 16320.7 ms | 50.0 ms | 0.0 ms |
| 47 | 16397.5 ms | 150.0 ms | 100.0 ms |
| 48 | 16548.9 ms | 55.0 ms | 5.0 ms |
| 49 | 16649.1 ms | 92.0 ms | 42.0 ms |
| 50 | 16744.0 ms | 56.0 ms | 6.0 ms |
| 51 | 16953.3 ms | 82.0 ms | 32.0 ms |
| 52 | 17036.3 ms | 69.0 ms | 19.0 ms |
| 53 | 17107.5 ms | 68.0 ms | 18.0 ms |
| 54 | 17369.4 ms | 90.0 ms | 40.0 ms |
| 55 | 17660.6 ms | 90.0 ms | 40.0 ms |
| 56 | 17800.0 ms | 107.0 ms | 57.0 ms |
| 57 | 17908.4 ms | 50.0 ms | 0.0 ms |
| 58 | 17959.7 ms | 54.0 ms | 4.0 ms |
| 59 | 18072.7 ms | 50.0 ms | 0.0 ms |
| 60 | 18125.0 ms | 83.0 ms | 33.0 ms |
| 61 | 18362.6 ms | 79.0 ms | 29.0 ms |
| 62 | 18492.5 ms | 89.0 ms | 39.0 ms |
| 63 | 18793.9 ms | 80.0 ms | 30.0 ms |
| 64 | 19026.8 ms | 85.0 ms | 35.0 ms |
| 65 | 19162.4 ms | 91.0 ms | 41.0 ms |
| 66 | 19423.2 ms | 51.0 ms | 1.0 ms |
| 67 | 19477.2 ms | 83.0 ms | 33.0 ms |
| 68 | 19715.7 ms | 79.0 ms | 29.0 ms |
| 69 | 19796.1 ms | 89.0 ms | 39.0 ms |
| 70 | 19888.9 ms | 50.0 ms | 0.0 ms |
| 71 | 19940.8 ms | 51.0 ms | 1.0 ms |
| 72 | 20135.1 ms | 83.0 ms | 33.0 ms |
| 73 | 20220.6 ms | 52.0 ms | 2.0 ms |
| 74 | 20422.5 ms | 86.0 ms | 36.0 ms |
| 75 | 20557.4 ms | 73.0 ms | 23.0 ms |
| 76 | 20834.6 ms | 67.0 ms | 17.0 ms |
| 77 | 21044.8 ms | 67.0 ms | 17.0 ms |
| 78 | 21147.7 ms | 78.0 ms | 28.0 ms |
| 79 | 21414.8 ms | 65.0 ms | 15.0 ms |
| 80 | 21617.4 ms | 54.0 ms | 4.0 ms |
| 81 | 21702.7 ms | 82.0 ms | 32.0 ms |
| 82 | 21979.5 ms | 61.0 ms | 11.0 ms |
| 83 | 22125.0 ms | 51.0 ms | 1.0 ms |
| 84 | 22206.6 ms | 64.0 ms | 14.0 ms |
| 85 | 22482.1 ms | 61.0 ms | 11.0 ms |
| 86 | 22634.1 ms | 66.0 ms | 16.0 ms |
| 87 | 22732.4 ms | 67.0 ms | 17.0 ms |
| 88 | 22969.9 ms | 62.0 ms | 12.0 ms |
| 89 | 23122.1 ms | 62.0 ms | 12.0 ms |
| 90 | 23218.0 ms | 76.0 ms | 26.0 ms |
| 91 | 23495.1 ms | 69.0 ms | 19.0 ms |
| 92 | 23673.7 ms | 76.0 ms | 26.0 ms |
| 93 | 23788.0 ms | 102.0 ms | 52.0 ms |
| 94 | 24081.7 ms | 69.0 ms | 19.0 ms |
| 95 | 24271.3 ms | 65.0 ms | 15.0 ms |
| 96 | 24368.7 ms | 78.0 ms | 28.0 ms |
| 97 | 24633.0 ms | 64.0 ms | 14.0 ms |
| 98 | 24894.7 ms | 73.0 ms | 23.0 ms |
| 99 | 25116.0 ms | 65.0 ms | 15.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 297.9 KB | 9049.5 ms | `/preloader/preloader.webm` |
| 2 | image | 200 | 83.5 KB | 4318.6 ms | `/story/shadows/foliage-over.webp` |
| 3 | image | 200 | 76.2 KB | 4313.3 ms | `/story/shadows/foliage-under.webp` |
| 4 | other | 200 | 75.6 KB | 0.0 ms | `/` |
| 5 | font | 200 | 74.1 KB | 2059.9 ms | `/_next/static/media/3679aa72a9b9035f-s.0h6ig86gwutp4.woff2` |
| 6 | script | 200 | 73.4 KB | 254.6 ms | `/_next/static/chunks/1xjxc2fgo7fd3.js` |
| 7 | script | 200 | 54.2 KB | 262.0 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 8 | other | 200 | 47.8 KB | 14962.2 ms | `/sounds/PageTurnSound.mp3` |
| 9 | script | 200 | 45.5 KB | 254.4 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 10 | font | 200 | 40.8 KB | 250.1 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 11 | stylesheet | 200 | 36.0 KB | 250.9 ms | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 12 | script | 200 | 33.8 KB | 263.0 ms | `/_next/static/chunks/1eufv9l7mqp0a.js` |
| 13 | image | 200 | 30.9 KB | 1862.4 ms | `/story/textures/leather-navy-baked.webp` |
| 14 | script | 200 | 28.5 KB | 263.9 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |
| 15 | image | 200 | 27.2 KB | 8901.3 ms | `/preloader/preloader-last.webp` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 75.6 KB | `/` |
| 2 | font | 200 | 248.9 ms | 23.1 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 250.1 ms | 40.8 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 4 | font | 200 | 250.5 ms | 13.0 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 5 | image | 200 | 250.7 ms | 17.2 KB | `/_next/image?url=%2Fportrait.png&w=1080&q=75` |
| 6 | stylesheet | 200 | 250.9 ms | 36.0 KB | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 7 | stylesheet | 200 | 251.3 ms | 21.3 KB | `/_next/static/chunks/1_tge9i2dxfm1.css` |
| 8 | stylesheet | 200 | 251.6 ms | 1.9 KB | `/_next/static/chunks/1l4vje2i-i6r9.css` |
| 9 | stylesheet | 200 | 252.2 ms | 2.1 KB | `/_next/static/chunks/3rclu8sny0d0y.css` |
| 10 | stylesheet | 200 | 253.0 ms | 3.0 KB | `/_next/static/chunks/32twa8u_y80t4.css` |
| 11 | stylesheet | 200 | 253.4 ms | 2.0 KB | `/_next/static/chunks/00hdwsrzbw84_.css` |
| 12 | script | 200 | 253.8 ms | 1.6 KB | `/_next/static/chunks/3zruvx_ffrsp_.js` |
| 13 | script | 200 | 254.2 ms | 11.1 KB | `/_next/static/chunks/1_nedjwgk2y0n.js` |
| 14 | script | 200 | 254.4 ms | 45.5 KB | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 15 | script | 200 | 254.6 ms | 73.4 KB | `/_next/static/chunks/1xjxc2fgo7fd3.js` |

### Console Errors, Warnings & Page Errors

_None._

