import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * ============================================================================
 * SKILL LOGO FETCHER & SVG SANITIZER (theSVG Registry)
 *
 * Reads skill IDs from `data/skills.ts` and candidate slugs from
 * `data/skillLogoMap.ts`, resolves exact slug matches against
 * https://thesvg.org/api/registry.json, downloads available variants
 * ("default", plus "mono" and "dark" when listed), sanitizes every SVG,
 * writes files to `public/skills/{id}/{variant}.svg`, emits
 * `data/skillLogos.generated.json`, and updates the attribution table in
 * `public/skills/ATTRIBUTION.md` if present with markers.
 *
 * Run via: `npm run logos:fetch`
 * ============================================================================
 */

const REGISTRY_URL = "https://thesvg.org/api/registry.json";
const ICON_SVG_BASE_URL = "https://thesvg.org/icons";
const ICON_PAGE_BASE_URL = "https://thesvg.org/icon";

const SKILLS_PATH = path.resolve("data/skills.ts");
const SKILL_LOGO_MAP_PATH = path.resolve("data/skillLogoMap.ts");
const OUTPUT_JSON_PATH = path.resolve("data/skillLogos.generated.json");
const PUBLIC_SKILLS_DIR = path.resolve("public/skills");
const ATTRIBUTION_PATH = path.resolve("public/skills/ATTRIBUTION.md");

const ATTRIBUTION_BEGIN = "<!-- BEGIN:LOGO_ATTRIBUTION_TABLE -->";
const ATTRIBUTION_END = "<!-- END:LOGO_ATTRIBUTION_TABLE -->";

const WANTED_VARIANTS = ["default", "mono", "dark"];
const FETCH_CONCURRENCY = 6;
const REQUEST_HEADERS = {
  "User-Agent": "MSFPortfolio-LogoFetcher/1.0 (+https://thesvg.org)",
};

/**
 * Strip `//` and `/* ... *\/` comments outside string/template literals.
 */
function stripComments(source) {
  let out = "";
  let i = 0;
  let quote = null;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) {
        out += source[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      i += 1;
      continue;
    }

    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") {
        i += 1;
      }
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (
        i < source.length &&
        !(source[i] === "*" && source[i + 1] === "/")
      ) {
        i += 1;
      }
      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Lightweight recursive-descent parser for JS/TS object/array/string literals.
 * Avoids `eval` and handles unquoted keys, trailing commas, and `as ...` casts.
 */
