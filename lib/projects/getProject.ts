import fs from "node:fs";
import path from "node:path";
import { projectEntries } from "@/data/projects";
import type { Project, ProjectCoverMeta } from "@/lib/projects/types";
import { isTodo } from "@/lib/todo";

export function getVisibleProjects(): Project[] {
  return projectEntries.filter(
    (p) =>
      p.title.trim() !== "" &&
      !isTodo(p.title) &&
      p.coverSrc.trim() !== "" &&
      !isTodo(p.coverSrc),
  );
}

export function getProjectBySlug(slug: string): Project | null {
  return (
    getVisibleProjects().find((p) => p.slug === slug) ?? null
  );
}

export function getAdjacentProjects(slug: string): {
  prev: Project | null;
  next: Project | null;
} {
  const list = getVisibleProjects();
  const idx = list.findIndex((p) => p.slug === slug);
  if (idx === -1 || list.length <= 1) {
    return { prev: null, next: null };
  }
  const prev = list[(idx - 1 + list.length) % list.length];
  const next = list[(idx + 1) % list.length];
  return { prev, next };
}

export function getCoverMeta(slug: string): ProjectCoverMeta {
  const fallback: ProjectCoverMeta = {
    luminance: 0.5,
    dominantColor: "#14110F",
    width: 1280,
    height: 663,
  };
  try {
    const metaPath = path.join(
      process.cwd(),
      "public",
      "projects",
      slug,
      "meta.json",
    );
    if (!fs.existsSync(metaPath)) return fallback;
    const raw = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    return {
      luminance:
        typeof raw.luminance === "number" ? raw.luminance : fallback.luminance,
      dominantColor:
        typeof raw.dominantColor === "string"
          ? raw.dominantColor
          : fallback.dominantColor,
      width: typeof raw.width === "number" ? raw.width : fallback.width,
      height: typeof raw.height === "number" ? raw.height : fallback.height,
    };
  } catch {
    return fallback;
  }
}

export function getAllCoverMetas(): Record<string, ProjectCoverMeta> {
  const metas: Record<string, ProjectCoverMeta> = {};
  for (const p of getVisibleProjects()) {
    metas[p.slug] = getCoverMeta(p.slug);
  }
  return metas;
}
