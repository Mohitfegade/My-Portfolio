import { getBurstPack } from "@/data/burstPacks";
import defaultSkills from "@/data/skills";
import {
  buildBrandFamily,
  darkenColor,
  getBurstPalette,
  hexContrastRatio,
  luminance,
  normalizeHex,
  readableTextColor,
} from "@/lib/colorUtils";
import { resolveSkillLogo } from "@/lib/skillLogos";
import type { SkillColorToken, SkillItem } from "@/types/skills";

export const SKILL_COLOR_HEX: Record<SkillColorToken, string> = {
  terracotta: "#C9795A",
  sage: "#A9B8A0",
  dustyBlue: "#9DB1C3",
  mustard: "#E0B25A",
  ink: "#14110F",
  accent: "#FF6A13",
} as const;

export interface SkillColorPaletteEntry {
  bg: string;
  fg: string;
  highlight: string;
}

export const SKILL_COLOR_PALETTE: Record<
  SkillColorToken,
  SkillColorPaletteEntry
> = {
  terracotta: {
    bg: SKILL_COLOR_HEX.terracotta,
    fg: "#14110F",
    highlight: "#FFFDF8",
  },
  sage: {
    bg: SKILL_COLOR_HEX.sage,
    fg: "#14110F",
    highlight: "#FFFDF8",
  },
  dustyBlue: {
    bg: SKILL_COLOR_HEX.dustyBlue,
    fg: "#14110F",
    highlight: "#FFFDF8",
  },
  mustard: {
    bg: SKILL_COLOR_HEX.mustard,
    fg: "#14110F",
    highlight: "#FFFDF8",
  },
  ink: {
    bg: SKILL_COLOR_HEX.ink,
    fg: "#FFFDF8",
    highlight: "#FFFDF8",
  },
  accent: {
    bg: SKILL_COLOR_HEX.accent,
    fg: "#14110F",
    highlight: "#FFFDF8",
  },
};

export function resolveSkillColorHex(
  skillOrToken: Pick<SkillItem, "color"> | SkillColorToken,
): string {
  const token =
    typeof skillOrToken === "string" ? skillOrToken : skillOrToken.color;
  return SKILL_COLOR_HEX[token] ?? SKILL_COLOR_HEX.accent;
}

export function resolveSkillPalette(
  skillOrToken: Pick<SkillItem, "color"> | SkillColorToken,
): SkillColorPaletteEntry {
  const token =
    typeof skillOrToken === "string" ? skillOrToken : skillOrToken.color;
  return SKILL_COLOR_PALETTE[token] ?? SKILL_COLOR_PALETTE.accent;
}

const INK_HEX = "#14110F" as const;
const CREAM_HEX = "#FFFDF8" as const;
const OUTLINE_MIN_CONTRAST = 3.2;

export interface BurstToneSwatch {
  tone: string;
  textColor: "#14110F" | "#FFFDF8";
  borderBottom: string;
}

export interface BurstTones {
  base: string;
  solid: string[]; // brand family [base, lighter 35%, darker 25%] or paletteOverride
  solidSwatches: BurstToneSwatch[];
  ink: "#14110F";
  inkTextColor: "#FFFDF8";
  cream: "#FFFDF8";
  creamTextColor: "#14110F";
  isDarkBrand: boolean;
  isLightBrand: boolean;
}

/**
 * Resolves the burst base hex color for a skill: prefers the skill's brand hex
 * (falling back to ink if luminance > 0.85), otherwise uses the skill's token hex.
 */
export function getBurstBase(skillId: string): string {
  const { brandHex } = resolveSkillLogo(skillId);
  if (brandHex) {
    const normalized = normalizeHex(brandHex);
    if (normalized) {
      return luminance(normalized) > 0.85 ? INK_HEX : normalized;
    }
  }

  const skill = defaultSkills.find((item) => item.id === skillId);
  if (skill) {
    return SKILL_COLOR_HEX[skill.color] ?? SKILL_COLOR_HEX.accent;
  }

  return SKILL_COLOR_HEX.accent;
}

/**
 * Builds the flat-vector burst palette for a skill ID from its resolved burst base color.
 */
export function getSkillBurstPalette(skillId: string): string[] {
  return getBurstPalette(getBurstBase(skillId));
}

/**
 * Picks `tone` for outline pill text when contrast on cream (#FFFDF8) is >= 3.2,
 * otherwise falls back to ink (#14110F) so outline tags stay legible.
 */
export function outlineTextColor(tone: string): string {
  const normalized = normalizeHex(tone) ?? INK_HEX;
  return hexContrastRatio(normalized, CREAM_HEX) >= OUTLINE_MIN_CONTRAST
    ? normalized
    : INK_HEX;
}

function normalizePalette(palette?: readonly string[]): string[] {
  if (!palette || palette.length === 0) {
    return [];
  }
  return palette
    .map((hex) => normalizeHex(hex))
    .filter((hex): hex is string => hex !== null);
}

/**
 * Resolves the complete burst tone set (brand family or override, swatches with
 * WCAG-checked text colors & darker bottom border, ink/cream anchors, and brand
 * light/dark flags) for a skill or app ID.
 */
export function getBurstTones(
  id: string,
  paletteOverride?: readonly string[],
): BurstTones {
  const { brandHex } = resolveSkillLogo(id);
  const rawBrandHex = brandHex ? normalizeHex(brandHex) : null;
  const hasKnownSkill =
    rawBrandHex !== null || defaultSkills.some((item) => item.id === id);

  const explicitOverride = normalizePalette(paletteOverride);
  const packPalette =
    explicitOverride.length > 0
      ? explicitOverride
      : normalizePalette(getBurstPack(id).palette);

  const resolvedBase = getBurstBase(id);
  const base =
    !hasKnownSkill && explicitOverride.length > 0
      ? explicitOverride[0]
      : resolvedBase;

  const brandSample = rawBrandHex ?? base;
  const brandLum = luminance(brandSample);
  const isLightBrand = brandLum > 0.85;
  const isDarkBrand = brandLum < 0.15;

  const solid =
    packPalette.length > 0
      ? packPalette
      : buildBrandFamily(rawBrandHex ?? resolvedBase);

  const solidSwatches: BurstToneSwatch[] = solid.map((tone) => ({
    tone,
    textColor: readableTextColor(tone),
    borderBottom: `2px solid ${darkenColor(tone, 0.35)}`,
  }));

  return {
    base,
    solid,
    solidSwatches,
    ink: INK_HEX,
    inkTextColor: CREAM_HEX,
    cream: CREAM_HEX,
    creamTextColor: INK_HEX,
    isDarkBrand,
    isLightBrand,
  };
}
