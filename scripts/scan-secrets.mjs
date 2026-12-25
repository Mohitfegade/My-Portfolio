import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const EXCLUDED_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "out",
  "build",
  ".vercel",
  "playwright-report",
  "test-results",
]);

const EXCLUDED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
]);

const TEXT_EXTENSIONS = new Set([
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".json",
  ".md",
  ".mdx",
  ".css",
  ".scss",
  ".html",
  ".yml",
  ".yaml",
  ".toml",
  ".txt",
  ".sh",
  ".ps1",
  ".example",
]);

const RULES = [
  {
    name: "AWS Access Key ID",
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    name: "Private Key Block",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    name: "GitHub Token (ghp_/gho_/ghu_/ghs_/ghr_/github_pat_)",
    regex: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/g,
  },
  {
    name: "Google API Key (AIza)",
    regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g,
  },
  {
    name: "OpenAI / Generic sk- Secret Key",
    regex: /\bsk-(?:proj-)?[A-Za-z0-9\-_]{20,}\b/g,
  },
  {
    name: "Resend API Key (re_)",
    regex: /\bre_[A-Za-z0-9_]{20,}\b/g,
  },
  {
    name: "Gmail App Password Assignment",
    regex: /GMAIL_APP_PASSWORD\s*[:=]\s*["']?[a-z]{4}\s?[a-z]{4}\s?[a-z]{4}\s?[a-z]{4}["']?/gi,
  },
  {
    name: "NEXT_PUBLIC_ Sensitive Variable Name",
    regex: /\bNEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|PASSWORD|TOKEN|KEY)\b/g,
  },
  {
    name: "Generic Bearer / API Secret Assignment",
    regex: /\b(?:UPSTASH_REDIS_REST_TOKEN|RESEND_API_KEY|YOUTUBE_API_KEY|GITHUB_TOKEN|STORY_SALT)\s*[:=]\s*["']?(?!PASTE_|TODO|[Yy][Oo][Uu][Rr]_|process\.env|<|\$|\s*$)[^\s"',;)]{12,}["']?/g,
  },
];

function shouldScanFile(filePath, fileName) {
  if (EXCLUDED_FILES.has(fileName)) return false;
  // Skip local gitignored env files so we never inspect or print local secrets.
  if (/^\.env(?:\..+)?$/.test(fileName) && fileName !== ".env.example") {
    return false;
  }
  const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
  // Exclude this scanner itself from triggering on its own regex literals.
  if (rel === "scripts/scan-secrets.mjs") return false;
  if (fileName === ".env.example") return true;
  const ext = path.extname(fileName).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

function redact(value) {
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}…${value.slice(-3)} (${value.length} chars)`;
}

function walk(dir, results = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), results);
    } else if (entry.isFile()) {
      const fullPath = path.join(dir, entry.name);
      if (shouldScanFile(fullPath, entry.name)) {
        results.push(fullPath);
      }
    }
  }

  return results;
}

function scan() {
  const files = walk(ROOT);
  const findings = [];

  for (const filePath of files) {
    let content;
    try {
      content = fs.readFileSync(filePath, "utf8");
    } catch {
      continue;
    }

    const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
    const lines = content.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const rule of RULES) {
        rule.regex.lastIndex = 0;
        let match;
        while ((match = rule.regex.exec(line)) !== null) {
          findings.push({
            file: rel,
            line: i + 1,
            rule: rule.name,
            match: redact(match[0]),
          });
        }
      }
    }
  }

  console.log(`Scanned ${files.length} files.`);

  if (findings.length === 0) {
    console.log("No potential secrets detected.");
    process.exit(0);
  }

  console.error(`Found ${findings.length} potential secret match(es):`);
  for (const f of findings) {
    console.error(`  - ${f.file}:${f.line} [${f.rule}] ${f.match}`);
  }
  process.exit(1);
}

scan();
