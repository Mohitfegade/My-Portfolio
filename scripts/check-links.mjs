import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NEXT_APP_DIR = path.join(ROOT, ".next", "server", "app");
const PUBLIC_DIR = path.join(ROOT, "public");

if (!fs.existsSync(NEXT_APP_DIR)) {
  console.error(
    "[check-links] .next/server/app not found. Run `npm run build` before checking links.",
  );
  process.exit(1);
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// Discover built HTML pages for / and /projects/*
const htmlFiles = [];
const indexHtml = path.join(NEXT_APP_DIR, "index.html");
if (fs.existsSync(indexHtml)) {
  htmlFiles.push({ route: "/", file: indexHtml });
}
const projectsDir = path.join(NEXT_APP_DIR, "projects");
if (fs.existsSync(projectsDir)) {
  for (const entry of fs.readdirSync(projectsDir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".html")) {
      const slug = entry.name.slice(0, -".html".length);
      htmlFiles.push({
        route: `/projects/${slug}`,
        file: path.join(projectsDir, entry.name),
      });
    }
  }
}

// Build set of known routes from .next/server/app HTML files and app/ directories
const knownRoutes = new Set(["/"]);
for (const file of walk(NEXT_APP_DIR)) {
  const rel = path.relative(NEXT_APP_DIR, file).replaceAll("\\", "/");
  if (!rel.endsWith(".html")) continue;
  if (rel.startsWith("_")) continue;
  if (rel === "index.html") {
    knownRoutes.add("/");
    continue;
  }
  knownRoutes.add("/" + rel.slice(0, -".html".length));
}

function isExternalOrIgnored(rawUrl) {
  const url = rawUrl.trim();
  if (!url) return true;
  if (url.startsWith("#")) return true;
  if (url.startsWith("mailto:") || url.startsWith("tel:") || url.startsWith("data:")) {
    return true;
  }
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("//")) {
    return true;
  }
  if (url.startsWith("/_next/") || url.startsWith("/api/")) {
    return true;
  }
  if (url.includes("${") || url.includes("{")) {
    return true;
  }
  return false;
}

function normalizePath(rawUrl) {
  let decoded = rawUrl.trim();
  const qIndex = decoded.indexOf("?");
  if (qIndex !== -1) decoded = decoded.slice(0, qIndex);
  const hIndex = decoded.indexOf("#");
  if (hIndex !== -1) decoded = decoded.slice(0, hIndex);
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw path if URI decoding fails.
  }
  if (decoded.length > 1 && decoded.endsWith("/")) {
    decoded = decoded.slice(0, -1);
  }
  return decoded;
}

function extractTargets(html) {
  const targets = new Set();

  // Strip HTML comments before scanning
  const clean = html.replace(/<!--[\s\S]*?-->/g, " ");

  const attrRegex = /\b(?:href|src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = attrRegex.exec(clean)) !== null) {
    const val = match[1] ?? match[2] ?? "";
    if (val) targets.add(val);
  }

  // Also check simple srcset URLs
  const srcsetRegex = /\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  while ((match = srcsetRegex.exec(clean)) !== null) {
    const raw = match[1] ?? match[2] ?? "";
    for (const part of raw.split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (url) targets.add(url);
    }
  }

  return Array.from(targets);
}

function targetExists(rawUrl) {
  // Handle Next.js image optimizer proxy URLs: /_next/image?url=%2Ffoo.png&w=...
  if (rawUrl.startsWith("/_next/image?")) {
    const q = rawUrl.slice(rawUrl.indexOf("?") + 1);
    const params = new URLSearchParams(q);
    const imgUrl = params.get("url");
    if (!imgUrl || !imgUrl.startsWith("/")) return { ok: true };
    const cleanImg = normalizePath(imgUrl);
    const full = path.join(PUBLIC_DIR, cleanImg.replace(/^\/+/, ""));
    return { ok: fs.existsSync(full), resolved: cleanImg };
  }

  if (isExternalOrIgnored(rawUrl)) return { ok: true };
  if (!rawUrl.startsWith("/")) return { ok: true };

  const clean = normalizePath(rawUrl);
  if (knownRoutes.has(clean)) return { ok: true };

  const publicFile = path.join(PUBLIC_DIR, clean.replace(/^\/+/, ""));
  if (fs.existsSync(publicFile) && fs.statSync(publicFile).isFile()) {
    return { ok: true };
  }

  return { ok: false, resolved: clean };
}

const broken = [];
let checkedCount = 0;

for (const page of htmlFiles) {
  const html = fs.readFileSync(page.file, "utf8");
  const targets = extractTargets(html);
  for (const target of targets) {
    const res = targetExists(target);
    checkedCount++;
    if (!res.ok) {
      broken.push({
        route: page.route,
        target,
        resolved: res.resolved,
      });
    }
  }
}

console.log(
  `[check-links] Checked ${checkedCount} link/asset references across ${htmlFiles.length} built route(s).`,
);

if (broken.length > 0) {
  console.error(`[check-links] Found ${broken.length} broken internal link(s)/asset(s):`);
  for (const item of broken) {
    console.error(`  - ${item.route} -> ${item.target} (missing: ${item.resolved})`);
  }
  process.exit(1);
}

console.log("[check-links] OK: all checked internal links and public assets exist.");
