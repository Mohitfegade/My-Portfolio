import type { TurnPerfSummary } from "@/lib/book/perfProbe";
import { TURN } from "@/lib/book/turnMath";

export type QualityLevel = "HIGH" | "MED" | "LOW";

export interface QualityConfig {
  level: QualityLevel;
  sliceCount: number; // HIGH: 14, MED: 10, LOW: 2
  specularEnabled: boolean; // HIGH: true, MED: false, LOW: false
  perSliceShade: boolean; // HIGH: true, MED: false, LOW: false
  softCastShadow: boolean; // HIGH: true, MED: false, LOW: false
  rigidLeaf: boolean; // HIGH: false, MED: false, LOW: true
}

const STORAGE_KEY = "legacy_passport_quality_v1";
const PIXEL_CAP_4MP = 4_000_000;
const BAD_OVER_24MS_RATIO = 0.25;
const BAD_STREAK_THRESHOLD = 2;
const GOOD_P95_MS = 17;
const GOOD_STREAK_THRESHOLD = 6;

const QUALITY_RANK: Record<QualityLevel, number> = {
  LOW: 0,
  MED: 1,
  HIGH: 2,
};

const QUALITY_CONFIGS: Record<QualityLevel, QualityConfig> = {
  HIGH: {
    level: "HIGH",
    sliceCount: Math.min(TURN.SLICES, 14),
    specularEnabled: true,
    perSliceShade: true,
    softCastShadow: true,
    rigidLeaf: false,
  },
  MED: {
    level: "MED",
    sliceCount: Math.min(TURN.SLICES_LOW, 10),
    specularEnabled: false,
    perSliceShade: false,
    softCastShadow: false,
    rigidLeaf: false,
  },
  LOW: {
    level: "LOW",
    sliceCount: 2,
    specularEnabled: false,
    perSliceShade: false,
    softCastShadow: false,
    rigidLeaf: true,
  },
};

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
};

let initialized = false;
let initializedWithoutWindow = false;
let hardwareCeiling: QualityLevel = "HIGH";
let initialLevel: QualityLevel = "HIGH";
let currentLevel: QualityLevel = "HIGH";
let manualLevel: QualityLevel | null = null;
let consecutiveBadTurns = 0;
let consecutiveGoodTurns = 0;

function isQualityLevel(value: unknown): value is QualityLevel {
  return value === "HIGH" || value === "MED" || value === "LOW";
}

function minLevel(a: QualityLevel, b: QualityLevel): QualityLevel {
  return QUALITY_RANK[a] <= QUALITY_RANK[b] ? a : b;
}

function stepDown(level: QualityLevel): QualityLevel {
  if (level === "HIGH") return "MED";
  if (level === "MED") return "LOW";
  return "LOW";
}

function stepUp(level: QualityLevel): QualityLevel {
  if (level === "LOW") return "MED";
  if (level === "MED") return "HIGH";
  return "HIGH";
}

function computeHardwareCeiling(): QualityLevel {
  let ceiling: QualityLevel = "HIGH";

  if (typeof navigator !== "undefined") {
    const nav = navigator as NavigatorWithHints;
    const cores = nav.hardwareConcurrency;
    const mem = nav.deviceMemory;

    if (
      (typeof cores === "number" && Number.isFinite(cores) && cores > 0 && cores <= 2) ||
      (typeof mem === "number" && Number.isFinite(mem) && mem > 0 && mem <= 2)
    ) {
      return "LOW";
    }

    if (nav.connection?.saveData === true) {
      ceiling = minLevel(ceiling, "MED");
    }
  }

  if (typeof window !== "undefined") {
    const dpr =
      typeof window.devicePixelRatio === "number" &&
      Number.isFinite(window.devicePixelRatio) &&
      window.devicePixelRatio > 0
        ? window.devicePixelRatio
        : 1;
    const width =
      typeof window.innerWidth === "number" && Number.isFinite(window.innerWidth)
        ? window.innerWidth
        : 0;
    const height =
      typeof window.innerHeight === "number" && Number.isFinite(window.innerHeight)
        ? window.innerHeight
        : 0;

    if (dpr * width * dpr * height > PIXEL_CAP_4MP) {
      ceiling = minLevel(ceiling, "MED");
    }

    try {
      if (window.matchMedia?.("(prefers-reduced-data: reduce)")?.matches) {
        ceiling = minLevel(ceiling, "MED");
      }
    } catch {
      // Ignore matchMedia errors in restricted environments
    }
  }

  return ceiling;
}

