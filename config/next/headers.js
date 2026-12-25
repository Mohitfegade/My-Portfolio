/**
 * Security headers applied to all routes via Next.js `headers()` config.
 *
 * CSP defaults to Report-Only mode so inline scripts/styles (preloader gate,
 * Next.js hydration, GSAP/Tailwind inline styles) and external embeds can be
 * verified before enforcing. Set `CSP_MODE=enforce` to emit
 * `Content-Security-Policy` instead. See `docs/SECURITY.md` for tradeoffs and
 * enforcement steps.
 */

const isEnforceMode = process.env.CSP_MODE?.trim().toLowerCase() === "enforce";
const cspHeaderKey = isEnforceMode
  ? "Content-Security-Policy"
  : "Content-Security-Policy-Report-Only";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com https://yt3.ggpht.com https://yt3.googleusercontent.com https://avatars.githubusercontent.com https://assets.leetcode.com https://leetcode.com",
  "media-src 'self'",
  "font-src 'self'",
  "frame-src https://www.youtube-nocookie.com",
  "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "report-uri /api/csp-report",
  "report-to csp-endpoint",
].join("; ");

/** @type {Array<{ key: string; value: string }>} */
const securityHeaders = [
  {
    key: cspHeaderKey,
    value: contentSecurityPolicy,
  },
  {
    key: "Reporting-Endpoints",
    value: 'csp-endpoint="/api/csp-report"',
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
];

/** @type {NonNullable<import("next").NextConfig["headers"]>} */
async function headers() {
  return [
    {
      source: "/(.*)",
      headers: securityHeaders,
    },
  ];
}

module.exports = {
  cspHeaderKey,
  contentSecurityPolicy,
  securityHeaders,
  headers,
};
