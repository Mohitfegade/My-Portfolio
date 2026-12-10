export type BuildingType = "shop" | "office" | "cafe" | "warehouse";

export type WorkViewMode = "scene" | "list";

export type CharacterMood = "walking" | "idle" | "hover" | "wave";

export type ProjectLinks = {
  live?: string;
  github?: string;
};

export type ProjectBuilding = {
  type: BuildingType;
  x: number;
  doorX?: number;
};

export type ProjectCharacter = {
  sprite: string;
  placeholderSprite: string;
  laptopAnchor: {
    x: number;
    y: number;
  };
  size: {
    width: number;
    height: number;
  };
};

export type ProjectScreenshot = {
  src: string;
  alt: string;
  caption?: string;
};

export type Project = {
  id: string;
  name: string;
  oneLiner: string;
  description: string;
  role: string;
  stack: string[];
  links: ProjectLinks;
  status: string;
  color: string;
  building: ProjectBuilding;
  character: ProjectCharacter;
  screenshots: ProjectScreenshot[];
};

export type WandererState = {
  id: string;
  x: number;
  y: number;
  vx: number;
  direction: 1 | -1;
  mode: CharacterMood;
  scale: number;
  zIndex: number;
  stepPhase: number;
};

export type ScenePreset = {
  breakpoint: "desktop" | "tablet" | "mobile";
  sceneWidth: string;
  studentScale: number;
  isSwipeable: boolean;
};