function createLiteralParser(source) {
  let pos = 0;

  function skipWhitespace() {
    while (pos < source.length && /\s/.test(source[pos])) {
      pos += 1;
    }
  }

  function skipTypeAssertion() {
    skipWhitespace();
    if (
      source.slice(pos, pos + 2) === "as" &&
      (pos + 2 >= source.length || /[\s<({[]/.test(source[pos + 2]))
    ) {
      pos += 2;
      let angleDepth = 0;
      let parenDepth = 0;
      let bracketDepth = 0;
      let braceDepth = 0;
      let quote = null;

      while (pos < source.length) {
        const ch = source[pos];
        if (quote) {
          if (ch === "\\") {
            pos += 2;
            continue;
          }
          if (ch === quote) quote = null;
          pos += 1;
          continue;
        }
        if (ch === "'" || ch === '"' || ch === "`") {
          quote = ch;
          pos += 1;
          continue;
        }
        if (ch === "<") angleDepth += 1;
        else if (ch === ">" && angleDepth > 0) angleDepth -= 1;
        else if (ch === "(") parenDepth += 1;
        else if (ch === ")" && parenDepth > 0) parenDepth -= 1;
        else if (ch === "[") bracketDepth += 1;
        else if (ch === "]" && bracketDepth > 0) bracketDepth -= 1;
        else if (ch === "{") braceDepth += 1;
        else if (ch === "}" && braceDepth > 0) braceDepth -= 1;
        else if (
          angleDepth === 0 &&
          parenDepth === 0 &&
          bracketDepth === 0 &&
          braceDepth === 0 &&
          (ch === "," || ch === "]" || ch === "}" || ch === ";")
        ) {
          break;
        }
        pos += 1;
      }
    }
  }

  function parseString() {
    const quote = source[pos];
    pos += 1;
    let result = "";
    while (pos < source.length) {
      const ch = source[pos];
      if (ch === "\\") {
        pos += 1;
        if (pos >= source.length) break;
        const esc = source[pos];
        if (esc === "n") result += "\n";
        else if (esc === "r") result += "\r";
        else if (esc === "t") result += "\t";
        else if (esc === "b") result += "\b";
        else if (esc === "f") result += "\f";
        else if (esc === "u") {
          const hex = source.slice(pos + 1, pos + 5);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            result += String.fromCharCode(parseInt(hex, 16));
            pos += 4;
          } else {
            result += "u";
          }
        } else {
          result += esc;
        }
        pos += 1;
        continue;
      }
      if (ch === quote) {
        pos += 1;
        return result;
      }
      result += ch;
      pos += 1;
    }
    throw new Error(`Unterminated string literal near index ${pos}`);
  }

  function parseIdentifierOrKeyword() {
    const match = /^[A-Za-z_$-][A-Za-z0-9_$-]*/.exec(source.slice(pos));
    if (!match) {
      throw new Error(
        `Unexpected token near "${source.slice(pos, pos + 24)}"`
      );
    }
    pos += match[0].length;
    return match[0];
  }

  function parseNumber() {
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(
      source.slice(pos)
    );
    if (!match) {
      throw new Error(`Invalid number near "${source.slice(pos, pos + 24)}"`);
    }
    pos += match[0].length;
    return Number(match[0]);
  }

  function parseArray() {
    pos += 1; // consume '['
    const arr = [];
    while (pos < source.length) {
      skipWhitespace();
      if (source[pos] === "]") {
        pos += 1;
        return arr;
      }
      arr.push(parseValue());
      skipTypeAssertion();
      skipWhitespace();
      if (source[pos] === ",") {
        pos += 1;
      } else if (source[pos] === "]") {
        pos += 1;
        return arr;
      } else {
        throw new Error(
          `Expected ',' or ']' in array near "${source.slice(pos, pos + 24)}"`
        );
      }
    }
    throw new Error("Unterminated array literal");
  }

  function parseObject() {
    pos += 1; // consume '{'
    const obj = {};
    while (pos < source.length) {
      skipWhitespace();
      if (source[pos] === "}") {
        pos += 1;
        return obj;
      }
      let key;
      const ch = source[pos];
      if (ch === "'" || ch === '"' || ch === "`") {
        key = parseString();
      } else {
        key = parseIdentifierOrKeyword();
      }
      skipWhitespace();
      if (source[pos] !== ":") {
        throw new Error(
          `Expected ':' after key "${key}" near "${source.slice(pos, pos + 24)}"`
        );
      }
      pos += 1;
      const val = parseValue();
      skipTypeAssertion();
      obj[key] = val;
      skipWhitespace();
      if (source[pos] === ",") {
        pos += 1;
      } else if (source[pos] === "}") {
        pos += 1;
        return obj;
      } else {
        throw new Error(
          `Expected ',' or '}' in object near "${source.slice(pos, pos + 24)}"`
        );
      }
    }
    throw new Error("Unterminated object literal");
  }

  function parseValue() {
    skipWhitespace();
    const ch = source[pos];
    if (ch === "{") return parseObject();
    if (ch === "[") return parseArray();
    if (ch === "'" || ch === '"' || ch === "`") return parseString();
    if (ch === "-" || (ch >= "0" && ch <= "9")) return parseNumber();
    const word = parseIdentifierOrKeyword();
    if (word === "true") return true;
    if (word === "false") return false;
    if (word === "null") return null;
    if (word === "undefined") return undefined;
    return word;
  }

  return {
    parseAt(startIndex) {
      pos = startIndex;
      return parseValue();
    },
  };
}

/**
 * Find the index of the top-level `=` initializer after a declaration keyword.
 */
function findInitializerIndex(source, startIndex) {
  let i = startIndex;
  let angleDepth = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;
  let quote = null;

  while (i < source.length) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === "<") angleDepth += 1;
    else if (ch === ">" && angleDepth > 0) angleDepth -= 1;
    else if (ch === "(") parenDepth += 1;
    else if (ch === ")" && parenDepth > 0) parenDepth -= 1;
    else if (ch === "[") bracketDepth += 1;
    else if (ch === "]" && bracketDepth > 0) bracketDepth -= 1;
    else if (ch === "{") braceDepth += 1;
    else if (ch === "}" && braceDepth > 0) braceDepth -= 1;
    else if (
      ch === "=" &&
      source[i + 1] !== ">" &&
      angleDepth === 0 &&
      parenDepth === 0 &&
      bracketDepth === 0 &&
      braceDepth === 0
    ) {
      return i + 1;
    }
    i += 1;
  }
  return -1;
}

