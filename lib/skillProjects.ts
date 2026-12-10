import defaultProjects from "@/data/projects";
import { isTodo } from "@/lib/todo";
import type { SkillItem } from "@/types/skills";
import type { Project } from "@/types/work";

export interface SkillProjectMatch {
  id: string;
  name: string;
  color: string;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const SKILL_ALIASES: Record<string, string[]> = {
  html: ["html", "html5"],
  css: ["css", "css3"],
  javascript: ["javascript", "js"],
  react: ["react", "reactjs"],
  nextjs: ["nextjs", "next"],
  "tailwind-css": ["tailwindcss", "tailwind"],
  nodejs: ["nodejs", "node"],
  express: ["express", "expressjs"],
  "rest-apis": ["restapis", "restapi", "rest"],
  postman: ["postman"],
  mongodb: ["mongodb", "mongo"],
  python: ["python"],
  pyside6: ["pyside6", "pyside", "qt"],
  vercel: ["vercel"],
  render: ["render"],
  java: ["java"],
  dsa: ["datastructuresandalgorithms", "dsa"],
};

/**
 * Returns only real projects from data/projects.ts whose non-TODO stack
 * entries match the given skill. Never invents project links.
 */
export function getProjectsForSkill(
  skill: Pick<SkillItem, "id" | "name">,
  projectList: readonly Project[] = defaultProjects
): SkillProjectMatch[] {
  const candidates = new Set<string>([
    normalizeToken(skill.id),
    normalizeToken(skill.name),
    ...(SKILL_ALIASES[skill.id] ?? []),
  ]);

  const matches: SkillProjectMatch[] = [];

  for (const project of projectList) {
    const hasMatch = project.stack.some((entry) => {
      if (isTodo(entry)) return false;
      const norm = normalizeToken(entry);
      return candidates.has(norm);
    });

    if (hasMatch) {
      matches.push({
        id: project.id,
        name: project.name,
        color: project.color,
      });
    }
  }

  return matches;
}
