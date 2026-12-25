# Site Audit Report (final)

- **URL:** `http://localhost:3005`
- **Timestamp:** 2026-12-25T04:35:35.728Z
- **Git HEAD:** `dee0679` (**dirty working tree** — 124 changed/untracked paths; measures current working tree, NOT HEAD)
- **Chromium executable:** `C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe`

## Summary (Playwright)

| Profile | Viewport | CLS | Shifts | LCP | FCP | TBT | Long Tasks | Total Bytes | Requests | Console Err / Warn | Page Errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | 1440x900 | 0.0000 | 0 | 856.0 ms | 856.0 ms | 802.0 ms | 12 | 1.23 MB | 62 | 0 / 4 | 0 |
| mobile | 412x823 | 0.0000 | 0 | 1648.0 ms | 1504.0 ms | 4620.0 ms | 57 | 1.39 MB | 59 | 0 / 0 | 0 |

## Lighthouse

| Profile | Status | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | ok | 44 | 100 | 100 | 100 | 1962.4 ms | 1962.4 ms | 4288.0 ms | 0.0077 |
| mobile | ok | 77 | 100 | 100 | 100 | 1962.1 ms | 2040.1 ms | 649.5 ms | 0.0000 |

## Desktop Details

- **Throttling:** Network: none | CPU: 1x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/desktop/contact-sheet.jpg`)
- **LCP Element:** `div.relative.w-full > h1.w-full.font-display > span.block.overflow-hidden:nth-of-type(1) > span.block.text-var--ink` (span, size=330602, startTime=856.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 504.6 KB | 39.9% |
| stylesheet | 65.6 KB | 5.2% |
| image | 119.6 KB | 9.5% |
| font | 150.9 KB | 11.9% |
| media | 297.8 KB | 23.6% |
| other | 124.7 KB | 9.9% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 149.1 ms | 566.0 ms | 516.0 ms |
| 2 | 740.4 ms | 66.0 ms | 16.0 ms |
| 3 | 873.8 ms | 58.0 ms | 8.0 ms |
| 4 | 1275.3 ms | 68.0 ms | 18.0 ms |
| 5 | 1511.3 ms | 113.0 ms | 63.0 ms |
| 6 | 2161.7 ms | 100.0 ms | 50.0 ms |
| 7 | 6071.4 ms | 139.0 ms | 89.0 ms |
| 8 | 6212.1 ms | 55.0 ms | 5.0 ms |
| 9 | 6268.3 ms | 63.0 ms | 13.0 ms |
| 10 | 6331.9 ms | 60.0 ms | 10.0 ms |
| 11 | 6392.5 ms | 59.0 ms | 9.0 ms |
| 12 | 6452.3 ms | 55.0 ms | 5.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 296.6 KB | 714.8 ms | `/preloader/preloader.webm` |
| 2 | other | 200 | 77.0 KB | 0.0 ms | `/` |
| 3 | font | 200 | 74.1 KB | 1537.0 ms | `/_next/static/media/3679aa72a9b9035f-s.0h6ig86gwutp4.woff2` |
| 4 | script | 200 | 73.4 KB | 101.0 ms | `/_next/static/chunks/1xjxc2fgo7fd3.js` |
| 5 | script | 200 | 54.2 KB | 102.6 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 6 | other | 200 | 47.8 KB | 7243.7 ms | `/sounds/PageTurnSound.mp3` |
| 7 | script | 200 | 45.5 KB | 100.9 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 8 | script | 200 | 45.4 KB | 102.7 ms | `/_next/static/chunks/06u8b8wnzvm_5.js` |
| 9 | font | 200 | 40.8 KB | 99.6 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 10 | stylesheet | 200 | 36.0 KB | 100.1 ms | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 11 | image | 200 | 30.9 KB | 1534.2 ms | `/story/textures/leather-navy-baked.webp` |
| 12 | script | 200 | 28.5 KB | 102.4 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |
| 13 | image | 200 | 27.2 KB | 99.9 ms | `/preloader/preloader-last.webp` |
| 14 | font | 200 | 23.1 KB | 99.0 ms | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 15 | script | 200 | 22.1 KB | 102.5 ms | `/_next/static/chunks/2yj6tbu1m5i-d.js` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 77.0 KB | `/` |
| 2 | font | 200 | 99.0 ms | 23.1 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 99.6 ms | 40.8 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 4 | font | 200 | 99.8 ms | 13.0 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 5 | image | 200 | 99.9 ms | 27.2 KB | `/preloader/preloader-last.webp` |
| 6 | image | 200 | 100.0 ms | 10.1 KB | `/_next/image?url=%2Fportrait.png&w=640&q=75` |
| 7 | stylesheet | 200 | 100.1 ms | 36.0 KB | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 8 | stylesheet | 200 | 100.2 ms | 20.7 KB | `/_next/static/chunks/36gvms46rvhub.css` |
| 9 | stylesheet | 200 | 100.3 ms | 1.9 KB | `/_next/static/chunks/1l4vje2i-i6r9.css` |
| 10 | stylesheet | 200 | 100.4 ms | 2.1 KB | `/_next/static/chunks/13px5m6883pde.css` |
| 11 | stylesheet | 200 | 100.5 ms | 3.0 KB | `/_next/static/chunks/0i9znzy4g_s77.css` |
| 12 | stylesheet | 200 | 100.6 ms | 2.0 KB | `/_next/static/chunks/00hdwsrzbw84_.css` |
| 13 | script | 200 | 100.7 ms | 1.6 KB | `/_next/static/chunks/3zruvx_ffrsp_.js` |
| 14 | script | 200 | 100.8 ms | 11.1 KB | `/_next/static/chunks/1_nedjwgk2y0n.js` |
| 15 | script | 200 | 100.9 ms | 45.5 KB | `/_next/static/chunks/2tgpdtu_4-emo.js` |

### Console Errors, Warnings & Page Errors

- **WARN:** [.WebGL-0x56a401486000]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x56a401486000]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x56a401486000]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x56a401486000]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels (this message will no lo

## Mobile Details

- **Throttling:** Network: Slow 4G (1.6 Mbps down / 750 Kbps up / 150ms RTT) | CPU: 4x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/mobile/contact-sheet.jpg`)
- **LCP Element:** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, size=215888, startTime=1648.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 499.7 KB | 35.2% |
| stylesheet | 65.6 KB | 4.6% |
| image | 108.6 KB | 7.6% |
| font | 186.6 KB | 13.1% |
| media | 433.2 KB | 30.5% |
| other | 127.6 KB | 9.0% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 1505.1 ms | 112.0 ms | 62.0 ms |
| 2 | 1801.2 ms | 72.0 ms | 22.0 ms |
| 3 | 2957.5 ms | 416.0 ms | 366.0 ms |
| 4 | 4182.2 ms | 122.0 ms | 72.0 ms |
| 5 | 4338.7 ms | 101.0 ms | 51.0 ms |
| 6 | 4442.0 ms | 392.0 ms | 342.0 ms |
| 7 | 4911.6 ms | 87.0 ms | 37.0 ms |
| 8 | 5126.7 ms | 71.0 ms | 21.0 ms |
| 9 | 5214.1 ms | 419.0 ms | 369.0 ms |
| 10 | 5633.5 ms | 72.0 ms | 22.0 ms |
| 11 | 5716.9 ms | 330.0 ms | 280.0 ms |
| 12 | 6065.5 ms | 80.0 ms | 30.0 ms |
| 13 | 6722.4 ms | 118.0 ms | 68.0 ms |
| 14 | 7221.2 ms | 106.0 ms | 56.0 ms |
| 15 | 7355.9 ms | 77.0 ms | 27.0 ms |
| 16 | 7542.9 ms | 68.0 ms | 18.0 ms |
| 17 | 8168.1 ms | 70.0 ms | 20.0 ms |
| 18 | 9465.8 ms | 1935.0 ms | 1885.0 ms |
| 19 | 11452.5 ms | 113.0 ms | 63.0 ms |
| 20 | 11603.7 ms | 104.0 ms | 54.0 ms |
| 21 | 11744.3 ms | 92.0 ms | 42.0 ms |
| 22 | 11848.6 ms | 70.0 ms | 20.0 ms |
| 23 | 11974.2 ms | 52.0 ms | 2.0 ms |
| 24 | 12246.7 ms | 134.0 ms | 84.0 ms |
| 25 | 12396.7 ms | 59.0 ms | 9.0 ms |
| 26 | 12464.5 ms | 61.0 ms | 11.0 ms |
| 27 | 12536.2 ms | 127.0 ms | 77.0 ms |
| 28 | 12668.4 ms | 79.0 ms | 29.0 ms |
| 29 | 12776.3 ms | 57.0 ms | 7.0 ms |
| 30 | 12872.2 ms | 59.0 ms | 9.0 ms |
| 31 | 12997.7 ms | 53.0 ms | 3.0 ms |
| 32 | 13066.5 ms | 57.0 ms | 7.0 ms |
| 33 | 13126.6 ms | 76.0 ms | 26.0 ms |
| 34 | 13415.0 ms | 51.0 ms | 1.0 ms |
| 35 | 13524.4 ms | 50.0 ms | 0.0 ms |
| 36 | 13626.5 ms | 90.0 ms | 40.0 ms |
| 37 | 13916.8 ms | 53.0 ms | 3.0 ms |
| 38 | 14077.3 ms | 50.0 ms | 0.0 ms |
| 39 | 14175.7 ms | 80.0 ms | 30.0 ms |
| 40 | 14464.1 ms | 50.0 ms | 0.0 ms |
| 41 | 14575.9 ms | 52.0 ms | 2.0 ms |
| 42 | 14675.3 ms | 79.0 ms | 29.0 ms |
| 43 | 14960.6 ms | 52.0 ms | 2.0 ms |
| 44 | 15159.1 ms | 54.0 ms | 4.0 ms |
| 45 | 15261.4 ms | 83.0 ms | 33.0 ms |
| 46 | 15549.6 ms | 51.0 ms | 1.0 ms |
| 47 | 15660.6 ms | 50.0 ms | 0.0 ms |
| 48 | 15760.5 ms | 83.0 ms | 33.0 ms |
| 49 | 16262.5 ms | 75.0 ms | 25.0 ms |
| 50 | 16720.9 ms | 88.0 ms | 38.0 ms |
| 51 | 17162.6 ms | 73.0 ms | 23.0 ms |
| 52 | 17597.2 ms | 81.0 ms | 31.0 ms |
| 53 | 18046.4 ms | 76.0 ms | 26.0 ms |
| 54 | 18492.3 ms | 84.0 ms | 34.0 ms |
| 55 | 18916.4 ms | 77.0 ms | 27.0 ms |
| 56 | 19358.4 ms | 79.0 ms | 29.0 ms |
| 57 | 19778.4 ms | 68.0 ms | 18.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 296.6 KB | 1489.4 ms | `/preloader/preloader.webm` |
| 2 | media | 206 | 126.7 KB | 6163.8 ms | `/preloader/preloader.webm` |
| 3 | other | 200 | 77.0 KB | 0.0 ms | `/` |
| 4 | font | 200 | 74.1 KB | 9812.6 ms | `/_next/static/media/3679aa72a9b9035f-s.0h6ig86gwutp4.woff2` |
| 5 | script | 200 | 73.4 KB | 318.3 ms | `/_next/static/chunks/1xjxc2fgo7fd3.js` |
| 6 | script | 200 | 54.2 KB | 333.7 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 7 | other | 200 | 47.8 KB | 11677.2 ms | `/sounds/PageTurnSound.mp3` |
| 8 | script | 200 | 45.5 KB | 317.5 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 9 | script | 200 | 45.4 KB | 334.1 ms | `/_next/static/chunks/06u8b8wnzvm_5.js` |
| 10 | font | 200 | 40.8 KB | 304.3 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 11 | stylesheet | 200 | 36.0 KB | 309.4 ms | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 12 | image | 200 | 30.9 KB | 9562.3 ms | `/story/textures/leather-navy-baked.webp` |
| 13 | script | 200 | 28.5 KB | 332.2 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |
| 14 | image | 200 | 27.2 KB | 306.2 ms | `/preloader/preloader-last.webp` |
| 15 | font | 200 | 23.1 KB | 301.8 ms | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 77.0 KB | `/` |
| 2 | font | 200 | 301.8 ms | 23.1 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 304.3 ms | 40.8 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 4 | font | 200 | 305.4 ms | 13.0 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 5 | image | 200 | 306.2 ms | 27.2 KB | `/preloader/preloader-last.webp` |
| 6 | image | 200 | 307.1 ms | 17.2 KB | `/_next/image?url=%2Fportrait.png&w=1080&q=75` |
| 7 | stylesheet | 200 | 309.4 ms | 36.0 KB | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 8 | stylesheet | 200 | 310.3 ms | 20.7 KB | `/_next/static/chunks/36gvms46rvhub.css` |
| 9 | stylesheet | 200 | 311.1 ms | 1.9 KB | `/_next/static/chunks/1l4vje2i-i6r9.css` |
| 10 | stylesheet | 200 | 312.0 ms | 2.1 KB | `/_next/static/chunks/13px5m6883pde.css` |
| 11 | stylesheet | 200 | 313.0 ms | 3.0 KB | `/_next/static/chunks/0i9znzy4g_s77.css` |
| 12 | stylesheet | 200 | 313.8 ms | 2.0 KB | `/_next/static/chunks/00hdwsrzbw84_.css` |
| 13 | script | 200 | 314.9 ms | 1.6 KB | `/_next/static/chunks/3zruvx_ffrsp_.js` |
| 14 | script | 200 | 316.4 ms | 11.1 KB | `/_next/static/chunks/1_nedjwgk2y0n.js` |
| 15 | script | 200 | 317.5 ms | 45.5 KB | `/_next/static/chunks/2tgpdtu_4-emo.js` |

### Console Errors, Warnings & Page Errors

_None._