/**
 * Read skills from `data/skills.ts`.
 */
async function readSkillsFromTs() {
  const raw = await readFile(SKILLS_PATH, "utf8");
  const clean = stripComments(raw);
  const match = /(?:export\s+)?const\s+skills\b/.exec(clean);
  if (!match) {
    throw new Error("Could not find `export const skills` in data/skills.ts");
  }
  const initIdx = findInitializerIndex(clean, match.index + match[0].length);
  if (initIdx === -1) {
    throw new Error("Could not find initializer for `skills` in data/skills.ts");
  }
  const parser = createLiteralParser(clean);
  const parsed = parser.parseAt(initIdx);
  if (!Array.isArray(parsed)) {
    throw new Error("Expected `skills` in data/skills.ts to be an array");
  }

  const seen = new Set();
  const list = [];
  for (const item of parsed) {
    if (item && typeof item.id === "string" && !seen.has(item.id)) {
      seen.add(item.id);
      list.push({
        id: item.id,
        name: typeof item.name === "string" ? item.name : item.id,
      });
    }
  }
  return list;
}

/**
 * Normalize a candidate entry from `SKILL_LOGO_MAP` to a deduplicated slug array.
 */
function normalizeCandidates(value) {
  let rawList = [];
  if (Array.isArray(value)) {
    rawList = value;
  } else if (typeof value === "string") {
    rawList = [value];
  } else if (value && typeof value === "object") {
    if (Array.isArray(value.candidates)) rawList = value.candidates;
    else if (Array.isArray(value.slugs)) rawList = value.slugs;
    else if (typeof value.slug === "string") rawList = [value.slug];
  }

  const seen = new Set();
  const out = [];
  for (const entry of rawList) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

/**
 * Read `SKILL_LOGO_MAP` from `data/skillLogoMap.ts`.
 */
async function readSkillLogoMap() {
  if (!existsSync(SKILL_LOGO_MAP_PATH)) {
    throw new Error(
      `Missing ${path.relative(process.cwd(), SKILL_LOGO_MAP_PATH)}. Ensure Workstream B has created data/skillLogoMap.ts before running logos:fetch.`
    );
  }
  const raw = await readFile(SKILL_LOGO_MAP_PATH, "utf8");
  const clean = stripComments(raw);

  const namedMatch = /(?:export\s+)?(?:const|let|var)\s+SKILL_LOGO_MAP\b/.exec(
    clean
  );
  let initIdx = -1;
  if (namedMatch) {
    initIdx = findInitializerIndex(
      clean,
      namedMatch.index + namedMatch[0].length
    );
  } else {
    const defaultMatch = /export\s+default\s*(?=\{)/.exec(clean);
    if (defaultMatch) {
      initIdx = defaultMatch.index + defaultMatch[0].length;
    }
  }

  if (initIdx === -1) {
    throw new Error(
      "Could not locate SKILL_LOGO_MAP object in data/skillLogoMap.ts"
    );
  }

  const parser = createLiteralParser(clean);
  const parsed = parser.parseAt(initIdx);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Expected SKILL_LOGO_MAP to be a key-value object");
  }

  const normalized = new Map();
  for (const [skillId, value] of Object.entries(parsed)) {
    normalized.set(skillId, normalizeCandidates(value));
  }
  return normalized;
}

/**
 * Normalize 3-digit or 6-digit hex (without `#`) into `#RRGGBB`.
 */
function normalizeHex(hex) {
  if (typeof hex !== "string") return "";
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      "#" +
      cleaned
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return "#" + cleaned.toUpperCase();
  }
  return "";
}

/**
 * Decode numeric HTML character references and strip control/whitespace chars
 * to reliably detect obfuscated `javascript:` URLs.
 */
function containsJavascriptUrl(value) {
  const decoded = value
    .replace(/&#x([0-9a-fA-F]+);?/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#([0-9]+);?/g, (_, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    );
  const collapsed = decoded.replace(/[\s\u0000-\u001f\u007f]+/g, "");
  return /javascript:/i.test(collapsed);
}

/**
 * Parse a positive numeric SVG length (e.g. "569px", "256", "24.5").
 * Ignores relative units like "%" or "em".
 */
function parseSvgLength(value) {
  if (typeof value !== "string") return null;
  const match = /^\s*([0-9]+(?:\.[0-9]+)?)\s*(?:px)?\s*$/i.exec(value);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) && num > 0 ? match[1] : null;
}

