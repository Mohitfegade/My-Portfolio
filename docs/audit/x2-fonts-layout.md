# X2 — Fonts, Layout & Global CSS

## Files Edited

- [lib/fonts.ts](file:///d:/MSFPortfolio/lib/fonts.ts) (created)
- [app/layout.tsx](file:///d:/MSFPortfolio/app/layout.tsx)
- [app/globals.css](file:///d:/MSFPortfolio/app/globals.css)
- [config/next/images.js](file:///d:/MSFPortfolio/config/next/images.js) (created)
- [docs/audit/needs.md](file:///d:/MSFPortfolio/docs/audit/needs.md) (appended X5 request)

## Font Centralization & Preload Trimming

Previously all 6 Google Fonts were declared directly inside `app/layout.tsx` with default `preload: true`, producing **7 `<link rel="preload">` `.woff2` requests** totaling **190,608 B (186.1 KB)** on disk (188.2 KB desktop / 207.0 KB mobile reported in baseline).

Measured `.next/static/media/*.p.*.woff2` breakdown from baseline build:

| Font | Style / Weight | Subset | File Size | Preload (Before) | Preload (After) | Used Above Fold? |
| --- | --- | --- | ---: | :---: | :---: | :---: |
| `Anton` | normal / 400 | latin | 12,004 B (11.7 KB) | `true` | `true` | Yes (hero display) |
| `Space_Grotesk` | normal / 300–700 (var) | latin | 22,320 B (21.8 KB) | `true` | `true` | Yes (body / UI) |
| `JetBrains_Mono` | normal / 100–800 (var) | latin | 40,480 B (39.5 KB) | `true` | `true` | Yes (nav / hero / mono) |
| `Instrument_Serif` | normal / 400 | latin | 15,040 B (14.7 KB) | `true` | `false` | No (Story / Flip Lab) |
| `Instrument_Serif` | italic / 400 | latin | 15,684 B (15.3 KB) | `true` | `false` | No (Story / Flip Lab) |
| `Caveat` | normal / 400–700 (var) | latin | 74,572 B (72.8 KB) | `true` | `false` | No (Book / Story) |
| `DotGothic16` | normal / 400 | latin | 10,508 B (10.3 KB) | `true` | `false` | No (`DotText` margin stamp) |

- **Preloaded font files:** 7 → 3 (`-4` requests).
- **Preloaded font bytes:** 190,608 B → 74,804 B (**−115,804 B / −60.8%**).
- **Weights / subsets:** All fonts already restricted to `latin`. `Space_Grotesk` and `JetBrains_Mono` kept as variable fonts because `font-normal`, `font-medium` (50 uses), `font-semibold` (55 uses), and `font-bold` (75 uses) are all actively used across components. Fixed-weight fonts (`Anton` 400, `Instrument_Serif` 400 normal/italic, `DotGothic16` 400) remain trimmed to 400.
- **Options:** Added `display: "swap"` and `adjustFontFallback: true` across all 6 definitions in `lib/fonts.ts`.
- **CSS variables:** All 6 variable names (`--font-anton`, `--font-space-grotesk`, `--font-jetbrains-mono`, `--font-instrument-serif`, `--font-caveat`, `--font-dotgothic16`) remain attached to `<html>` via `fontVariables`, so zero class/component breakage.

## Layout (`app/layout.tsx`)

- Switched to `fontVariables` imported from `@/lib/fonts`.
- Exported `viewport: Viewport` (`themeColor: "#FAF7F2"`, `width: "device-width"`, `initialScale: 1`).
- Kept `suppressHydrationWarning` on both `<html>` and `<body>`.
- Added inline `<head>` script `document.documentElement.classList.add("js")` before React runs (prior to the preloader gate script).
- Added `<noscript><style>[data-reveal]{opacity:1!important;transform:none!important}</style></noscript>`.
- Kept existing `metadata = siteMetadata` intact.

## Global CSS (`app/globals.css`)

- Confirmed no CSS `@import` of Google Fonts (only `@import "tailwindcss";`).
- Added `scroll-padding-top: calc(var(--nav-height, 72px) + 24px);` on `html`.
- Added `overflow-x: clip;` safeguard on `html, body`.
- Global `:focus-visible` set to `outline: 2px solid #FF6A13; outline-offset: 2px;`.
- Added progressive `[data-reveal]` contract (`.js [data-reveal]`, `[data-reveal][data-revealed]`, and `@media (prefers-reduced-motion: reduce)` override).

## Next Images Config (`config/next/images.js`)

- Created CommonJS/ESM-compatible config exporting `formats: ["image/avif", "image/webp"]`, `deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920]`, `minimumCacheTTL: 2678400`, existing SVG/CSP safety fields, and the full union of `remotePatterns` from `next.config.ts`.
- Logged `- for X5:` request in `docs/audit/needs.md` to import it in `next.config.ts`.

## Verification

- TypeScript check (`npx tsc --noEmit`): passed (`TSC_OK`, exit code 0).
- Did not touch `next.config.ts` or `package.json`.
