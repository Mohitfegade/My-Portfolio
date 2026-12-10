export type SkillLucideFallback = "Network" | "Webhook" | "Binary" | "Code2";

export interface SkillLogoMapEntry {
  candidates: readonly string[];
  lucideFallback?: SkillLucideFallback;
}

/**
 * Maps every skill ID in `data/skills.ts` to verified theSVG registry slugs
 * (ordered by preference) and an optional Lucide fallback icon for conceptual skills.
 */
export const SKILL_LOGO_MAP: Record<string, SkillLogoMapEntry> = {
  html: { candidates: ["html5"] },
  css: { candidates: ["css3"] },
  javascript: { candidates: ["javascript"] },
  react: { candidates: ["react"] },
  nextjs: { candidates: ["nextdotjs"] },
  "tailwind-css": { candidates: ["tailwind-css"] },
  nodejs: { candidates: ["nodedotjs"] },
  express: { candidates: ["express"] },
  "rest-apis": { candidates: [], lucideFallback: "Network" },
  postman: { candidates: ["postman"] },
  mongodb: { candidates: ["mongodb"] },
  python: { candidates: ["python"] },
  pyside6: { candidates: ["qt"] },
  vercel: { candidates: ["vercel"] },
  render: { candidates: ["render"] },
  claude: { candidates: ["claude"] },
  chatgpt: { candidates: ["openai-chatgpt"] },
  vscode: { candidates: ["visual-studio-code"] },
  github: { candidates: ["github"] },
  linkedin: { candidates: ["linkedin-badge"] },
  youtube: { candidates: ["youtube"] },
  instagram: { candidates: ["instagram"] },
  davinci: { candidates: ["davinci-resolve"] },
  spotify: { candidates: ["spotify"] },
};

export default SKILL_LOGO_MAP;
