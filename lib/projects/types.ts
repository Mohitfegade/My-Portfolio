export type ProjectStatus = "live" | "in-progress" | "prototype";

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  blurb: string;
  dateLabel: string;
  status: ProjectStatus;
  wordmarkSrc?: string;
  coverSrc: string;
  role: string;
  team: string;
  duration: string;
  stack: string[];
  links: {
    live?: string;
    github?: string;
    caseStudy?: string;
  };
  overview: {
    problem: string;
    solution: string;
  };
  features: string[];
  gallery: {
    src: string;
    alt: string;
  }[];
  architectureSrc?: string;
  challenges: string;
  outcomes?: {
    label: string;
    value: string;
  }[];
};

export type ProjectCoverMeta = {
  luminance: number;
  dominantColor: string;
  width: number;
  height: number;
};

/**
 * Read-only compatibility bridge for legacy consumers inside do-not-touch
 * sections (`AboutSpread.tsx`, `lib/skillProjects.ts`).
 */
export type ProjectWithCompat = Project & {
  id: string;
  name: string;
  oneLiner: string;
  color: string;
};
