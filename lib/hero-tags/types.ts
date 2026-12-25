export type HeroTagQuality = 0 | 1 | 2;

export type TagPhase = "pop" | "hold" | "release" | "fall" | "fade";

export interface FreeSpaceMask {
  isFree(x: number, y: number): boolean;
  rebuild(): void;
  debugCanvas(): HTMLCanvasElement;
  dispose(): void;
}

export interface FreeSpaceMaskOptions {
  scale: number;
  margin: number;
  excludeSelectors?: string[];
}

export interface DebugParticleSnapshot {
  id: number;
  isConfetti: boolean;
  phase: TagPhase;
  alpha: number;
  rotationDeg: number;
  x: number;
  y: number;
  ageMs: number;
  lifeMs: number;
}

export interface ParticleSystem {
  spawnTag(x: number, y: number, vx: number, vy: number): void;
  spawnConfetti(x: number, y: number): void;
  step(dtSec: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  readonly alive: number;
  readonly tagsAlive: number;
  readonly confettiAlive: number;
  hasHoldOrReleaseNear(x: number, y: number, minDist: number): boolean;
  getDebugSnapshot(): DebugParticleSnapshot[];
  clear(): void;
}

export interface SpriteSet {
  tags: HTMLCanvasElement[];
  confetti: HTMLCanvasElement[];
  tagBoxSize: { w: number; h: number };
  fontSizePx: number;
  sizeScale: number;
  rebuild(dpr: number, sizeScale?: number): void;
}

export interface HeroTagsPalette {
  bg: string;
  ink: string;
  accent: string;
  white: string;
}

export interface HeroTagsOverrides {
  sizeScale?: number;
  readHoldMs?: number;
  gravity?: number;
  lifeMinMs?: number;
  lifeMaxMs?: number;
  spawnDist?: number;
  maxTags?: number;
  marginPx?: number;
}
