# R7 — Security Rollout & CSP Reporting (Round 2)

## Files Edited

- `app/api/csp-report/route.ts` (created)
- `config/next/headers.js` (updated)
- `docs/SECURITY.md` (updated)
- `docs/audit/round2/r7-security.md` (created)

## Changes Implemented

1. **CSP Reporting Endpoint (`app/api/csp-report/route.ts`)**
   - `POST` handler (`runtime = "nodejs"`, `dynamic = "force-dynamic"`) accepting both legacy `application/csp-report` (`{ "csp-report": { ... } }`) and Reporting API v1 `application/reports+json` (`[{ type: "csp-violation", body: { ... } }]`) payloads.
   - In-memory per-IP rate limiting capped at `30` reports per `60_000` ms window, with map size bounded to `500` tracked IPs (expired entries pruned first, then oldest entry). Returns `429` with `Retry-After` and `Cache-Control: no-store` when exceeded.
   - Rejects empty bodies, payloads over `64 KB`, and invalid JSON with `400` (`Cache-Control: no-store`).
   - Logs only anonymized summaries (`{ format, count, directives }`) with bare sanitized directive tokens (`[a-z0-9-]`, max 64 chars) via `console.info` when `NODE_ENV !== "production"` or `CSP_REPORT_LOG === "1"`. Zero PII, zero IPs, zero referrers, zero query strings, and zero full URIs are logged.
   - Returns `204 No Content` with `Cache-Control: no-store` on valid reports.

2. **Security Headers & `CSP_MODE` Toggle (`config/next/headers.js`)**
   - Added `report-uri /api/csp-report` and `report-to csp-endpoint` directives to `contentSecurityPolicy`.
   - Added `Reporting-Endpoints: csp-endpoint="/api/csp-report"` header.
   - Added `CSP_MODE` env switch: `CSP_MODE=enforce` emits `Content-Security-Policy`; default (`report-only` or unset) emits `Content-Security-Policy-Report-Only`.
   - Exported `cspHeaderKey` alongside existing `contentSecurityPolicy`, `securityHeaders`, and `headers`.
   - Preserved `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin`.

3. **Security Documentation (`docs/SECURITY.md`)**
   - Updated the HTTP Security Headers table with `CSP_MODE` behavior and `Reporting-Endpoints`.
   - Updated the CSP policy block with `report-uri /api/csp-report` and `report-to csp-endpoint`.
   - Documented `CSP_MODE` rollout (build/deploy-time flag) and `/api/csp-report` behavior under API Routes Overview.

## Verification

- `npx eslint app/api/csp-report/route.ts` -> exit code `0` (no warnings or errors).
- `node` check on `config/next/headers.js`:
  - Default (`CSP_MODE` unset): `cspHeaderKey = Content-Security-Policy-Report-Only`
    Headers: `Content-Security-Policy-Report-Only,Reporting-Endpoints,Strict-Transport-Security,X-Content-Type-Options,Referrer-Policy,Permissions-Policy,Cross-Origin-Opener-Policy`
  - `CSP_MODE=enforce`: `cspHeaderKey = Content-Security-Policy`
    Headers: `Content-Security-Policy,Reporting-Endpoints,Strict-Transport-Security,X-Content-Type-Options,Referrer-Policy,Permissions-Policy,Cross-Origin-Opener-Policy`

## Notes / Open Decisions

- **In-memory rate limiting** is per serverless instance; if production abuse occurs on `/api/csp-report`, consider backing it with Upstash Redis like `/api/contact`.
- **No `needs.md` entries required**; no cross-owner edits needed.
- **No visual/behavioral regressions**; CSP remains `Report-Only` by default until production logs are clean and `CSP_MODE=enforce` is enabled.
