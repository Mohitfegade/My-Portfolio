# Site Audit Report (final)

- **URL:** `http://localhost:3005`
- **Timestamp:** 2026-12-25T04:01:23.597Z
- **Git HEAD:** `dee0679` (**dirty working tree** — 110 changed/untracked paths; measures current working tree, NOT HEAD)
- **Chromium executable:** `C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe`

## Summary (Playwright)

| Profile | Viewport | CLS | Shifts | LCP | FCP | TBT | Long Tasks | Total Bytes | Requests | Console Err / Warn | Page Errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | 1440x900 | 0.0000 | 0 | 2008.0 ms | 2008.0 ms | 1468.0 ms | 7 | 1.37 MB | 61 | 0 / 4 | 0 |
| mobile | 412x823 | 0.0000 | 0 | 2144.0 ms | 1984.0 ms | 5580.0 ms | 112 | 1.41 MB | 61 | 0 / 0 | 0 |

## Lighthouse

| Profile | Status | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | ok | 45 | 100 | 100 | 100 | 1966.6 ms | 1966.6 ms | 4152.7 ms | 0.0039 |
| mobile | ok | 73 | 100 | 100 | 100 | 1964.6 ms | 1968.2 ms | 967.1 ms | 0.0000 |

## Desktop Details

- **Throttling:** Network: none | CPU: 1x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/desktop/contact-sheet.jpg`)
- **LCP Element:** `div.relative.w-full > h1.w-full.font-display > span.block.overflow-hidden:nth-of-type(1) > span.block.text-var--ink` (span, size=330602, startTime=2008.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 490.6 KB | 35.0% |
| stylesheet | 65.5 KB | 4.7% |
| image | 274.4 KB | 19.6% |
| font | 150.5 KB | 10.7% |
| media | 297.8 KB | 21.2% |
| other | 123.2 KB | 8.8% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 270.7 ms | 63.0 ms | 13.0 ms |
| 2 | 336.9 ms | 53.0 ms | 3.0 ms |
| 3 | 523.6 ms | 1346.0 ms | 1296.0 ms |
| 4 | 1870.9 ms | 75.0 ms | 25.0 ms |
| 5 | 2716.8 ms | 84.0 ms | 34.0 ms |
| 6 | 6689.8 ms | 140.0 ms | 90.0 ms |
| 7 | 6831.5 ms | 57.0 ms | 7.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 297.8 KB | 1949.8 ms | `/preloader/preloader.webm` |
| 2 | image | 200 | 83.4 KB | 1946.4 ms | `/story/shadows/foliage-over.webp` |
| 3 | image | 200 | 76.1 KB | 1946.3 ms | `/story/shadows/foliage-under.webp` |
| 4 | other | 200 | 75.5 KB | 0.0 ms | `/` |
| 5 | font | 200 | 74.0 KB | 1915.5 ms | `/_next/static/media/3679aa72a9b9035f-s.0h6ig86gwutp4.woff2` |
| 6 | script | 200 | 73.3 KB | 97.0 ms | `/_next/static/chunks/1xjxc2fgo7fd3.js` |
| 7 | script | 200 | 54.1 KB | 98.4 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 8 | other | 200 | 47.7 KB | 7879.2 ms | `/sounds/PageTurnSound.mp3` |
| 9 | script | 200 | 45.4 KB | 96.9 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 10 | font | 200 | 40.7 KB | 95.9 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 11 | stylesheet | 200 | 35.9 KB | 96.3 ms | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 12 | script | 200 | 33.7 KB | 98.7 ms | `/_next/static/chunks/1eufv9l7mqp0a.js` |
| 13 | image | 200 | 30.8 KB | 1913.8 ms | `/story/textures/leather-navy-baked.webp` |
| 14 | script | 200 | 28.4 KB | 98.8 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |
| 15 | image | 200 | 27.1 KB | 1869.8 ms | `/preloader/preloader-last.webp` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 75.5 KB | `/` |
| 2 | font | 200 | 95.4 ms | 23.0 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 95.9 ms | 40.7 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 4 | font | 200 | 96.1 ms | 12.9 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 5 | image | 200 | 96.2 ms | 10.0 KB | `/_next/image?url=%2Fportrait.png&w=640&q=75` |
| 6 | stylesheet | 200 | 96.3 ms | 35.9 KB | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 7 | stylesheet | 200 | 96.4 ms | 21.1 KB | `/_next/static/chunks/42dp-oo2c1d89.css` |
| 8 | stylesheet | 200 | 96.5 ms | 1.8 KB | `/_next/static/chunks/1l4vje2i-i6r9.css` |
| 9 | stylesheet | 200 | 96.5 ms | 2.0 KB | `/_next/static/chunks/3rclu8sny0d0y.css` |
| 10 | stylesheet | 200 | 96.6 ms | 2.9 KB | `/_next/static/chunks/32twa8u_y80t4.css` |
| 11 | stylesheet | 200 | 96.7 ms | 1.9 KB | `/_next/static/chunks/00hdwsrzbw84_.css` |
| 12 | script | 200 | 96.8 ms | 1.5 KB | `/_next/static/chunks/3zruvx_ffrsp_.js` |
| 13 | script | 200 | 96.9 ms | 10.9 KB | `/_next/static/chunks/1_nedjwgk2y0n.js` |
| 14 | script | 200 | 96.9 ms | 45.4 KB | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 15 | script | 200 | 97.0 ms | 73.3 KB | `/_next/static/chunks/1xjxc2fgo7fd3.js` |

### Console Errors, Warnings & Page Errors

- **WARN:** [.WebGL-0x769c01062400]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x769c01062400]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x769c01062400]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
- **WARN:** [.WebGL-0x769c01062400]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels (this message will no lo

## Mobile Details

- **Throttling:** Network: Slow 4G (1.6 Mbps down / 750 Kbps up / 150ms RTT) | CPU: 4x
- **Filmstrip:** 30/30 frames @ 200ms (`filmstrip/mobile/contact-sheet.jpg`)
- **LCP Element:** `div.relative.flex > div.relative.h-full > div.relative.h-full > img.object-contain.object-bottom` (img, size=215888, startTime=2144.0 ms)

### Bytes by Resource Type

| Type | Bytes | Share |
| --- | ---: | ---: |
| script | 499.3 KB | 34.6% |
| stylesheet | 65.5 KB | 4.5% |
| image | 269.1 KB | 18.6% |
| font | 186.0 KB | 12.9% |
| media | 297.8 KB | 20.6% |
| other | 125.9 KB | 8.7% |

### Layout Shifts

_No layout-shift entries recorded._

### Long Tasks

| # | Start | Duration | Blocking (>50ms) |
| ---: | ---: | ---: | ---: |
| 1 | 2212.0 ms | 98.0 ms | 48.0 ms |
| 2 | 4871.2 ms | 528.0 ms | 478.0 ms |
| 3 | 5410.6 ms | 684.0 ms | 634.0 ms |
| 4 | 6132.3 ms | 231.0 ms | 181.0 ms |
| 5 | 6659.9 ms | 123.0 ms | 73.0 ms |
| 6 | 6784.9 ms | 94.0 ms | 44.0 ms |
| 7 | 7024.5 ms | 92.0 ms | 42.0 ms |
| 8 | 7306.0 ms | 101.0 ms | 51.0 ms |
| 9 | 7537.2 ms | 51.0 ms | 1.0 ms |
| 10 | 7670.1 ms | 55.0 ms | 5.0 ms |
| 11 | 7908.0 ms | 111.0 ms | 61.0 ms |
| 12 | 8019.3 ms | 64.0 ms | 14.0 ms |
| 13 | 8092.3 ms | 960.0 ms | 910.0 ms |
| 14 | 9054.9 ms | 124.0 ms | 74.0 ms |
| 15 | 9257.0 ms | 90.0 ms | 40.0 ms |
| 16 | 9520.7 ms | 61.0 ms | 11.0 ms |
| 17 | 9980.5 ms | 53.0 ms | 3.0 ms |
| 18 | 10110.4 ms | 138.0 ms | 88.0 ms |
| 19 | 10317.9 ms | 76.0 ms | 26.0 ms |
| 20 | 10549.5 ms | 157.0 ms | 107.0 ms |
| 21 | 10757.4 ms | 164.0 ms | 114.0 ms |
| 22 | 10995.1 ms | 78.0 ms | 28.0 ms |
| 23 | 11229.7 ms | 58.0 ms | 8.0 ms |
| 24 | 11431.4 ms | 52.0 ms | 2.0 ms |
| 25 | 11484.6 ms | 134.0 ms | 84.0 ms |
| 26 | 11783.8 ms | 55.0 ms | 5.0 ms |
| 27 | 13378.1 ms | 85.0 ms | 35.0 ms |
| 28 | 13469.2 ms | 127.0 ms | 77.0 ms |
| 29 | 13654.3 ms | 72.0 ms | 22.0 ms |
| 30 | 13960.8 ms | 59.0 ms | 9.0 ms |
| 31 | 14141.8 ms | 60.0 ms | 10.0 ms |
| 32 | 14202.6 ms | 70.0 ms | 20.0 ms |
| 33 | 14274.8 ms | 91.0 ms | 41.0 ms |
| 34 | 14447.2 ms | 550.0 ms | 500.0 ms |
| 35 | 14998.5 ms | 116.0 ms | 66.0 ms |
| 36 | 15241.0 ms | 51.0 ms | 1.0 ms |
| 37 | 15449.0 ms | 93.0 ms | 43.0 ms |
| 38 | 15677.4 ms | 78.0 ms | 28.0 ms |
| 39 | 15760.4 ms | 55.0 ms | 5.0 ms |
| 40 | 15860.2 ms | 53.0 ms | 3.0 ms |
| 41 | 15940.5 ms | 67.0 ms | 17.0 ms |
| 42 | 16295.4 ms | 54.0 ms | 4.0 ms |
| 43 | 16433.5 ms | 58.0 ms | 8.0 ms |
| 44 | 16521.5 ms | 137.0 ms | 87.0 ms |
| 45 | 16660.8 ms | 63.0 ms | 13.0 ms |
| 46 | 16770.9 ms | 57.0 ms | 7.0 ms |
| 47 | 16830.5 ms | 105.0 ms | 55.0 ms |
| 48 | 16954.1 ms | 85.0 ms | 35.0 ms |
| 49 | 17115.5 ms | 84.0 ms | 34.0 ms |
| 50 | 17207.3 ms | 59.0 ms | 9.0 ms |
| 51 | 17267.3 ms | 91.0 ms | 41.0 ms |
| 52 | 17360.9 ms | 89.0 ms | 39.0 ms |
| 53 | 17599.7 ms | 55.0 ms | 5.0 ms |
| 54 | 17658.0 ms | 84.0 ms | 34.0 ms |
| 55 | 17755.2 ms | 53.0 ms | 3.0 ms |
| 56 | 17811.2 ms | 50.0 ms | 0.0 ms |
| 57 | 17909.7 ms | 81.0 ms | 31.0 ms |
| 58 | 17991.8 ms | 55.0 ms | 5.0 ms |
| 59 | 18064.1 ms | 77.0 ms | 27.0 ms |
| 60 | 18147.5 ms | 51.0 ms | 1.0 ms |
| 61 | 18199.4 ms | 58.0 ms | 8.0 ms |
| 62 | 18315.6 ms | 53.0 ms | 3.0 ms |
| 63 | 18382.8 ms | 89.0 ms | 39.0 ms |
| 64 | 18474.9 ms | 51.0 ms | 1.0 ms |
| 65 | 18577.1 ms | 91.0 ms | 41.0 ms |
| 66 | 18669.3 ms | 56.0 ms | 6.0 ms |
| 67 | 18726.2 ms | 85.0 ms | 35.0 ms |
| 68 | 18834.4 ms | 53.0 ms | 3.0 ms |
| 69 | 18888.5 ms | 56.0 ms | 6.0 ms |
| 70 | 19032.8 ms | 106.0 ms | 56.0 ms |
| 71 | 19200.0 ms | 52.0 ms | 2.0 ms |
| 72 | 19256.3 ms | 53.0 ms | 3.0 ms |
| 73 | 19311.9 ms | 54.0 ms | 4.0 ms |
| 74 | 19373.2 ms | 90.0 ms | 40.0 ms |
| 75 | 19529.3 ms | 80.0 ms | 30.0 ms |
| 76 | 19611.0 ms | 58.0 ms | 8.0 ms |
| 77 | 19670.5 ms | 51.0 ms | 1.0 ms |
| 78 | 19784.4 ms | 65.0 ms | 15.0 ms |
| 79 | 19868.1 ms | 113.0 ms | 63.0 ms |
| 80 | 20048.1 ms | 110.0 ms | 60.0 ms |
| 81 | 20202.3 ms | 119.0 ms | 69.0 ms |
| 82 | 20324.6 ms | 52.0 ms | 2.0 ms |
| 83 | 20385.9 ms | 54.0 ms | 4.0 ms |
| 84 | 20562.2 ms | 81.0 ms | 31.0 ms |
| 85 | 20738.0 ms | 80.0 ms | 30.0 ms |
| 86 | 20879.1 ms | 71.0 ms | 21.0 ms |
| 87 | 20959.7 ms | 51.0 ms | 1.0 ms |
| 88 | 21160.9 ms | 78.0 ms | 28.0 ms |
| 89 | 21290.2 ms | 69.0 ms | 19.0 ms |
| 90 | 21398.6 ms | 78.0 ms | 28.0 ms |
| 91 | 21657.8 ms | 74.0 ms | 24.0 ms |
| 92 | 21857.3 ms | 64.0 ms | 14.0 ms |
| 93 | 21957.0 ms | 76.0 ms | 26.0 ms |
| 94 | 22208.4 ms | 70.0 ms | 20.0 ms |
| 95 | 22361.3 ms | 63.0 ms | 13.0 ms |
| 96 | 22461.9 ms | 81.0 ms | 31.0 ms |
| 97 | 22705.8 ms | 65.0 ms | 15.0 ms |
| 98 | 22888.6 ms | 69.0 ms | 19.0 ms |
| 99 | 22997.8 ms | 75.0 ms | 25.0 ms |
| 100 | 23234.0 ms | 75.0 ms | 25.0 ms |
| 101 | 23390.2 ms | 70.0 ms | 20.0 ms |
| 102 | 23498.6 ms | 86.0 ms | 36.0 ms |
| 103 | 23722.1 ms | 71.0 ms | 21.0 ms |
| 104 | 23873.5 ms | 66.0 ms | 16.0 ms |
| 105 | 23978.8 ms | 75.0 ms | 25.0 ms |
| 106 | 24213.9 ms | 68.0 ms | 18.0 ms |
| 107 | 24394.4 ms | 74.0 ms | 24.0 ms |
| 108 | 24505.6 ms | 71.0 ms | 21.0 ms |
| 109 | 24740.0 ms | 68.0 ms | 18.0 ms |
| 110 | 24891.5 ms | 66.0 ms | 16.0 ms |
| 111 | 24994.8 ms | 82.0 ms | 32.0 ms |
| 112 | 25216.4 ms | 67.0 ms | 17.0 ms |

### Top 15 Requests by Bytes

| # | Type | Status | Bytes | Start | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | media | 206 | 297.8 KB | 9210.2 ms | `/preloader/preloader.webm` |
| 2 | image | 200 | 83.4 KB | 4664.4 ms | `/story/shadows/foliage-over.webp` |
| 3 | image | 200 | 76.1 KB | 4663.6 ms | `/story/shadows/foliage-under.webp` |
| 4 | other | 200 | 75.5 KB | 0.0 ms | `/` |
| 5 | font | 200 | 74.0 KB | 2961.4 ms | `/_next/static/media/3679aa72a9b9035f-s.0h6ig86gwutp4.woff2` |
| 6 | script | 200 | 73.3 KB | 351.9 ms | `/_next/static/chunks/1xjxc2fgo7fd3.js` |
| 7 | script | 200 | 54.1 KB | 374.8 ms | `/_next/static/chunks/1z6u4yw254vkc.js` |
| 8 | other | 200 | 47.7 KB | 14982.9 ms | `/sounds/PageTurnSound.mp3` |
| 9 | script | 200 | 45.4 KB | 351.7 ms | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 10 | font | 200 | 40.7 KB | 339.4 ms | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 11 | stylesheet | 200 | 35.9 KB | 342.2 ms | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 12 | script | 200 | 33.7 KB | 379.9 ms | `/_next/static/chunks/1eufv9l7mqp0a.js` |
| 13 | image | 200 | 30.8 KB | 2524.0 ms | `/story/textures/leather-navy-baked.webp` |
| 14 | script | 200 | 28.4 KB | 380.8 ms | `/_next/static/chunks/0xvzzc4yru6vx.js` |
| 15 | image | 200 | 27.1 KB | 9051.5 ms | `/preloader/preloader-last.webp` |

### Top 15 Requests by Start Time

| # | Type | Status | Start | Bytes | URL |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | other | 200 | 0.0 ms | 75.5 KB | `/` |
| 2 | font | 200 | 336.7 ms | 23.0 KB | `/_next/static/media/237858b39a32779d-s.p.2cyn07wtgehh0.woff2` |
| 3 | font | 200 | 339.4 ms | 40.7 KB | `/_next/static/media/53897e768d329f66-s.p.3t6q91iet4nsy.woff2` |
| 4 | font | 200 | 340.4 ms | 12.9 KB | `/_next/static/media/6e7755c9813efd51-s.p.0pan85mumqyf3.woff2` |
| 5 | image | 200 | 341.1 ms | 17.1 KB | `/_next/image?url=%2Fportrait.png&w=1080&q=75` |
| 6 | stylesheet | 200 | 342.2 ms | 35.9 KB | `/_next/static/chunks/2r3owpmjryo8e.css` |
| 7 | stylesheet | 200 | 342.9 ms | 21.1 KB | `/_next/static/chunks/42dp-oo2c1d89.css` |
| 8 | stylesheet | 200 | 344.0 ms | 1.8 KB | `/_next/static/chunks/1l4vje2i-i6r9.css` |
| 9 | stylesheet | 200 | 347.4 ms | 2.0 KB | `/_next/static/chunks/3rclu8sny0d0y.css` |
| 10 | stylesheet | 200 | 348.5 ms | 2.9 KB | `/_next/static/chunks/32twa8u_y80t4.css` |
| 11 | stylesheet | 200 | 349.2 ms | 1.9 KB | `/_next/static/chunks/00hdwsrzbw84_.css` |
| 12 | script | 200 | 350.4 ms | 1.5 KB | `/_next/static/chunks/3zruvx_ffrsp_.js` |
| 13 | script | 200 | 351.2 ms | 10.9 KB | `/_next/static/chunks/1_nedjwgk2y0n.js` |
| 14 | script | 200 | 351.7 ms | 45.4 KB | `/_next/static/chunks/2tgpdtu_4-emo.js` |
| 15 | script | 200 | 351.9 ms | 73.3 KB | `/_next/static/chunks/1xjxc2fgo7fd3.js` |

### Console Errors, Warnings & Page Errors

_None._

