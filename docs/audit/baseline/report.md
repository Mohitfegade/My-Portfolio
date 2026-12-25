# Site Audit Report (baseline)

- **URL:** `http://localhost:3005`
- **Timestamp:** 2026-12-25T03:51:22.989Z
- **Git HEAD:** `dee0679` (**dirty working tree** — 62 changed/untracked paths; measures current working tree, NOT HEAD)
- **Chromium executable:** `C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe`

## Summary (Playwright)

| Profile | Viewport | CLS | Shifts | LCP | FCP | TBT | Long Tasks | Total Bytes | Requests | Console Err / Warn | Page Errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | 1440x900 | 0.0000 | 0 | 2960.0 ms | 2960.0 ms | 2521.0 ms | 16 | 1.79 MB | 97 | 2 / 4 | 0 |
| mobile | 412x823 | 0.0000 | 0 | 2276.0 ms | 1776.0 ms | 4688.0 ms | 75 | 1.97 MB | 101 | 2 / 2 | 0 |

## Lighthouse

| Profile | Status | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | ok | 46 | 100 | 96 | 100 | 1812.7 ms | 1812.7 ms | 3005.2 ms | 0.0000 |
| mobile | ok | 75 | 100 | 96 | 100 | 1812.9 ms | 2422.7 ms | 632.0 ms | 0.0000 |

## Desktop Details

