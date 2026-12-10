import type { CSSProperties } from "react";
import { TOWN_PALETTE } from "@/data/projects";
import { mix } from "@/lib/colorUtils";

export type TimeOfDay = "day" | "evening";

export type BuildingGlowState = "idle" | "hover" | "active" | "dimmed";

export const DEFAULT_TIME_OF_DAY: TimeOfDay = "evening";

const EVENING_LIT_MIX_HEX = "#F2A56B";
const EVENING_LIT_MIX_AMOUNT = 0.28;
const EVENING_SHADOW_MIX_HEX = "#2E2750";
const EVENING_SHADOW_MIX_AMOUNT = 0.55;

/**
 * Computes normalized glow intensity [0..1] for a project building given
 * its interactive state and current scene time of day.
 */
export function buildingIntensity(
  state: BuildingGlowState,
  time: TimeOfDay
): number {
  switch (state) {
    case "active":
      return 1.0;
    case "hover":
      return 0.6;
    case "dimmed":
      return 0.1;
    case "idle":
    default:
      return time === "evening" ? 0.25 : 0;
  }
}

/**
 * Derives building-state ("idle" | "hover" | "active" | "dimmed") for a single
 * project given hovered and selected IDs from WorkSection.
 */
export function resolveBuildingState(
  projectId: string,
  hoveredId: string | null,
  selectedId: string | null
): BuildingGlowState {
  if (selectedId) {
    return selectedId === projectId ? "active" : "dimmed";
  }
  if (hoveredId === projectId) {
    return "hover";
  }
  return "idle";
}

/**
 * Deterministic seeded boolean check for evening window lighting (stable across renders).
 */
export function isSeededWindowLit(seed: string, ratio = 0.7): boolean {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = (hash >>> 0) / 4294967295;
  return normalized < ratio;
}

/**
 * Derives evening building face CSS custom properties directly from TOWN_PALETTE
 * via lib/colorUtils.ts `mix()`, keeping day tokens as the single source of truth.
 */
export function buildEveningBuildingCssVars(): CSSProperties {
  const vars: Record<string, string> = {
    "--town-cream": mix(
      TOWN_PALETTE.cream,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-accent": mix(
      TOWN_PALETTE.accent,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-gray-light": mix(
      TOWN_PALETTE.grayLight,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-gray-mid": mix(
      TOWN_PALETTE.grayMid,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-gray-dark": mix(
      TOWN_PALETTE.grayDark,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-terracotta": mix(
      TOWN_PALETTE.terracotta,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-terracotta-shadow": mix(
      TOWN_PALETTE.terracottaShadow,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-sage": mix(
      TOWN_PALETTE.sage,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-sage-shadow": mix(
      TOWN_PALETTE.sageShadow,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-deep-sage": mix(
      TOWN_PALETTE.deepSage,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-deep-sage-shadow": mix(
      TOWN_PALETTE.deepSageShadow,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-dusty-blue": mix(
      TOWN_PALETTE.dustyBlue,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-dusty-blue-shadow": mix(
      TOWN_PALETTE.dustyBlueShadow,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-mustard": mix(
      TOWN_PALETTE.mustard,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-mustard-shadow": mix(
      TOWN_PALETTE.mustardShadow,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
    "--town-blush": mix(
      TOWN_PALETTE.blush,
      EVENING_LIT_MIX_HEX,
      EVENING_LIT_MIX_AMOUNT
    ),
    "--town-blush-shadow": mix(
      TOWN_PALETTE.blushShadow,
      EVENING_SHADOW_MIX_HEX,
      EVENING_SHADOW_MIX_AMOUNT
    ),
  };

  return vars as CSSProperties;
}
