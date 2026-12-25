# Security Policy & Configuration

This document describes the security controls, HTTP headers, secret management practices, and API safeguards configured for this Next.js portfolio.

## HTTP Security Headers

Security headers are defined in [`config/next/headers.js`](../config/next/headers.js) and wired into [`next.config.ts`](../next.config.ts) for all routes (`/(.*)`).

| Header | Value | Purpose |
| --- | --- | --- |
| `Content-Security-Policy-Report-Only` / `Content-Security-Policy` | See below | Controlled by `CSP_MODE` (`report-only` default, `enforce` to block violations) |
| `Reporting-Endpoints` | `csp-endpoint="/api/csp-report"` | Registers the Reporting API v1 endpoint for CSP violation reports |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | Forces HTTPS for 2 years across subdomains |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME-type sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limits referrer leakage to third-party origins |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` | Disables unused browser APIs |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates top-level browsing context from cross-origin popups |

Additional Next.js hardening in [`next.config.ts`](../next.config.ts):
- `poweredByHeader: false` removes the `X-Powered-By: Next.js` header.
- `reactStrictMode: true` enables additional React safety checks in development.
- `images.contentSecurityPolicy` sandboxes any SVG served through `next/image` with `contentDispositionType: "attachment"`.

## Content Security Policy (CSP)

Current policy (started in **Report-Only** mode):

```text
default-src 'self';
script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https://i.ytimg.com https://yt3.ggpht.com https://yt3.googleusercontent.com https://avatars.githubusercontent.com https://assets.leetcode.com https://leetcode.com;
media-src 'self';
font-src 'self';
frame-src https://www.youtube-nocookie.com;
connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com;
worker-src 'self' blob:;
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
report-uri /api/csp-report;
report-to csp-endpoint
```

### `CSP_MODE` Environment Flag & Rollout

- **Default (`CSP_MODE` unset or `"report-only"`)**: Emits `Content-Security-Policy-Report-Only` so violations are reported to `/api/csp-report` without blocking resources.
- **Enforce (`CSP_MODE=enforce`)**: Emits `Content-Security-Policy` so violating resources are blocked by the browser.
- Because Next.js evaluates `config/next/headers.js` when loading config, change `CSP_MODE` at **build/deploy time** (e.g., in Vercel project environment variables followed by a redeploy).

### Tradeoffs & Why `'unsafe-inline'` Is Present

- **`script-src 'unsafe-inline'`**: Required today because `app/layout.tsx` injects an inline preloader gate script (`buildPreloaderGateScript`) before first paint and Next.js App Router emits inline RSC/hydration `<script>` payloads on static/cached routes. Moving to strict per-request nonces requires dynamic rendering via Next.js Middleware/Proxy, which disables static caching (ISR/SSG) and hurts TTFB/LCP on a portfolio site.
- **`style-src 'unsafe-inline'`**: Required for Tailwind CSS runtime/inline style properties, GSAP inline transform animations, and `next/font` / React inline `style` attributes.
- **Image allowlist**: Matches `images.remotePatterns` in `next.config.ts` (`i.ytimg.com`, `yt3.ggpht.com`, `yt3.googleusercontent.com`, `avatars.githubusercontent.com`, `assets.leetcode.com`, `leetcode.com`).
- **Fonts**: `next/font/google` self-hosts fonts at build time, so `font-src 'self'` is sufficient.
- **Enforcing CSP**: After verifying zero unexpected CSP reports in `/api/csp-report` logs across `/`, `/projects/*`, the Legacy Passport book, Activity YouTube embeds, and Vercel Analytics/Speed Insights in production, set `CSP_MODE=enforce` and redeploy.

## Secrets Management

- Never commit `.env` or `.env*.local` files. Only `.env.example` (with empty or placeholder values) belongs in git.
- Server-only secrets (`GITHUB_TOKEN`, `YOUTUBE_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `STORY_SALT`, `GMAIL_APP_PASSWORD`, `RESEND_API_KEY`, `SMTP_PASS`, `WEB3FORMS_ACCESS_KEY`) must **never** be prefixed with `NEXT_PUBLIC_`.
- Run the secret scanner before committing or in CI:
  ```bash
  node scripts/scan-secrets.mjs
  ```
  (Or `npm run scan:secrets` once added to `package.json`.)
- The scanner checks repository text files (excluding `node_modules`, `.next`, `.git`, lockfiles, and gitignored local `.env*` files) for AWS keys, private keys, GitHub tokens, Google API keys, `sk-` keys, Resend `re_` keys, Gmail app password assignments, sensitive `NEXT_PUBLIC_` variable names, and hardcoded secret assignments. Matches are always redacted in output.

## Dependency Auditing

Run periodically to check production dependencies for known vulnerabilities:

```bash
npm audit --omit=dev
```

## API Routes Overview

- **`/api/stamps` (`app/api/stamps/route.ts`)**: Validates item IDs against an allowlist and regex, enforces Upstash Redis rate limits (40 writes / 60s per hashed IP; 3 distinct visitor IDs / 24h per IP+item), sets an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) visitor cookie, and returns generic error responses with `Cache-Control: no-store`.
- **`/api/contact` (`app/api/contact/route.ts`)**: Validates field lengths/email format, checks a honeypot field, escapes HTML in email templates, supports Upstash Redis rate limiting (5 / 15 min per hashed IP when configured), and returns generic error messages on delivery failure.
- **`/api/csp-report` (`app/api/csp-report/route.ts`)**: Accepts `POST` reports in both legacy `application/csp-report` and Reporting API `application/reports+json` formats. Applies in-memory per-IP rate limiting (30 reports / 60s, bounded store), rejects invalid JSON or payloads over 64 KB with `400`, returns `429` with `Retry-After` when rate-limited, and returns `204` on success with `Cache-Control: no-store`. Logs only anonymized summary objects (`format`, `count`, and sanitized directive counts) via `console.info` in development or when `CSP_REPORT_LOG=1` (zero PII, zero full referrers, zero query strings/URIs).
