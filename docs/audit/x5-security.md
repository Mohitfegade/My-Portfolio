# X5 Security Audit Summary

## Scope & Changes Applied

1. **HTTP Security Headers ([`config/next/headers.js`](../../config/next/headers.js))**
   - Configured `headers()` for `/(.*)` with:
     - `Content-Security-Policy-Report-Only` covering `default-src`, `script-src`, `style-src`, `img-src`, `media-src`, `font-src`, `frame-src`, `connect-src`, `worker-src`, `object-src`, `base-uri`, `form-action`, `frame-ancestors`.
     - Added `https://yt3.googleusercontent.com` and `https://leetcode.com` to `img-src` alongside the prompt's origins to match existing `images.remotePatterns` in `next.config.ts`.
     - `Strict-Transport-Security: max-age=63072000; includeSubDomains`
     - `X-Content-Type-Options: nosniff`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`
     - `Cross-Origin-Opener-Policy: same-origin`
2. **Next.js Config Composition ([`next.config.ts`](../../next.config.ts))**
   - Imported `headers` from `./config/next/headers.js` and `images` from `./config/next/images.js` (per X2's request in `needs.md`).
   - Wired `@next/bundle-analyzer` gated by `process.env.ANALYZE === "true"`.
   - Set `poweredByHeader: false`, `reactStrictMode: true`, `compress: true`.
3. **Secret Scanner ([`scripts/scan-secrets.mjs`](../../scripts/scan-secrets.mjs))**
   - Scans repo text files (excluding `node_modules`, `.next`, `.git`, lockfiles, and local gitignored `.env*` files) for common secret patterns and sensitive `NEXT_PUBLIC_` variable names, printing redacted matches only.
   - Initial run flagged 4 documentation placeholders (`your_*`) in `docs/ACTIVITY.md:40`, `docs/GITHUB.md:20`, `docs/STORY.md:58-59`. Refined the negative lookahead to ignore case-insensitive `your_` placeholders.
   - Re-run result: **Scanned 383 files. No potential secrets detected.** (exit code `0`).
4. **Documentation ([`docs/SECURITY.md`](../SECURITY.md))**
   - Documented security headers, CSP directives, `'unsafe-inline'` tradeoff, enforcement steps, secret scanning, and API safeguards.

## Verification Results

- **Git-tracked env files**: `git ls-files "*.env*" ".env*"` returned only `.env.example`. `.env` does not exist; `.env.local` exists locally and is gitignored.
- **`.gitignore` check**: Ignores `.env` and `.env*.local` (note: `.env.production` / `.env.development` without `.local` are not explicitly ignored; consider tightening to `.env*` with `!.env.example`).
- **`npm audit --omit=dev`**: `found 0 vulnerabilities`.
- **Secret scan (`node scripts/scan-secrets.mjs`)**: `Scanned 383 files. No potential secrets detected.`

## Read-Only API Route Reviews

### `app/api/stamps/route.ts` (+ `lib/story/stampsServer.ts`)
- **Validation**: Strong — `GET` caps `ids` at 40 and filters against a server-derived allowlist + regex; `POST` checks JSON object type, known `id`, and boolean `on`.
- **Rate limiting**: Strong — Upstash Redis enforces 40 writes / 60s per salted SHA-256 IP hash and max 3 distinct visitor IDs / 24h per IP+item (rolls back excess visitor ID on overflow).
- **Cookies**: `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `maxAge: 1 year`, `secure: process.env.NODE_ENV === "production"`.
- **Error handling**: Generic errors (`"Failed to load stamps"`, `"Failed to update stamp"`), `Cache-Control: no-store`.
- **Status**: No critical issues found. No edits made.

### `app/api/contact/route.ts`
- **Validation**: Strong — honeypot field, bounded `name`/`email`/`subject`/`message` lengths, email regex, `escapeHtml` applied in email HTML templates.
- **Rate limiting**: Upstash Redis enforces 5 requests / 15 min per hashed IP when configured; fails open if Redis is unconfigured or unreachable.
- **Error handling**: Generic 502 error on provider failure.
- **Non-critical hardening observations (no edits made)**:
  - `503` response message at line 282 names `GMAIL_APP_PASSWORD` and `RESEND_API_KEY` (minor env-var disclosure; no secret value leaked).
  - `sendViaNodemailer` strips `"` from `params.name` in `from`/`replyTo` headers; explicitly stripping `\r`/`\n` adds defense-in-depth alongside nodemailer's header handling.
  - Fallback salt `"msf-contact-rl"` is used when `STORY_SALT` is unset.
  - `GET /api/contact` exposes `{ configured: boolean }` (used by the contact form UI).

## Open Decisions / Follow-Ups

- Switch `Content-Security-Policy-Report-Only` to `Content-Security-Policy` after verifying zero unexpected violations in production browser console.
