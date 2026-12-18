import type { HeroShaderMode } from "./types";

export const HERO_SHADER_MODE: HeroShaderMode = "background";
export const HERO_SHADER_MAX_DPR = 1.5;
export const HERO_SHADER_IDLE_FPS = 30;
export const HERO_SHADER_SCALE_BY_QUALITY = { 0: 0.5, 1: 0.75, 2: 1.0 } as const;
