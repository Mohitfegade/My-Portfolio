const DEV_SITE_URL = "http://localhost:3000";

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

function normalizeProductionDomain(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical site URL from environment variables:
 * 1. `NEXT_PUBLIC_SITE_URL` (trimmed, trailing slash stripped)
 * 2. `https://${VERCEL_PROJECT_PRODUCTION_URL}` (trimmed, trailing slash stripped)
 * 3. `"http://localhost:3000"` in development only (`NODE_ENV !== "production"`)
 *
 * Returns `""` in production when neither env var is set so strict checks
 * (`scripts/check-env.mjs`) can catch missing production configuration.
 */
export function resolveSiteUrl(): string {
  const publicSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (publicSiteUrl && publicSiteUrl.trim().length > 0) {
    return normalizeUrl(publicSiteUrl);
  }

  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProdUrl && vercelProdUrl.trim().length > 0) {
    return normalizeProductionDomain(vercelProdUrl);
  }

  if (process.env.NODE_ENV !== "production") {
    return DEV_SITE_URL;
  }

  return "";
}

/**
 * Safe accessor for Next.js metadata, sitemap, robots, and JSON-LD.
 * Falls back to `"http://localhost:3000"` when `resolveSiteUrl()` returns `""`
 * so local production builds (`next build` without env vars) can still run.
 * Enforce real production URLs in CI/deploy via `node scripts/check-env.mjs`.
 */
export function getSiteUrl(): string {
  return resolveSiteUrl() || DEV_SITE_URL;
}