/**
 * Sanitize attributes on a single opening/self-closing SVG element tag.
 */
function sanitizeTag(tag) {
  const match = /^<([a-zA-Z_:][a-zA-Z0-9_.:-]*)([\s\S]*?)(\/?)>$/.exec(tag);
  if (!match) return tag;

  const [, tagName, rawAttrs, selfClose] = match;
  const isRootSvg = tagName.toLowerCase() === "svg";

  const attrRegex =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

  const keptAttrs = [];
  let rootWidth = null;
  let rootHeight = null;
  let hasViewBox = false;
  let hasXmlns = false;

  let attrMatch;
  while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
    const [, attrName, dblVal, sglVal, unqVal] = attrMatch;
    const lower = attrName.toLowerCase();
    const hasValue =
      dblVal !== undefined || sglVal !== undefined || unqVal !== undefined;
    const rawValue = dblVal ?? sglVal ?? unqVal ?? "";
    const quoteChar = sglVal !== undefined && dblVal === undefined ? "'" : '"';

    // Strip all on* event handlers.
    if (/^on[a-z]/i.test(lower)) {
      continue;
    }

    // Strip href / xlink:href with external http(s)://, protocol-relative //, or javascript:.
    if (lower === "href" || lower === "xlink:href") {
      const trimmed = rawValue.trim();
      if (
        /^(?:https?:)?\/\//i.test(trimmed) ||
        containsJavascriptUrl(trimmed)
      ) {
        continue;
      }
    }

    // Strip javascript: URLs in any attribute (or inside inline style url(...)).
    let sanitizedValue = rawValue;
    if (hasValue && containsJavascriptUrl(sanitizedValue)) {
      if (lower === "style") {
        sanitizedValue = sanitizedValue.replace(
          /url\s*\([^)]*javascript:[^)]*\)/gi,
          "none"
        );
        if (containsJavascriptUrl(sanitizedValue)) {
          continue;
        }
      } else {
        continue;
      }
    }

    if (isRootSvg) {
      if (lower === "width") {
        rootWidth = parseSvgLength(sanitizedValue);
        continue;
      }
      if (lower === "height") {
        rootHeight = parseSvgLength(sanitizedValue);
        continue;
      }
      if (lower === "viewbox") {
        if (!sanitizedValue.trim()) continue;
        hasViewBox = true;
        keptAttrs.push(`viewBox="${sanitizedValue.replace(/"/g, "&quot;")}"`);
        continue;
      }
      if (lower === "xmlns") {
        hasXmlns = true;
      }
    }

    if (hasValue) {
      const escaped =
        quoteChar === '"'
          ? sanitizedValue.replace(/"/g, "&quot;")
          : sanitizedValue.replace(/'/g, "&#39;");
      keptAttrs.push(`${attrName}=${quoteChar}${escaped}${quoteChar}`);
    } else {
      keptAttrs.push(attrName);
    }
  }

  if (isRootSvg) {
    if (!hasXmlns) {
      keptAttrs.unshift('xmlns="http://www.w3.org/2000/svg"');
    }
    if (!hasViewBox) {
      const derivedViewBox =
        rootWidth && rootHeight
          ? `0 0 ${rootWidth} ${rootHeight}`
          : "0 0 24 24";
      keptAttrs.push(`viewBox="${derivedViewBox}"`);
    }
  }

  const attrsPart = keptAttrs.length > 0 ? " " + keptAttrs.join(" ") : "";
  const closePart = selfClose ? " /" : "";
  return `<${tagName}${attrsPart}${closePart}>`;
}

/**
 * Sanitize an SVG document string without altering paths or colors.
 */