function readPersistedQualityLevel(): QualityLevel | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return isQualityLevel(raw) ? raw : null;
  } catch {
    return null;
  }
}

function persistQualityLevel(level: QualityLevel): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, level);
  } catch {
    // Ignore storage quota or security errors
  }
}

function ensureInitialized(): void {
  const hasWindow = typeof window !== "undefined";
  if (initialized && !(initializedWithoutWindow && hasWindow)) {
    return;
  }

  hardwareCeiling = computeHardwareCeiling();
  const persisted = readPersistedQualityLevel();
  initialLevel = persisted ? minLevel(persisted, hardwareCeiling) : hardwareCeiling;
  currentLevel = initialLevel;
  initialized = true;
  initializedWithoutWindow = !hasWindow;
}

export function getInitialQualityLevel(): QualityLevel {
  ensureInitialized();
  return initialLevel;
}

export function getQualityLevel(): QualityLevel {
  ensureInitialized();
  return manualLevel ?? currentLevel;
}

export function getQualityConfig(level?: QualityLevel): QualityConfig {
  const resolved = level ?? getQualityLevel();
  return { ...QUALITY_CONFIGS[resolved] };
}

export function setManualQualityLevel(level: QualityLevel | null): void {
  ensureInitialized();
  manualLevel = level;
  if (level === null) {
    consecutiveBadTurns = 0;
    consecutiveGoodTurns = 0;
  }
}

export function onTurnPerfSample(summary: TurnPerfSummary): QualityLevel {
  ensureInitialized();
  if (manualLevel !== null) {
    return manualLevel;
  }

  const { over24MsRatio, p95Ms, samples } = summary;
  if (
    (typeof samples === "number" && (!Number.isFinite(samples) || samples <= 0)) ||
    !Number.isFinite(over24MsRatio) ||
    !Number.isFinite(p95Ms)
  ) {
    return currentLevel;
  }

  if (over24MsRatio > BAD_OVER_24MS_RATIO) {
    consecutiveBadTurns += 1;
    consecutiveGoodTurns = 0;
    if (consecutiveBadTurns >= BAD_STREAK_THRESHOLD) {
      consecutiveBadTurns = 0;
      const next = stepDown(currentLevel);
      if (next !== currentLevel) {
        currentLevel = next;
        persistQualityLevel(currentLevel);
      }
    }
    return currentLevel;
  }

  consecutiveBadTurns = 0;
  if (p95Ms <= GOOD_P95_MS) {
    consecutiveGoodTurns += 1;
    if (consecutiveGoodTurns >= GOOD_STREAK_THRESHOLD) {
      consecutiveGoodTurns = 0;
      const next = minLevel(stepUp(currentLevel), hardwareCeiling);
      if (next !== currentLevel) {
        currentLevel = next;
        persistQualityLevel(currentLevel);
      }
    }
  } else {
    consecutiveGoodTurns = 0;
  }

  return currentLevel;
}

export function resetQualityGovernorForTest(): void {
  initialized = false;
  initializedWithoutWindow = false;
  hardwareCeiling = "HIGH";
  initialLevel = "HIGH";
  currentLevel = "HIGH";
  manualLevel = null;
  consecutiveBadTurns = 0;
  consecutiveGoodTurns = 0;
}