- **Throttling:** Network: none | CPU: 1x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/desktop/contact-sheet.jpg`)
- **LCP Element:** `div.relative.w-full > h1.w-full.font-display > span.block.overflow-hidden:nth-of-type(1) > span.block.text-var--ink` (span, size=330602, startTime=2960.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 453.5 KB | 24.7% |
| stylesheet | 59.6 KB | 3.2% |
| image | 715.0 KB | 39.0% |
| font | 188.2 KB | 10.3% |
| media | 296.9 KB | 16.2% |
| other | 122.1 KB | 6.7% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 249.9 ms | 62.0 ms | 12.0 ms |
| 2 | 314.1 ms | 77.0 ms | 27.0 ms |
| 3 | 545.2 ms | 2213.0 ms | 2163.0 ms |
| 4 | 2761.0 ms | 111.0 ms | 61.0 ms |
| 5 | 3439.8 ms | 87.0 ms | 37.0 ms |
| 6 | 3583.8 ms | 64.0 ms | 14.0 ms |
| 7 | 3657.8 ms | 119.0 ms | 69.0 ms |
| 8 | 7632.6 ms | 122.0 ms | 72.0 ms |
| 9 | 7777.2 ms | 57.0 ms | 7.0 ms |
| 10 | 7834.4 ms | 75.0 ms | 25.0 ms |
| 11 | 7909.9 ms | 61.0 ms | 11.0 ms |
| 12 | 7971.3 ms | 55.0 ms | 5.0 ms |
| 13 | 8027.1 ms | 58.0 ms | 8.0 ms |
| 14 | 8085.3 ms | 53.0 ms | 3.0 ms |
| 15 | 8138.6 ms | 51.0 ms | 1.0 ms |
| 16 | 8190.7 ms | 56.0 ms | 6.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 296.9 KB | 2877.7 ms | `/preloader/preloader.webm` |
| 2 | image | 200 | 82.5 KB | 40.5 ms | `/story/shadows/foliage-over.webp` |
| 3 | other | 200 | 75.3 KB | 0.0 ms | `/` |
| 4 | image | 200 | 75.2 KB | 37.6 ms | `/story/shadows/foliage-under.webp` |
| 5 | font | 200 | 73.1 KB | 36.8 ms | `/_next/static/media/3679aa72a9b9035f-s.p.0h6ig86gwutp4.woff2` |
| 6 | script | 200 | 70.9 KB | 39.1 ms | `/_next/static/chunks/376xacxxp_isp.js` |
| 7 | script | 200 | 53.2 KB | 40.1 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 8 | other | 200 | 46.8 KB | 8794.5 ms | `/sounds/PageTurnSound.mp3` |
| 9 | script | 200 | 44.5 KB | 39.0 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 10 | font | 200 | 39.8 KB | 37.0 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 11 | stylesheet | 200 | 35.0 KB | 37.6 ms | `/_next/static/chunks/1w-ftbyd1b5ee.css` |
| 12 | script | 200 | 34.5 KB | 40.3 ms | `/_next/static/chunks/0_64d2atlha51.js` |
| 13 | image | 200 | 30.9 KB | 2729.5 ms | `/projects/gst-saathi/cover.webp` |
| 14 | image | 200 | 29.9 KB | 2830.6 ms | `/story/textures/leather-navy-baked.webp` |
| 15 | script | 200 | 27.5 KB | 40.1 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 75.3 KB | `/` |
| 2 | font | 200 | 36.0 ms | 22.1 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 36.8 ms | 73.1 KB | `/_next/static/media/3679aa72a9b9035f-s.p.0h6ig86gwutp4.woff2` |
| 4 | font | 200 | 36.9 ms | 10.6 KB | `/_next/static/media/382deb9213921acf-s.p.2eanmhcy0knut.woff2` |
| 5 | font | 200 | 37.0 ms | 39.8 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 6 | font | 200 | 37.0 ms | 12.0 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 7 | font | 200 | 37.0 ms | 15.0 KB | `/_next/static/media/d902bc2bfdd0a4cb-s.p.1g73gv09-xcb6.woff2` |
| 8 | font | 200 | 37.1 ms | 15.6 KB | `/_next/static/media/e63b65bb308a9351-s.p.3j3877k49yy0l.woff2` |
| 9 | image | 200 | 37.2 ms | 9.1 KB | `/_next/image?url=%2Fportrait.png&w=640&q=75` |
| 10 | image | 200 | 37.2 ms | 690 B | `/skills/html/default.svg` |
| 11 | image | 200 | 37.3 ms | 1.1 KB | `/skills/css/default.svg` |
| 12 | image | 200 | 37.3 ms | 930 B | `/skills/javascript/default.svg` |
| 13 | image | 200 | 37.4 ms | 3.2 KB | `/skills/react/default.svg` |
| 14 | image | 200 | 37.4 ms | 1.0 KB | `/skills/tailwind-css/default.svg` |
| 15 | image | 200 | 37.5 ms | 2.5 KB | `/skills/postman/default.svg` |

### Console Errors, Warnings & Page Errors

- **ERROR:** Failed to load resource: the server responded with a status of 404 (Not Found)
- **ERROR:** Failed to load resource: the server responded with a status of 404 (Not Found)
- **WARN:** [.WebGL-0x1fc00c21200]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x1fc00c21200]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x1fc00c21200]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x1fc00c21200]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels (this message will no lon

## Mobile Details

- **Throttling:** Network: Slow 4G (1.6 Mbps down / 750 Kbps up / 150ms RTT) | CPU: 4x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/mobile/contact-sheet.jpg`)
- **LCP Element:** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, size=215888, startTime=2276.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 453.5 KB | 22.5% |
| stylesheet | 59.6 KB | 3.0% |
| image | 878.1 KB | 43.5% |
| font | 207.0 KB | 10.3% |
| media | 296.9 KB | 14.7% |
| other | 123.1 KB | 6.1% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 2070.1 ms | 93.0 ms | 43.0 ms |
| 2 | 2223.1 ms | 69.0 ms | 19.0 ms |
| 3 | 2447.3 ms | 77.0 ms | 27.0 ms |
| 4 | 5647.8 ms | 411.0 ms | 361.0 ms |
| 5 | 6787.2 ms | 97.0 ms | 47.0 ms |
| 6 | 6927.9 ms | 91.0 ms | 41.0 ms |
| 7 | 7128.8 ms | 88.0 ms | 38.0 ms |
| 8 | 7294.4 ms | 70.0 ms | 20.0 ms |
| 9 | 7967.7 ms | 61.0 ms | 11.0 ms |
| 10 | 8196.7 ms | 189.0 ms | 139.0 ms |
| 11 | 8386.5 ms | 54.0 ms | 4.0 ms |
| 12 | 8446.5 ms | 1249.0 ms | 1199.0 ms |
| 13 | 9699.6 ms | 106.0 ms | 56.0 ms |
| 14 | 9825.5 ms | 61.0 ms | 11.0 ms |
| 15 | 9903.1 ms | 127.0 ms | 77.0 ms |
| 16 | 10291.8 ms | 70.0 ms | 20.0 ms |
| 17 | 10902.2 ms | 121.0 ms | 71.0 ms |
| 18 | 11278.5 ms | 54.0 ms | 4.0 ms |
| 19 | 11418.7 ms | 117.0 ms | 67.0 ms |
| 20 | 11656.6 ms | 102.0 ms | 52.0 ms |
| 21 | 11792.2 ms | 76.0 ms | 26.0 ms |
| 22 | 11879.5 ms | 53.0 ms | 3.0 ms |
| 23 | 12172.5 ms | 50.0 ms | 0.0 ms |
| 24 | 13315.3 ms | 63.0 ms | 13.0 ms |
| 25 | 13437.7 ms | 387.0 ms | 337.0 ms |
| 26 | 14146.1 ms | 129.0 ms | 79.0 ms |
| 27 | 14276.5 ms | 99.0 ms | 49.0 ms |
| 28 | 14432.3 ms | 67.0 ms | 17.0 ms |
| 29 | 14657.6 ms | 54.0 ms | 4.0 ms |
| 30 | 14713.1 ms | 608.0 ms | 558.0 ms |
| 31 | 15321.4 ms | 234.0 ms | 184.0 ms |
| 32 | 15609.3 ms | 74.0 ms | 24.0 ms |
| 33 | 15813.5 ms | 55.0 ms | 5.0 ms |
| 34 | 15902.6 ms | 69.0 ms | 19.0 ms |
| 35 | 16125.9 ms | 52.0 ms | 2.0 ms |
| 36 | 16270.9 ms | 67.0 ms | 17.0 ms |
| 37 | 16369.4 ms | 63.0 ms | 13.0 ms |
| 38 | 16631.5 ms | 58.0 ms | 8.0 ms |
| 39 | 16713.4 ms | 147.0 ms | 97.0 ms |
| 40 | 16872.0 ms | 54.0 ms | 4.0 ms |
| 41 | 16928.4 ms | 53.0 ms | 3.0 ms |
| 42 | 17027.1 ms | 85.0 ms | 35.0 ms |
| 43 | 17160.1 ms | 92.0 ms | 42.0 ms |
| 44 | 17274.1 ms | 59.0 ms | 9.0 ms |
| 45 | 17493.0 ms | 69.0 ms | 19.0 ms |
| 46 | 17665.7 ms | 83.0 ms | 33.0 ms |
| 47 | 17802.3 ms | 78.0 ms | 28.0 ms |
| 48 | 18116.4 ms | 86.0 ms | 36.0 ms |
| 49 | 18300.1 ms | 81.0 ms | 31.0 ms |
| 50 | 18426.8 ms | 92.0 ms | 42.0 ms |
| 51 | 18725.0 ms | 87.0 ms | 37.0 ms |
| 52 | 18961.2 ms | 84.0 ms | 34.0 ms |
| 53 | 19092.1 ms | 88.0 ms | 38.0 ms |
| 54 | 19386.4 ms | 85.0 ms | 35.0 ms |
| 55 | 19531.4 ms | 88.0 ms | 38.0 ms |
| 56 | 19681.0 ms | 69.0 ms | 19.0 ms |
| 57 | 19972.8 ms | 81.0 ms | 31.0 ms |
| 58 | 20116.5 ms | 86.0 ms | 36.0 ms |
| 59 | 20248.3 ms | 88.0 ms | 38.0 ms |
| 60 | 20551.3 ms | 79.0 ms | 29.0 ms |
| 61 | 20735.2 ms | 86.0 ms | 36.0 ms |
| 62 | 20870.5 ms | 81.0 ms | 31.0 ms |
| 63 | 21149.9 ms | 70.0 ms | 20.0 ms |
| 64 | 21342.2 ms | 74.0 ms | 24.0 ms |
| 65 | 21451.6 ms | 85.0 ms | 35.0 ms |
| 66 | 21759.4 ms | 73.0 ms | 23.0 ms |
| 67 | 21903.0 ms | 58.0 ms | 8.0 ms |
| 68 | 22000.8 ms | 71.0 ms | 21.0 ms |
| 69 | 22252.3 ms | 72.0 ms | 22.0 ms |
| 70 | 22433.2 ms | 55.0 ms | 5.0 ms |
| 71 | 22533.0 ms | 66.0 ms | 16.0 ms |
| 72 | 22809.3 ms | 60.0 ms | 10.0 ms |
| 73 | 22915.3 ms | 74.0 ms | 24.0 ms |
| 74 | 23033.6 ms | 68.0 ms | 18.0 ms |
| 75 | 23304.6 ms | 66.0 ms | 16.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 296.9 KB | 9814.7 ms | `/preloader/preloader.webm` |
| 2 | image | 200 | 142.9 KB | 2854.5 ms | `/story/textures/leather-navy.webp` |
| 3 | image | 200 | 82.5 KB | 259.3 ms | `/story/shadows/foliage-over.webp` |
| 4 | other | 200 | 75.3 KB | 0.0 ms | `/` |
| 5 | image | 200 | 75.2 KB | 240.1 ms | `/story/shadows/foliage-under.webp` |
| 6 | font | 200 | 73.1 KB | 229.0 ms | `/_next/static/media/3679aa72a9b9035f-s.p.0h6ig86gwutp4.woff2` |
| 7 | script | 200 | 70.9 KB | 246.1 ms | `/_next/static/chunks/376xacxxp_isp.js` |
| 8 | script | 200 | 53.2 KB | 253.9 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 9 | other | 200 | 46.8 KB | 15302.7 ms | `/sounds/PageTurnSound.mp3` |
| 10 | script | 200 | 44.5 KB | 245.5 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 11 | font | 200 | 39.8 KB | 230.9 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 12 | stylesheet | 200 | 35.0 KB | 240.5 ms | `/_next/static/chunks/1w-ftbyd1b5ee.css` |
| 13 | script | 200 | 34.5 KB | 257.9 ms | `/_next/static/chunks/0_64d2atlha51.js` |
| 14 | image | 200 | 30.9 KB | 9639.8 ms | `/projects/gst-saathi/cover.webp` |
| 15 | script | 200 | 27.5 KB | 254.5 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 75.3 KB | `/` |
| 2 | font | 200 | 226.5 ms | 22.1 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 229.0 ms | 73.1 KB | `/_next/static/media/3679aa72a9b9035f-s.p.0h6ig86gwutp4.woff2` |
| 4 | font | 200 | 229.8 ms | 10.6 KB | `/_next/static/media/382deb9213921acf-s.p.2eanmhcy0knut.woff2` |
| 5 | font | 200 | 230.9 ms | 39.8 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 6 | font | 200 | 231.5 ms | 12.0 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 7 | font | 200 | 232.5 ms | 15.0 KB | `/_next/static/media/d902bc2bfdd0a4cb-s.p.1g73gv09-xcb6.woff2` |
| 8 | font | 200 | 233.4 ms | 15.6 KB | `/_next/static/media/e63b65bb308a9351-s.p.3j3877k49yy0l.woff2` |
| 9 | image | 200 | 234.4 ms | 16.2 KB | `/_next/image?url=%2Fportrait.png&w=1080&q=75` |
| 10 | image | 200 | 235.9 ms | 690 B | `/skills/html/default.svg` |
| 11 | image | 200 | 236.7 ms | 1.1 KB | `/skills/css/default.svg` |
| 12 | image | 200 | 237.4 ms | 930 B | `/skills/javascript/default.svg` |
| 13 | image | 200 | 237.8 ms | 3.2 KB | `/skills/react/default.svg` |
| 14 | image | 200 | 238.2 ms | 1.0 KB | `/skills/tailwind-css/default.svg` |
| 15 | image | 200 | 238.4 ms | 2.5 KB | `/skills/postman/default.svg` |

### Console Errors, Warnings & Page Errors

- **ERROR:** Failed to load resource: the server responded with a status of 404 (Not Found)
- **ERROR:** Failed to load resource: the server responded with a status of 404 (Not Found)
- **WARN:** The resource http://localhost:3005/_next/image?url=%2Fportrait.png&w=640&q=75 was preloaded using link preload but not used within a few sec
- **WARN:** The resource http://localhost:3005/_next/image?url=%2Fportrait.png&w=256&q=75 was preloaded using link preload but not used within a few sec