function sanitizeSvg(rawSvg) {
  if (typeof rawSvg !== "string" || !/<svg\b/i.test(rawSvg)) {
    throw new Error("Downloaded payload does not contain an <svg> element");
  }

  let svg = rawSvg
    .replace(/^\uFEFF/, "")
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .trim();

  // Strip <script> and <foreignObject> elements (including nested occurrences).
  let prev;
  do {
    prev = svg;
    svg = svg
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<script\b[^>]*\/\s*>/gi, "")
      .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/gi, "")
      .replace(/<foreignObject\b[^>]*\/\s*>/gi, "");
  } while (svg !== prev);

  // Neutralize any javascript: inside <style> blocks without touching normal CSS.
  svg = svg.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_, open, css, close) =>
      `${open}${css.replace(/url\s*\([^)]*javascript:[^)]*\)/gi, "none")}${close}`
  );

  // Sanitize attributes on all opening / self-closing tags while leaving
  // comments, CDATA, and closing tags intact.
  svg = svg.replace(
    /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/[a-zA-Z_:][a-zA-Z0-9_.:-]*\s*>|<[a-zA-Z_:][a-zA-Z0-9_.:-]*(?:\s+(?:"[^"]*"|'[^']*'|[^>"'])*)?\/?>/g,
    (token) => {
      if (
        token.startsWith("<!--") ||
        token.startsWith("<![CDATA[") ||
        token.startsWith("</")
      ) {
        return token;
      }
      return sanitizeTag(token);
    }
  );

  return svg.trim() + "\n";
}

/**
 * Execute an async task over items with bounded concurrency.
 */
async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const idx = nextIndex;
      nextIndex += 1;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workerCount = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

/**
 * Regenerate the Markdown attribution table between markers if
 * `public/skills/ATTRIBUTION.md` exists and includes both markers.
 */
async function updateAttributionTable(entries) {
  if (!existsSync(ATTRIBUTION_PATH)) {
    return false;
  }

  const content = await readFile(ATTRIBUTION_PATH, "utf8");
  const startIdx = content.indexOf(ATTRIBUTION_BEGIN);
  const endIdx = content.indexOf(ATTRIBUTION_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return false;
  }

  const escapeCell = (str) => String(str ?? "").replace(/\|/g, "\\|");

  const rows = [
    "| Skill | Title | Slug | License | Source |",
    "| --- | --- | --- | --- | --- |",
    ...entries.map(
      (entry) =>
        `| \`${escapeCell(entry.id)}\` | ${escapeCell(entry.title)} | \`${escapeCell(entry.slug)}\` | ${escapeCell(entry.license)} | ${escapeCell(entry.source)} |`
    ),
  ];

  const updated =
    content.slice(0, startIdx + ATTRIBUTION_BEGIN.length) +
    "\n" +
    rows.join("\n") +
    "\n" +
    content.slice(endIdx);

  await writeFile(ATTRIBUTION_PATH, updated, "utf8");
  return true;
}

