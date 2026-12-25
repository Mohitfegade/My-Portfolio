const FORBIDDEN_PLACEHOLDER_URL = "https://mohit.dev";

function normalizeUrl(raw) {
  return raw.trim().replace(/\/+$/, "");
}

function normalizeProductionDomain(raw) {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isForbiddenPlaceholder(url) {
  return normalizeUrl(url).toLowerCase() === FORBIDDEN_PLACEHOLDER_URL;
}

const strictFlag = process.argv.includes("--strict");
const isProduction = process.env.NODE_ENV === "production";
const enforce = strictFlag || isProduction;

const publicSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || "";

let resolvedUrl = "";
let source = "";

if (publicSiteUrl) {
  resolvedUrl = normalizeUrl(publicSiteUrl);
  source = "NEXT_PUBLIC_SITE_URL";
} else if (vercelProdUrl) {
  resolvedUrl = normalizeProductionDomain(vercelProdUrl);
  source = "VERCEL_PROJECT_PRODUCTION_URL";
} else if (!enforce) {
  resolvedUrl = "http://localhost:3000";
  source = "development default";
}

if (!resolvedUrl) {
  console.error(
    [
      "ERROR: Missing production site URL configuration.",
      "Neither NEXT_PUBLIC_SITE_URL nor VERCEL_PROJECT_PRODUCTION_URL is set.",
      "",
      "Action required:",
      "  - Set NEXT_PUBLIC_SITE_URL to your real canonical origin (e.g. https://your-domain.com)",
      "  - Or deploy on Vercel where VERCEL_PROJECT_PRODUCTION_URL is provided automatically.",
      "  - Do NOT use the placeholder https://mohit.dev.",
    ].join("\n"),
  );
  process.exit(1);
}

if (isForbiddenPlaceholder(resolvedUrl)) {
  console.error(
    [
      `ERROR: Invalid placeholder site URL detected in ${source}: "${resolvedUrl}".`,
      "",
      "Action required:",
      `  - Replace ${source} with your real production domain (e.g. https://your-domain.com).`,
      "  - https://mohit.dev is a placeholder and is not allowed.",
    ].join("\n"),
  );
  process.exit(1);
}

console.log(`check-env: OK (${source} -> ${resolvedUrl})`);
