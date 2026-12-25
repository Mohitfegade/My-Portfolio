import {
  MAX_CONFETTI_ALIVE,
  MAX_CONFETTI_LOW,
  MAX_CONFETTI_MED,
  MAX_TAGS_ALIVE,
  MAX_TAGS_LOW,
  MAX_TAGS_MED,
} from "@/lib/hero-tags/config";
import type { HeroTagsCapabilities } from "@/lib/hero-tags/capabilities";
import type { HeroTagQuality } from "@/lib/hero-tags/types";

export interface QualityPreset {
  level: HeroTagQuality;
  maxTags: number;
  maxConfetti: number;
  maxDpr: number;
}

export function getQualityPreset(level: HeroTagQuality): QualityPreset {
  if (level === 0) {
    return {
      level: 0,
      maxTags: MAX_TAGS_LOW,
      maxConfetti: MAX_CONFETTI_LOW,
      maxDpr: 1,
    };
  }
  if (level === 1) {
    return {
      level: 1,
      maxTags: MAX_TAGS_MED,
      maxConfetti: MAX_CONFETTI_MED,
      maxDpr: 1.5,
    };
  }
  return {
    level: 2,
    maxTags: MAX_TAGS_ALIVE,
    maxConfetti: MAX_CONFETTI_ALIVE,
    maxDpr: 2,
  };
}

export function getInitialQuality(caps: HeroTagsCapabilities): HeroTagQuality {
  if (typeof window === "undefined") return 2;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;

  if (caps.saveData || mem <= 2 || cores <= 2) return 0;
  if (caps.coarsePointer || mem <= 4 || cores <= 4) return 1;
  return 2;
}

export class QualityGovernor {
  private level: HeroTagQuality;
  private frames = 0;
  private totalMs = 0;
  private evaluated = false;

  constructor(initial: HeroTagQuality) {
    this.level = initial;
  }

  get current(): HeroTagQuality {
    return this.level;
  }

  recordFrame(deltaMs: number): HeroTagQuality | null {
    if (this.evaluated || this.level === 0) return null;
    this.frames += 1;
    this.totalMs += deltaMs;
    if (this.frames < 60) return null;

    this.evaluated = true;
    const avg = this.totalMs / this.frames;
    if (avg > 20) {
      this.level = (this.level - 1) as HeroTagQuality;
      return this.level;
    }
    return null;
  }
}
