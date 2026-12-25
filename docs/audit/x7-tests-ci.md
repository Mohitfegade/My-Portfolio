# X7 — Tests & CI Report

## Files Created / Edited

- [playwright.config.ts](file:///d:/MSFPortfolio/playwright.config.ts) — configured `tests/e2e`, `BASE_URL` env (default `http://localhost:3005`), and Chromium fallback binary check (`C:/Users/Mohit/AppData/Local/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe`, verified present).
- [tests/e2e/quality.spec.ts](file:///d:/MSFPortfolio/tests/e2e/quality.spec.ts) — 5 E2E checks: smoke + routes + nav hash targets (with `/dev/projects-lab` 404 check gated by `CI` or `PROD_CHECK=1`), horizontal overflow across 8 widths (`360, 390, 768, 1024, 1366, 1440, 1920, 2560`), CLS `<= 0.05` via `PerformanceObserver`, `@axe-core/playwright` (`0` serious/critical on `/`, `/projects/precious`, and 404), and console/network error capture with exact URLs attached.
- [scripts/check-content.mjs](file:///d:/MSFPortfolio/scripts/check-content.mjs) — scans `.next/server/app` (`.html`, `.rsc`, `.json`) and `data/` for `[DRAFT]`, `lorem ipsum`, `PASTE_YOUR`, and `TODO` in visible rendered HTML (stripping comments, `<script>`, `<style>`, and JS comments).
- [scripts/check-links.mjs](file:///d:/MSFPortfolio/scripts/check-links.mjs) — checks internal `href`/`src`/`poster`/`srcset` and `/_next/image?url=...` references across built `/` and `/projects/*` HTML against known routes and `public/`.
- [lighthouserc.json](file:///d:/MSFPortfolio/lighthouserc.json) — LHCI budgets: perf `>= 0.85` (mobile floor; use `--assert.assertions.categories:performance='["error",{"minScore":0.95}]'` for desktop runs), accessibility `>= 0.95`, best-practices `>= 0.95`, SEO `>= 0.95`, CLS `<= 0.02`.
- [.github/workflows/ci.yml](file:///d:/MSFPortfolio/.github/workflows/ci.yml) — Node 20 with npm cache, `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `node scripts/check-content.mjs`, `node scripts/scan-secrets.mjs`.
- [docs/audit/needs.md](file:///d:/MSFPortfolio/docs/audit/needs.md) — added `script:` entries (`test:e2e`, `check:content`, `check:links`) and cross-file findings below.

## Exact Measured Results

### Typecheck
- `npx tsc --noEmit` -> exit `0` (0 errors).

### Content Check (`node scripts/check-content.mjs`)
- Scanned **50** built files and **20** data files -> exit `1` (**3** findings):
  - `.next/server/app/index.rsc:123` (`[DRAFT]`)
  - `.next/server/app/index.segments/__PAGE__.segment.rsc:78` (`[DRAFT]`)
  - `data/story.ts:61` (`[DRAFT]`) — `oneLiner: "[DRAFT] Second-year B.Tech CSE student in Pune building full-stack products.",`

### Link Check (`node scripts/check-links.mjs`)
- Checked **357** link/asset references across **4** built route(s) -> exit `0` (0 broken static links/assets).

### Playwright E2E (`PROD_CHECK=1 npx playwright test --reporter=list` vs `next start -p 3005`)
- **2 passed, 3 failed** (40.5s):
  - **PASS** — `layout`: no horizontal overflow across `360, 390, 768, 1024, 1366, 1440, 1920, 2560`.
  - **PASS** — `performance`: CLS `<= 0.05` on `/`.
  - **FAIL** — `smoke`: `GET /privacy` returned **404** (expected `200`). Home landmarks, nav hash targets, and `/projects/{precious,gst-saathi,snake-game}` passed before that line.
  - **FAIL** — `a11y`: **0** serious/critical violations on `/` and 404; **8 nodes** of `color-contrast` (`serious`) on `/projects/precious`.
  - **FAIL** — `console & network`: exact **2× 404 resources** seen in baseline:
    - `http://localhost:3005/_vercel/insights/script.js` (404, `script`)
    - `http://localhost:3005/_vercel/speed-insights/script.js` (404, `script`)

## Open Decisions / Dependencies

- `.github/workflows/ci.yml` invokes `node scripts/scan-secrets.mjs`, which does not yet exist in `scripts/` (logged for X6 in `docs/audit/needs.md`).
- `@vercel/analytics` and `@vercel/speed-insights` emit 404s on non-Vercel `next start` unless gated behind `process.env.VERCEL`.