async function main() {
  const skills = await readSkillsFromTs();
  const logoMap = await readSkillLogoMap();

  console.log(`Fetching theSVG registry from ${REGISTRY_URL}...`);
  const registryRes = await fetch(REGISTRY_URL, { headers: REQUEST_HEADERS });
  if (!registryRes.ok) {
    throw new Error(
      `Failed to fetch registry (${registryRes.status} ${registryRes.statusText})`
    );
  }
  const registry = await registryRes.json();
  if (!registry || !Array.isArray(registry.icons)) {
    throw new Error("Invalid registry payload: missing `icons` array");
  }

  const registryBySlug = new Map();
  for (const icon of registry.icons) {
    if (icon && typeof icon.slug === "string") {
      registryBySlug.set(icon.slug, icon);
    }
  }
  console.log(`Loaded ${registryBySlug.size} icons from theSVG registry.\n`);

  // Warn if SKILL_LOGO_MAP references IDs not present in data/skills.ts.
  const skillIdSet = new Set(skills.map((s) => s.id));
  const extraMapKeys = [...logoMap.keys()].filter((id) => !skillIdSet.has(id));

  const matched = [];
  const ambiguous = [];
  const notFound = [];

  for (const skill of skills) {
    const candidates = logoMap.get(skill.id) ?? [];
    if (candidates.length === 0) {
      notFound.push({
        id: skill.id,
        name: skill.name,
        candidates: [],
        reason: logoMap.has(skill.id)
          ? "no candidate slugs configured"
          : "missing from skillLogoMap.ts",
      });
      continue;
    }

    const hits = candidates.filter((slug) => registryBySlug.has(slug));
    if (hits.length === 0) {
      notFound.push({
        id: skill.id,
        name: skill.name,
        candidates,
        reason: "no candidate slug found in registry",
      });
    } else if (hits.length > 1) {
      ambiguous.push({
        id: skill.id,
        name: skill.name,
        candidates: hits,
      });
    } else {
      matched.push({
        skill,
        icon: registryBySlug.get(hits[0]),
      });
    }
  }

  const downloadErrors = [];
  const generatedEntries = await mapWithConcurrency(
    matched,
    FETCH_CONCURRENCY,
    async ({ skill, icon }) => {
      const availableVariants = Array.isArray(icon.variants)
        ? icon.variants
        : [];
      const variantsToFetch = WANTED_VARIANTS.filter((variant) =>
        availableVariants.length > 0
          ? availableVariants.includes(variant)
          : variant === "default"
      );

      if (variantsToFetch.length === 0) {
        variantsToFetch.push("default");
      }

      const skillDir = path.join(PUBLIC_SKILLS_DIR, skill.id);
      await mkdir(skillDir, { recursive: true });

      const downloadedVariants = [];
      for (const variant of variantsToFetch) {
        const svgUrl = `${ICON_SVG_BASE_URL}/${encodeURIComponent(icon.slug)}/${encodeURIComponent(variant)}.svg`;
        const res = await fetch(svgUrl, { headers: REQUEST_HEADERS });
        if (!res.ok) {
          downloadErrors.push({
            id: skill.id,
            slug: icon.slug,
            variant,
            status: `${res.status} ${res.statusText}`,
          });
          continue;
        }
        const rawSvg = await res.text();
        const sanitized = sanitizeSvg(rawSvg);
        await writeFile(path.join(skillDir, `${variant}.svg`), sanitized, "utf8");
        downloadedVariants.push(variant);
      }

      if (downloadedVariants.length === 0) {
        return null;
      }

      return {
        id: skill.id,
        slug: icon.slug,
        title: typeof icon.title === "string" ? icon.title : skill.name,
        brandHex: normalizeHex(icon.hex) || "#14110F",
        license:
          typeof icon.license === "string" && icon.license.trim()
            ? icon.license.trim()
            : "Unknown",
        source: `${ICON_PAGE_BASE_URL}/${icon.slug}`,
        variants: downloadedVariants,
      };
    }
  );

  const validGenerated = generatedEntries.filter(Boolean);
  await writeFile(
    OUTPUT_JSON_PATH,
    JSON.stringify(validGenerated, null, 2) + "\n",
    "utf8"
  );

  const updatedAttribution = await updateAttributionTable(validGenerated);

  // Print structured report.
  console.log("=== Skill Logo Fetch Report ===");
  console.log(`Matched (${validGenerated.length}):`);
  for (const item of validGenerated) {
    console.log(
      `  - ${item.id} -> ${item.slug} (${item.brandHex}, ${item.license}) [${item.variants.join(", ")}]`
    );
  }

  console.log(`\nAmbiguous (${ambiguous.length}):`);
  if (ambiguous.length === 0) {
    console.log("  (none)");
  } else {
    for (const item of ambiguous) {
      console.log(
        `  - ${item.id} (${item.name}): multiple registry matches [${item.candidates.join(", ")}]`
      );
    }
  }

  console.log(`\nNot Found (${notFound.length}):`);
  if (notFound.length === 0) {
    console.log("  (none)");
  } else {
    for (const item of notFound) {
      const tried =
        item.candidates.length > 0
          ? `tried [${item.candidates.join(", ")}]`
          : "no candidates";
      console.log(`  - ${item.id} (${item.name}): ${item.reason} (${tried})`);
    }
  }

  if (extraMapKeys.length > 0) {
    console.log(
      `\nNote: SKILL_LOGO_MAP has ${extraMapKeys.length} key(s) not in data/skills.ts: ${extraMapKeys.join(", ")}`
    );
  }

  if (downloadErrors.length > 0) {
    console.log(`\nDownload Errors (${downloadErrors.length}):`);
    for (const err of downloadErrors) {
      console.log(
        `  - ${err.id} (${err.slug}/${err.variant}.svg): ${err.status}`
      );
    }
  }

  console.log(
    `\nWrote ${validGenerated.length} entries to ${path.relative(process.cwd(), OUTPUT_JSON_PATH)}.`
  );
  if (updatedAttribution) {
    console.log(
      `Updated attribution table in ${path.relative(process.cwd(), ATTRIBUTION_PATH)}.`
    );
  }

  if (downloadErrors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Error running fetch-skill-logos:", err);
  process.exit(1);
});
