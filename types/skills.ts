export type SkillTab = "skills" | "apps";

export type AppLinkKey = "github" | "linkedin" | "youtube" | "instagram";

export type SkillColorToken =
  | "accent"
  | "ink"
  | "terracotta"
  | "sage"
  | "dustyBlue"
  | "mustard";

export type CursorTagColorToken = SkillColorToken;

export type SkillTileTone = "cream" | "ink";

export interface SkillItem {
  id: string;
  name: string;
  tab: SkillTab;
  category: string;
  color: SkillColorToken;
  glyph: string;
  logo?: string;
  tileTone?: SkillTileTone;
  link?: AppLinkKey;
  linkLabel?: string;
}

export interface GeneratedSkillLogo {
  id: string;
  slug: string;
  title: string;
  brandHex: string;
  license: string;
  source: string;
  variants: string[];
}

export type SkillsBreakpoint = "desktop" | "tablet" | "mobile";

export interface Point2D {
  x: number;
  y: number;
}

export interface TileSlot {
  id: string;
  index: number;
  row: number;
  col: number;
  x: number;
  y: number;
  size: number;
  labelY: number;
}

export interface SkillSurpriseEvent {
  id?: string;
  x: number;
  y: number;
  colorHex: string;
  skillId?: string;
  skill?: SkillItem;
}

export interface AutoLayoutResult {
  breakpoint: SkillsBreakpoint;
  tileSize: number;
  gapX: number;
  rowGap: number;
  slots: TileSlot[];
  canvasWidth: number;
  canvasHeight: number;
  controlsClearanceTop: number;
  messTop: number;
  messHeight: number;
}

export interface MessTag {
  id: string;
  label: string;
  color: CursorTagColorToken;
  tone?: string;
  origin: Point2D;
  arcPeak: Point2D;
  flightPoint?: Point2D;
  flightRotation?: number;
  target: Point2D;
  rotation: number;
  createdAt: number;
}

export interface BurstEvent {
  id: string;
  x: number;
  y: number;
  color: SkillColorToken;
  colorHex?: string;
  palette?: readonly string[];
  createdAt: number;
}

export type VacuumState = "hidden" | "waiting" | "cleaning";
