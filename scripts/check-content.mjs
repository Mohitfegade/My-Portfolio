import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NEXT_APP_DIR = path.join(ROOT, ".next", "server", "app");
const DATA_DIR = path.join(ROOT, "data");

const TEXT_EXTS = new Set([".html", ".rsc", ".json", ".ts", ".tsx", ".js", ".mjs"]);
const IGNORE_DIRS = new Set(["reference", "node_modules"]);

const ALWAYS_FORBIDDEN = [
  { name: "[DRAFT]", regex: /\[DRAFT\]/i },
  { name: "lorem ipsum", regex: /\blorem\s+ipsum\b/i },
  { name: "PASTE_YOUR", regex: /PASTE_YOUR/i },
];

const TODO_REGEX = /\bTODO\b/i;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTS.has(ext)) {
        out.push(path.join(dir, entry.name));
      }
    }
  }
  return out;
}

function stripCommentsAndCode(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

function stripJsComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/.*$/gm, "$1 ");
}

function findLineNumber(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function snippet(text, index, len = 80) {
  const start = Math.max(0, index - 30);
  const end = Math.min(text.length, index + len);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

const findings = [];
const scannedFiles = { nextBuild: 0, data: 0 };

function scanFile(filePath, kind) {
  const rel = path.relative(ROOT, filePath).replaceAll("\\", "/");
  // Skip Next.js internal build manifests and dev routes
  if (
    kind === "nextBuild" &&
    (rel.includes("/dev/") ||
      rel.endsWith(".nft.json") ||
      rel.endsWith(".map") ||
      rel.endsWith("_client-reference-manifest.js"))
  ) {
    return;
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const ext = path.extname(filePath).toLowerCase();

  if (kind === "nextBuild") scannedFiles.nextBuild++;
  else scannedFiles.data++;

  // Skip internal non-text payloads like .js/.rsc only when checking visible HTML TODOs
  const textForAlways =
    ext === ".ts" || ext === ".tsx" || ext === ".js" || ext === ".mjs"
      ? stripJsComments(raw)
      : ext === ".html"
        ? stripCommentsAndCode(raw)
        : raw;

  for (const rule of ALWAYS_FORBIDDEN) {
    const match = rule.regex.exec(textForAlways);
    if (match) {
      findings.push({
        file: rel,
        rule: rule.name,
        line: findLineNumber(textForAlways, match.index),
        snippet: snippet(textForAlways, match.index),
      });
    }
  }

  // Only flag TODO in visible rendered HTML (avoid internal config flags & comments)
  if (ext === ".html") {
    const visible = stripCommentsAndCode(raw);
    const match = TODO_REGEX.exec(visible);
    if (match) {
      findings.push({
        file: rel,
        rule: "TODO (visible HTML)",
        line: 1,
        snippet: snippet(visible, match.index),
      });
    }
  }
}

if (fs.existsSync(NEXT_APP_DIR)) {
  for (const f of walk(NEXT_APP_DIR)) {
    const ext = path.extname(f).toLowerCase();
    if (ext === ".html" || ext === ".rsc" || ext === ".json") {
      scanFile(f, "nextBuild");
    }
  }
} else {
  console.log(
    "[check-content] .next/server/app not found; skipping built output scan (run `npm run build` first).",
  );
}

for (const f of walk(DATA_DIR)) {
  scanFile(f, "data");
}

console.log(
  `[check-content] Scanned ${scannedFiles.nextBuild} built files and ${scannedFiles.data} data files.`,
);

if (findings.length > 0) {
  console.error(`[check-content] Found ${findings.length} placeholder leak(s):`);
  for (const f of findings) {
    console.error(`  - ${f.file}:${f.line} [${f.rule}] -> ${f.snippet}`);
  }
  process.exit(1);
}

console.log("[check-content] OK: no forbidden placeholder tokens found.");
