# X6 — Analytics & Error Pages

## Scope & Owned Files

- `components/analytics/AnalyticsGate.tsx` (created)
- `components/analytics/WebVitalsDev.tsx` (created)
- `app/error.tsx` (created)
- `app/global-error.tsx` (created)
- `docs/audit/x6-analytics-errors.md` (created)
- `docs/audit/needs.md` (appended request for **X2**)

## Findings in Existing Code

- `app/layout.tsx` currently imports and unconditionally renders:
  - `import { Analytics } from "@vercel/analytics/next";` (`@vercel/analytics` `^2.0.1`)
  - `import { SpeedInsights } from "@vercel/speed-insights/next";` (`@vercel/speed-insights` `^2.1.1`)
- No `app/error.tsx` or `app/global-error.tsx` existed in `app/`.
- `lib/seo.ts` (`siteMetadata`) does not currently define a `verification.google` entry for `NEXT_PUBLIC_GSC_VERIFICATION`.

## Changes Made

1. **`components/analytics/AnalyticsGate.tsx`** (`"use client"`)
   - Renders `<Analytics />` and `<SpeedInsights />` strictly when `process.env.NODE_ENV === "production"` **and** `process.env.NEXT_PUBLIC_ANALYTICS === "on"`.
   - Returns `null` in development or when analytics is disabled (cookieless, zero overhead).

2. **`components/analytics/WebVitalsDev.tsx`** (`"use client"`)
   - Uses `useReportWebVitals` from `next/web-vitals` inside a child `WebVitalsReporter` component rendered only when `process.env.NODE_ENV === "development"`.
   - Keeps a stable module-level callback reference (per Next.js 16 docs) to prevent duplicate reports.
   - Logs `CLS`, `LCP`, `INP`, `FCP`, and `TTFB` cleanly to the console with rating (`good` / `needs-improvement` / `poor`) and raw metric object (`CLS` formatted to 4 decimal places; others rounded to `ms`).

3. **`app/error.tsx`** (`"use client"`)
   - Branded route-segment error boundary matching site palette (`#FAF7F2` bg, `#fefdfd` card, `#14110F` ink, `#FF6A13` accent) using CSS custom properties with hex fallbacks and site font classes (`font-display`, `font-sans`, `font-mono`).
   - Types `error: unknown` (per Next.js 16 `error.md` guidance) and safely extracts `error.digest` for server-log correlation without exposing raw internal messages in production.
   - Accessible `role="alert"` main landmark, high-contrast WCAG AA+ buttons (`#14110F` on `#FF6A13`), visible focus-visible ring, retry button calling `reset()`, and `Link` to `/`.

4. **`app/global-error.tsx`** (`"use client"`)
   - Branded root error fallback defining its own `<html lang="en">`, `<head>` (`<title>`, viewport, minimal hover/focus `<style>`), and `<body>`.
   - Uses self-contained inline styles matching `#FAF7F2` / `#14110F` / `#FF6A13` since `app/globals.css` is not active when the root layout crashes.
   - Includes `reset()` retry button and plain `<a href="/">` home link for clean full-page recovery.

5. **`docs/audit/needs.md`**
   - Added request for **X2** to swap raw `<Analytics />` / `<SpeedInsights />` in `app/layout.tsx` with `<AnalyticsGate />` + `<WebVitalsDev />`, and to wire optional `NEXT_PUBLIC_GSC_VERIFICATION` meta tag support in `lib/seo.ts`.

## Verification

- `npx eslint components/analytics/AnalyticsGate.tsx components/analytics/WebVitalsDev.tsx app/error.tsx app/global-error.tsx` → exit code `0` (0 errors, 0 warnings, 21s).
- `npx tsc --noEmit` → exit code `0` (0 errors, 22s).

## Open Decisions / Notes for Follow-up

- `app/layout.tsx` was not edited directly (owned by X2); until X2 wires `<AnalyticsGate />` and `<WebVitalsDev />`, raw `<Analytics />` and `<SpeedInsights />` remain active in `app/layout.tsx`.
- To enable production analytics once wired, set `NEXT_PUBLIC_ANALYTICS=on` in the deployment environment.
- Optional: set `NEXT_PUBLIC_GSC_VERIFICATION` once X2 adds the `verification.google` field in `lib/seo.ts`.
